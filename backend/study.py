"""Run the synthetic-input timing study in fresh, sequential worker processes."""

import argparse
from collections import defaultdict
import json
from math import sqrt
import multiprocessing
from pathlib import Path
import random
from statistics import mean, stdev

from scipy.stats import t as student_t

from . import lab
from .analysis import summarize


def mean_interval(values):
    if len(values) < 2:
        return None
    center = mean(values)
    margin = float(student_t.ppf(.975, len(values) - 1)) * stdev(values) / sqrt(len(values))
    return [center - margin, center + margin]


def measure_session(task):
    config, arithmetic, session, block_pairs = task
    print(f"Hamming weights {config['case']}, {arithmetic}, session {session}", flush=True)
    return lab.trial(config, lambda *_: None, arithmetic=arithmetic, block_pairs=block_pairs)


def study_summary(data):
    meta = data['meta']
    rows = data['rows']
    repetitions = meta['repetitions']
    blocks = defaultdict(lambda: [[], []])
    for row in rows:
        block = row['order'] // (2 * meta['block_pairs'])
        blocks[row['algorithm'], row['session'], block][row['group']].append(row['ns'] / repetitions)

    measurements = defaultdict(list)
    for (algorithm, session, _), groups in blocks.items():
        if len(groups[0]) != len(groups[1]) or not groups[0]:
            raise RuntimeError('Study requires balanced, nonempty blocks.')
        measurements[algorithm, session].append(mean(groups[1]) - mean(groups[0]))

    session_means = {
        algorithm: {
            session: mean(row['ns'] / repetitions for row in rows
                          if row['algorithm'] == algorithm and row['session'] == session)
            for session in range(1, meta['sessions'] + 1)
        }
        for algorithm in meta['algorithms']
    }
    results = []
    for summary in data['results']:
        algorithm = summary['algorithm']
        sessions = []
        for stats in summary['sessions']:
            session = stats['session']
            baseline = session_means['sm'][session]
            average = session_means[algorithm][session]
            delta = measurements[algorithm, session]
            sessions.append(dict(**stats, mean_ns=average, blocks=len(delta),
                                 block_delta_mean_ns=mean(delta),
                                 block_delta_interval_95_ns=mean_interval(delta),
                                 mean_overhead_pct=100 * (average / baseline - 1)))
        effects = [session['block_delta_mean_ns'] for session in sessions]
        overheads = [session['mean_overhead_pct'] for session in sessions]
        results.append(dict(algorithm=algorithm, mean_ns=mean(session_means[algorithm].values()),
                            pooled_welch_t=summary['t'], session_delta_mean_ns=mean(effects),
                            session_delta_interval_95_ns=mean_interval(effects),
                            mean_overhead_pct=mean(overheads),
                            mean_overhead_interval_95_pct=mean_interval(overheads),
                            sessions=sessions))
    return dict(meta=meta, observations=len(rows), results=results)


def run(args):
    block_pairs = 250
    settings = {case: lab.settings(dict(case=case, count=args.count, seed=args.seed, sessions=1,
                                       algorithms=list(lab.ALGORITHMS), compiler=args.compiler,
                                       opt=args.opt)) for case in args.cases}
    # Use the same seeds for both arithmetic implementations, and rotate their
    # order to avoid always running one build before the other.
    order = [(case, arithmetic) for case in args.cases for arithmetic in args.arithmetic]
    random.Random(args.seed).shuffle(order)
    if len(set(order)) != len(order):
        raise ValueError('Specify each case and arithmetic implementation once.')
    args.output.mkdir(parents=True)
    collected = defaultdict(list)
    with multiprocessing.get_context('spawn').Pool(1, maxtasksperchild=1) as pool:
        for session in range(1, args.sessions + 1):
            for offset in range(len(order)):
                case, arithmetic = order[(offset + session - 1) % len(order)]
                config = dict(settings[case], seed=args.seed + session - 1)
                data = pool.apply(measure_session, ((config, arithmetic, session, block_pairs),))
                for row in data['rows']:
                    row['session'] = session
                collected[case, arithmetic].append(data)
    summaries = []
    for case, arithmetic in order:
        runs = collected[case, arithmetic]
        meta = dict(runs[0]['meta'], sessions=args.sessions, session_provenance=[
            {key: run['meta'][key] for key in ('seed', 'timestamp', 'correctness')}
            for run in runs])
        rows = [row for run in runs for row in run['rows']]
        data = dict(schema=1, meta=meta, rows=rows,
                    results=summarize(rows, meta['algorithms'], meta['repetitions']))
        filename = f"hw-{case.replace('/', '-')}-{arithmetic}.json"
        lab.save(filename, data, directory=args.output)
        summaries.append(dict(dataset=filename, **study_summary(data)))
    (args.output / 'summary.json').write_text(json.dumps(summaries, indent=2, allow_nan=False) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True, help='A new results directory')
    parser.add_argument('--compiler', choices=lab.COMPILERS, required=True)
    parser.add_argument('--opt', choices=lab.FLAGS, default='-O2')
    parser.add_argument('--cases', nargs='+', choices=lab.CASES, default=list(lab.CASES))
    parser.add_argument('--arithmetic', nargs='+', choices=lab.ARITHMETIC_FLAGS,
                        default=list(lab.ARITHMETIC_FLAGS))
    parser.add_argument('--count', type=int, default=10000, help='Batches per class per session')
    parser.add_argument('--sessions', type=int, choices=range(3, 6), default=3)
    parser.add_argument('--seed', type=int, default=41002)
    args = parser.parse_args()
    if not 0 <= args.seed <= 2**32 - args.sessions:
        parser.error('The seed and all derived session seeds must fit in uint32.')
    if args.count < 3 * 250 or args.count > 10000 or args.count % 250:
        parser.error('Use 750–10,000 batches per class, in multiples of 250.')
    try:
        run(args)
    except (ValueError, FileExistsError) as exc:
        parser.error(str(exc))


if __name__ == '__main__':
    main()
