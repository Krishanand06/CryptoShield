"""Loopback-only HTTP entry point. Serve the compiled React app and bounded jobs."""
import argparse
from collections import Counter, defaultdict
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from starlette.concurrency import run_in_threadpool
import uvicorn
import json
from pathlib import Path
import platform
import shutil
import subprocess
import tempfile
import threading
from uuid import uuid4

from . import lab
from .analysis import summarize

DIST = lab.ROOT / 'frontend' / 'dist'
SAVED_DATASETS = {
    'seminar-pilot': 'seminar-pilot.json',
    'saved-hw-15-vs-17': 'saved-hw-15-vs-17.json',
    'hw-15-17-wide': 'x86-64-gcc/hw-15-17-wide.json',
    'hw-15-17-shift-add': 'x86-64-gcc/hw-15-17-shift-add.json',
    'hw-16-16-wide': 'x86-64-gcc/hw-16-16-wide.json',
}
JOBS = {}
LOCK = threading.Lock()


def tools_available():
    return {
        'dudect': platform.machine() in ('x86_64', 'amd64') and (lab.NATIVE / 'vendor/dudect.h').is_file(),
        'ctgrind': bool(shutil.which('valgrind')),
    }


def tool_run(payload):
    tool, algorithm, compiler, opt = (payload.get(k) for k in ('tool', 'algorithm', 'compiler', 'opt'))
    arithmetic = payload.get('arithmetic', 'wide')
    if tool not in tools_available() or not tools_available()[tool]:
        raise ValueError('This tool is unavailable on this host. See the setup instructions.')
    if (algorithm not in lab.ALGORITHMS or compiler not in lab.COMPILERS or opt not in lab.FLAGS
            or not isinstance(arithmetic, str) or arithmetic not in lab.ARITHMETIC_FLAGS):
        raise ValueError('Unsupported tool configuration.')
    with tempfile.TemporaryDirectory() as tmp:
        binary = str(Path(tmp) / 'check')
        harness = 'dudect_check.c' if tool == 'dudect' else 'taint_check.c'
        lab.compile_source(compiler, [opt, '-std=gnu11', '-g', str(lab.NATIVE / harness),
                                      str(lab.NATIVE / 'engine.c'), '-I', str(lab.NATIVE / 'vendor'),
                                      *lab.ARITHMETIC_FLAGS[arithmetic],
                                      '-lm', '-o', binary])
        cmd = [binary, algorithm]
        if tool == 'ctgrind':
            cmd = [shutil.which('valgrind'), '--tool=memcheck', '--error-exitcode=10', *cmd]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=25)
        state = ('Leakage detected' if tool == 'dudect' else 'Memcheck diagnostic reported') if result.returncode == 10 else (
            ('Inconclusive' if tool == 'dudect' else 'No diagnostic on these executions') if result.returncode == 0 else 'Failed')
        return dict(state=state, output=(result.stdout + result.stderr)[-20000:],
                    compiler=lab.compiler_version(compiler), opt=opt, arithmetic=arithmetic,
                    returncode=result.returncode)


def job_worker(job, config):
    def progress(stage, done):
        with LOCK:
            JOBS[job].update(stage=stage, done=done)
    try:
        data = lab.trial(config, progress)
        lab.save(f'{job}.json', data)
        with LOCK:
            JOBS[job].update(stage='Complete', state='complete')
    except Exception as exc:
        with LOCK:
            JOBS[job].update(stage='Failed', state='failed', error=error_text(exc))


def error_text(exc):
    if isinstance(exc, subprocess.CalledProcessError):
        return (exc.stderr or 'Compiler failed.')[-2500:]
    return str(exc)


def validate_import(payload):
    if not isinstance(payload, dict) or payload.get('schema') != 1:
        raise ValueError('Import a CryptoShield schema 1 JSON export.')
    meta, rows = payload.get('meta'), payload.get('rows')
    if not isinstance(meta, dict) or not isinstance(rows, list) or not 200 <= len(rows) <= 300000:
        raise ValueError('Dataset needs metadata and 200–300,000 raw observations.')
    for k in ('architecture', 'cpu', 'os', 'compiler_version', 'timestamp'):
        if not isinstance(meta.get(k), str) or not meta[k] or len(meta[k]) > 500:
            raise ValueError('Missing or invalid platform provenance.')
    weights = lab.class_weights(meta.get('case'))
    if meta.get('width') != 32 or meta.get('modulus') != lab.MODULUS:
        raise ValueError('Unrecognized experiment parameters.')
    repetitions = meta.get('repetitions')
    if repetitions != lab.REPETITIONS:
        raise ValueError('Dataset has an unsupported native batch size.')
    series = defaultdict(list)
    for row in rows:
        if not isinstance(row, dict) or set(row) != set(lab.ROW_FIELDS) or row['algorithm'] not in lab.ALGORITHMS:
            raise ValueError('Unsupported observation schema.')
        limits = {'group': (0, 1), 'session': (1, 5), 'order': (0, 19999),
                  'base': (2, lab.MODULUS - 2), 'exponent': (2**31, 2**32-1), 'ns': (0, 10**12)}
        if any(type(row[k]) is not int or not lo <= row[k] <= hi for k, (lo, hi) in limits.items()):
            raise ValueError('Observation outside supported bounds.')
        d, g = row['exponent'], row['group']
        if bin(d).count('1') != weights[g] or (meta['case'] == '16/16' and (d >> 30) & 1 != g):
            raise ValueError('Observation is inconsistent with its class.')
        series[(row['algorithm'], row['session'])].append(row)
    for group in series.values():
        a, b = (Counter(r['base'] for r in group if r['group'] == g) for g in (0, 1))
        if a != b or sum(a.values()) < 100 or {r['order'] for r in group} != set(range(len(group))):
            raise ValueError('Sessions require matched bases, balanced classes and unique observation order.')
    algorithms = [a for a in lab.ALGORITHMS if any(k[0] == a for k in series)]
    meta = dict(meta, source='Imported dataset', algorithms=algorithms,
                class_definitions=lab.class_labels(meta['case']))
    rows = sorted(rows, key=lambda r: (r['session'], r['algorithm'], r['order']))
    return dict(schema=1, meta=meta, rows=rows, results=summarize(rows, algorithms, repetitions))


