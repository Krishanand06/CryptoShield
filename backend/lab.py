"""Compile, verify, and time the bundled defensive research kernels."""
import csv
import ctypes
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import platform
import random
import shutil
import subprocess
import tempfile
import time

from .analysis import summarize

ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'native'
RESULTS = ROOT / 'results'
MODULUS = 2147483647
REPETITIONS = 64
ALGORITHMS = ('sm', 'sma', 'ladder')
CASES = {'8/24': (8, 24), '12/20': (12, 20), '15/17': (15, 17), '16/16': (16, 16)}
FLAGS = ('-O0', '-O2', '-O3')
ARITHMETIC_FLAGS = {'wide': (), 'shift-add': ('-DCRYPTOSHIELD_SHIFT_ADD',)}
COMPILERS = {name: path for name in ('clang', 'gcc') if (path := shutil.which(name))}
ROW_FIELDS = ('algorithm', 'session', 'order', 'group', 'base', 'exponent', 'ns')


def compiler_version(name):
    if name not in COMPILERS:
        raise ValueError('Select an installed compiler.')
    output = subprocess.check_output([COMPILERS[name], '--version'],
                                     stderr=subprocess.PIPE, text=True, timeout=15)
    if not output.strip():
        raise ValueError('Compiler did not report a version.')
    return output.splitlines()[0]


def class_weights(case):
    if not isinstance(case, str):
        raise ValueError('Choose two Hamming weights.')
    if case in CASES:
        return CASES[case]
    parts = case.split('/')
    if len(parts) != 2 or any(not part.isascii() or not part.isdecimal() or len(part) > 2 for part in parts):
        raise ValueError('Enter two different whole-number weights from 1 to 32.')
    a, b = map(int, parts)
    if not 1 <= a <= 32 or not 1 <= b <= 32 or a == b or case != f'{a}/{b}':
        raise ValueError('Enter two different whole-number weights from 1 to 32.')
    return a, b


def class_labels(case):
    if case == '16/16':
        return ['HW 16, bit 30 = 0', 'HW 16, bit 30 = 1']
    return [f'HW {weight}' for weight in class_weights(case)]


def settings(payload):
    case, count, seed, sessions, algorithms, compiler, opt = (
        payload.get(k) for k in ('case', 'count', 'seed', 'sessions', 'algorithms', 'compiler', 'opt'))
    class_weights(case)
    if opt not in FLAGS or compiler not in COMPILERS:
        raise ValueError('Unsupported comparison, compiler or optimization.')
    for val, lo, hi in ((count, 100, 10000), (seed, 0, 2**32-1), (sessions, 1, 5)):
        if type(val) is not int or not lo <= val <= hi:
            raise ValueError('Use 100–10,000 samples per class, 1–5 sessions, and a uint32 seed.')
    if not isinstance(algorithms, list) or not algorithms or any(a not in ALGORITHMS for a in algorithms) or len(set(algorithms)) != len(algorithms):
        raise ValueError('Select one or more distinct algorithms.')
    return dict(case=case, count=count, seed=seed, sessions=sessions, algorithms=algorithms, compiler=compiler, opt=opt)


def generate_secret(rng, case, group):
    weight = class_weights(case)[group]
    if case == '16/16':
        return (1 << 31) | (group << 30) | sum(1 << j for j in rng.sample(range(30), weight - 1 - group))
    return (1 << 31) | sum(1 << j for j in rng.sample(range(31), weight - 1))


def compile_source(name, args):
    subprocess.run([COMPILERS[name], *args], check=True, capture_output=True, text=True, timeout=35)


def assembly(compiler, opt, source, arithmetic='wide'):
    if compiler not in COMPILERS or opt not in FLAGS or source not in ('carry', 'engine'):
        raise ValueError('Unsupported compiler, optimization or source.')
    path = NATIVE / (source + '.c')
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / 'output.s'
        flags = [opt, '-std=c11', '-S', *ARITHMETIC_FLAGS[arithmetic]]
        compile_source(compiler, [*flags, str(path), '-o', str(out)])
        return dict(source=path.read_text(), assembly=out.read_text(),
                    compiler=compiler_version(compiler), architecture=platform.machine(), flags=flags)


def verify(lib):
    u32 = ctypes.c_uint32
    functions = [getattr(lib, a) for a in ALGORITHMS]
    for f in functions:
        f.argtypes = [u32, u32]
        f.restype = u32
    rng = random.Random(86)
    inputs = [(b, d) for b in (0, 1, MODULUS - 1, MODULUS, 2**32 - 1)
              for d in (0, 1, 2, 1 << 31, 2**32 - 1)]
    inputs.extend((rng.getrandbits(32), rng.getrandbits(32)) for _ in range(10000))
    for b, d in inputs:
        expected = pow(b, d, MODULUS)
        if any(f(b, d) != expected for f in functions):
            raise RuntimeError('Native correctness test failed.')
    return len(inputs)


