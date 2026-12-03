"""Save compiler listings and available dynamic validation logs."""

import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import platform
import shutil
import subprocess

from . import lab
from .server import tool_run, tools_available


def collect(directory, compiler):
    directory.mkdir(parents=True)
    summary = dict(architecture=platform.machine(), os=platform.platform(),
                   compiler=lab.compiler_version(compiler),
                   timestamp=datetime.now(timezone.utc).isoformat(),
                   listings={}, tools={})
    for opt in lab.FLAGS:
        for source, arithmetic in (('carry', 'wide'), ('engine', 'wide'), ('engine', 'shift-add')):
            listing = lab.assembly(compiler, opt, source, arithmetic)
            filename = f'{source}-{arithmetic}-{opt[1:]}.s'
            (directory / filename).write_text(listing['assembly'])
            summary['listings'][filename] = dict(target=listing['architecture'], flags=listing['flags'])
    if compiler == 'gcc' and platform.machine() == 'x86_64':
        filename = 'carry-x86-32-O2.s'
        flags = ['-m32', '-O2', '-ffreestanding', '-S']
        try:
            lab.compile_source(compiler, [*flags, str(lab.NATIVE / 'carry.c'), '-o', str(directory / filename)])
        except (OSError, subprocess.SubprocessError) as exc:
            summary['x86_32_carry'] = dict(state='Unavailable', reason=str(exc))
        else:
            summary['listings'][filename] = dict(target='x86 32-bit', flags=flags)

    for tool, available in tools_available().items():
        header = lab.NATIVE / 'vendor' / 'dudect.h'
        if not available:
            reason = ('Requires upstream native/vendor/dudect.h on x86-64.'
                      if tool == 'dudect' else 'Valgrind binary unavailable.')
            summary['tools'][tool] = dict(state='Unavailable', reason=reason)
            continue
        provenance = (dict(header_sha256=hashlib.sha256(header.read_bytes()).hexdigest())
                      if tool == 'dudect' else dict(version=subprocess.check_output(
                          [shutil.which('valgrind'), '--version'], text=True, timeout=5).strip()))
        runs = []
        for arithmetic in lab.ARITHMETIC_FLAGS:
            for algorithm in lab.ALGORITHMS:
                config = dict(tool=tool, algorithm=algorithm, compiler=compiler, opt='-O2',
                              arithmetic=arithmetic)
                filename = f'{tool}-{arithmetic}-{algorithm}.txt'
                try:
                    result = tool_run(config)
                except (OSError, ValueError, subprocess.SubprocessError) as exc:
                    output = getattr(exc, 'stderr', None) or str(exc)
                    result = dict(state='Failed', output=output)
                (directory / filename).write_text(result.pop('output'))
                runs.append(dict(algorithm=algorithm, arithmetic=arithmetic, log=filename, **{
                    key: result[key] for key in ('state', 'returncode') if key in result
                }))
        summary['tools'][tool] = dict(**provenance, runs=runs)
    (directory / 'validation.json').write_text(json.dumps(summary, indent=2) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--compiler', choices=lab.COMPILERS, required=True)
    parser.add_argument('--output', type=Path, required=True, help='A new results directory')
    args = parser.parse_args()
    try:
        collect(args.output, args.compiler)
    except FileExistsError as exc:
        parser.error(str(exc))


if __name__ == '__main__':
    main()