app = FastAPI(title='CryptoShield', docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware('http')
async def local_only(request: Request, call_next):
    port = request.scope['server'][1]
    hosts = {f'127.0.0.1:{port}', f'localhost:{port}'}
    if request.headers.get('host') not in hosts:
        return JSONResponse({'error': 'Use the local loopback address.'}, status_code=403)
    origin = request.headers.get('origin')
    if origin and origin not in {f'http://{h}' for h in hosts}:
        return JSONResponse({'error': 'Origin is outside the local lab.'}, status_code=403)
    response = await call_next(request)
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['Cache-Control'] = 'no-store'
    return response


@app.exception_handler(HTTPException)
async def api_error(_request, exc):
    return JSONResponse({'error': exc.detail}, status_code=exc.status_code)


async def payload(request, limit=4096):
    if request.headers.get('content-type', '').split(';', 1)[0] != 'application/json':
        raise HTTPException(415, 'Expected a JSON request.')
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > limit:
            raise HTTPException(413, 'Request exceeds the supported size.')
    try:
        data = json.loads(raw)
    except (ValueError, UnicodeDecodeError) as exc:
        raise HTTPException(400, 'Invalid JSON.') from exc
    if not isinstance(data, dict):
        raise HTTPException(400, 'Expected a JSON object.')
    return data


def claim_job():
    with LOCK:
        if any(j['state'] == 'running' for j in JOBS.values()):
            raise HTTPException(409, 'Another lab job is running.')
        if len(JOBS) >= 64:
            JOBS.pop(next(iter(JOBS)))
        job = uuid4().hex
        JOBS[job] = dict(state='running', stage='Preparing', done=0)
        return job


@app.get('/api/status')
def status():
    found = {}
    for name in lab.COMPILERS:
        try:
            found[name] = lab.compiler_version(name)
        except (ValueError, OSError, subprocess.SubprocessError):
            continue
    return dict(architecture=platform.machine(), compilers=found,
                tools=tools_available(), pilot=(lab.RESULTS / 'seminar-pilot.json').exists())


@app.get('/api/jobs/{job}')
def job_status(job: str):
    with LOCK:
        state = JOBS.get(job, {}).copy()
    if not state:
        raise HTTPException(404, 'Unknown job.')
    return state


@app.get('/api/data/{key}')
def dataset(key: str):
    if key not in SAVED_DATASETS and (len(key) != 32 or not all(c in '0123456789abcdef' for c in key)):
        raise HTTPException(400, 'Invalid dataset identifier.')
    path = lab.RESULTS / SAVED_DATASETS.get(key, f'{key}.json')
    if not path.is_file():
        raise HTTPException(404, 'Dataset is unavailable.')
    return FileResponse(path, media_type='application/json')


@app.get('/api/assembly')
def compiler_output(compiler: str, opt: str, source: str):
    try:
        return lab.assembly(compiler, opt, source)
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        raise HTTPException(400, error_text(exc)) from exc


@app.post('/api/run', status_code=202)
async def start_run(request: Request):
    data = await payload(request)
    try:
        config = lab.settings(data)
    except (ValueError, TypeError) as exc:
        raise HTTPException(400, error_text(exc)) from exc
    job = claim_job()
    threading.Thread(target=job_worker, args=(job, config), daemon=True).start()
    return {'job': job}


@app.post('/api/import')
async def import_run(request: Request):
    data = await payload(request, 48_000_000)
    try:
        return await run_in_threadpool(validate_import, data)
    except (ValueError, KeyError, TypeError) as exc:
        raise HTTPException(400, error_text(exc)) from exc


@app.post('/api/tool')
async def start_tool(request: Request):
    data = await payload(request)
    job = claim_job()
    try:
        return await run_in_threadpool(tool_run, data)
    except (TypeError, ValueError, OSError, subprocess.SubprocessError) as exc:
        raise HTTPException(400, error_text(exc)) from exc
    finally:
        with LOCK:
            JOBS.pop(job, None)


@app.get('/')
def home():
    path = DIST / 'index.html'
    if not path.is_file():
        raise HTTPException(404, 'Frontend build is unavailable. Run npm run build.')
    return FileResponse(path)


@app.get('/assets/{filename}')
def asset(filename: str):
    path = DIST / 'assets' / filename
    if filename.startswith('.') or not path.is_file():
        raise HTTPException(404, 'Asset not found.')
    return FileResponse(path)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    uvicorn.run(app, host='127.0.0.1', port=args.port)


if __name__ == '__main__':
    main()