def trial(config, progress, *, arithmetic='wide', block_pairs=None):
    compiler, opt = config['compiler'], config['opt']
    version = compiler_version(compiler)
    compiler_flags = [opt, '-std=c11', '-fPIC', '-dynamiclib' if platform.system() == 'Darwin' else '-shared']
    compiler_flags.extend(ARITHMETIC_FLAGS[arithmetic])
    observations = []
    with tempfile.TemporaryDirectory() as tmp:
        libpath = Path(tmp) / 'engine'
        progress('Compiling', 0)
        compile_source(compiler, [*compiler_flags, str(NATIVE / 'engine.c'), '-o', str(libpath)])
        lib = ctypes.CDLL(str(libpath))
        progress('Checking native arithmetic', 0)
        checked = verify(lib)
        u32, u64 = ctypes.c_uint32, ctypes.c_uint64
        lib.measure.argtypes = [ctypes.c_uint, ctypes.POINTER(u32), ctypes.POINTER(u32),
                               ctypes.POINTER(u64), ctypes.c_size_t, ctypes.c_uint]
        lib.measure.restype = None

        def measure(algorithm, cases):
            size = len(cases)
            times = (u64 * size)()
            lib.measure(ALGORITHMS.index(algorithm), (u32 * size)(*(r[1] for r in cases)),
                        (u32 * size)(*(r[2] for r in cases)), times, size, REPETITIONS)
            return times

        count_done = 0
        for session in range(1, config['sessions'] + 1):
            rng = random.Random(config['seed'] + session - 1)
            cases = []
            for _ in range(config['count']):
                base = rng.randrange(2, MODULUS - 1)
                cases.extend((g, base, generate_secret(rng, config['case'], g)) for g in (0, 1))
            run_order = config['algorithms'][:]
            rng.shuffle(run_order)
            for algorithm in run_order:
                if block_pairs is None:
                    rng.shuffle(cases)
                    ordered = cases
                else:
                    block_rows = 2 * block_pairs
                    ordered = []
                    for start in range(0, len(cases), block_rows):
                        block = cases[start:start + block_rows]
                        rng.shuffle(block)
                        ordered.extend(block)
                measure(algorithm, ordered[:256])
                progress(f'Measuring session {session} · {algorithm}', count_done)
                for order, (ns, (g, b, d)) in enumerate(zip(measure(algorithm, ordered), ordered)):
                    observations.append(dict(zip(ROW_FIELDS, (algorithm, session, order, g, b, d, ns))))
                count_done += len(cases)
            if session != config['sessions']:
                time.sleep(.15)
    progress('Analyzing untrimmed observations', len(observations))
    cpu = platform.processor() or platform.machine()
    if platform.system() == 'Darwin':
        try:
            cpu = subprocess.check_output(['sysctl', '-n', 'machdep.cpu.brand_string'],
                                          stderr=subprocess.DEVNULL, text=True, timeout=3).strip() or cpu
        except (OSError, subprocess.SubprocessError):
            try:
                details = subprocess.check_output(['system_profiler', 'SPHardwareDataType', '-json'],
                                                  stderr=subprocess.DEVNULL, text=True, timeout=4)
                cpu = json.loads(details)['SPHardwareDataType'][0].get('chip_type', cpu)
            except (OSError, subprocess.SubprocessError, ValueError, KeyError, IndexError):
                pass
    elif Path('/proc/cpuinfo').exists():
        cpu = next((line.split(':', 1)[1].strip() for line in Path('/proc/cpuinfo').read_text().splitlines()
                    if line.startswith(('model name', 'Hardware')) and ':' in line), cpu)
    meta = dict(**config, width=32, modulus=MODULUS, compiler_version=version, flags=compiler_flags,
                architecture=platform.machine(), cpu=cpu, os=platform.platform(), correctness=checked,
                source='Native timing', repetitions=REPETITIONS, timestamp=datetime.now(timezone.utc).isoformat(),
                timer='CLOCK_MONOTONIC', timer_resolution_ns=round(time.clock_getres(time.CLOCK_MONOTONIC)*1e9),
                class_definitions=class_labels(config['case']), arithmetic=arithmetic, block_pairs=block_pairs)
    return dict(schema=1, meta=meta, rows=observations, results=summarize(observations, config['algorithms'], REPETITIONS))


def save(path, data, *, directory=None):
    directory = RESULTS if directory is None else directory
    directory.mkdir(exist_ok=True)
    dest = directory / path
    temporary = dest.with_suffix('.json.tmp')
    csv_path = dest.with_suffix('.csv')
    temporary_csv = dest.with_suffix('.csv.tmp')
    try:
        with temporary.open('w') as f:
            json.dump(data, f, separators=(',', ':'), allow_nan=False)
        with temporary_csv.open('w', newline='') as f:
            writer = csv.writer(f)
            writer.writerow((*ROW_FIELDS[:-1], 'batch_elapsed_ns'))
            writer.writerows(tuple(row[k] for k in ROW_FIELDS) for row in data['rows'])
        os.replace(temporary_csv, csv_path)
        os.replace(temporary, dest)
    finally:
        temporary.unlink(missing_ok=True)
        temporary_csv.unlink(missing_ok=True)
