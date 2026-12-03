"""Untrimmed summaries. Confidence intervals assume independent observations."""
from math import sqrt
from statistics import mean, median, stdev

import numpy as np
from scipy.stats import t as student_t


def welch(n, averages, sd, confidence=True):
    variances = [s * s / k for s, k in zip(sd, n)]
    error = sqrt(sum(variances))
    delta = averages[1] - averages[0]
    if error == 0:
        return None, None
    interval = None
    if confidence:
        df = sum(variances)**2 / sum(v**2 / (k - 1) for v, k in zip(variances, n))
        margin = float(student_t.ppf(.975, df)) * error
        interval = [delta - margin, delta + margin]
    return delta / error, interval


def running_welch(rows):
    counts, averages, squares = [0, 0], [0., 0.], [0., 0.]
    stride = max(1, len(rows) // 90)
    points = []
    for i, (group, duration) in enumerate(rows, 1):
        counts[group] += 1
        delta = duration - averages[group]
        averages[group] += delta / counts[group]
        squares[group] += delta * (duration - averages[group])
        if min(counts) >= 20 and (i % stride == 0 or i == len(rows)):
            sd = [sqrt(max(0, q / (n - 1))) for q, n in zip(squares, counts)]
            t, _ = welch(counts, averages, sd, confidence=False)
            if t is not None:
                points.append([i, t])
    return points


def summarize(records, algorithms, repetitions):
    results = []
    for algorithm in algorithms:
        rows = [dict(r, ns=r['ns'] / repetitions) for r in records if r['algorithm'] == algorithm]
        groups = [[r['ns'] for r in rows if r['group'] == g] for g in (0, 1)]
        n = list(map(len, groups))
        av = list(map(mean, groups))
        med = list(map(median, groups))
        sd = list(map(stdev, groups))
        t, interval = welch(n, av, sd)
        box = [np.percentile(g, [0, 25, 50, 75, 100]).tolist() for g in groups]
        # A shared, trimmed visual range keeps extreme scheduler delays from flattening the chart.
        combined = sorted(groups[0] + groups[1])
        lo, hi = combined[int(len(combined) * .01)], combined[int(len(combined) * .99)]
        width = max(1 / repetitions, (hi - lo + 1 / repetitions) / 32)
        histogram = [[0, 0] for _ in range(32)]
        clipped = [0, 0]
        for group, values in enumerate(groups):
            for value in values:
                index = int((value - lo) // width)
                if lo <= value <= hi and 0 <= index < 32:
                    histogram[index][group] += 1
                else:
                    clipped[group] += 1
        sessions = []
        for session in sorted({r['session'] for r in rows}):
            subset = [r for r in rows if r['session'] == session]
            measurements = [[r['ns'] for r in subset if r['group'] == g] for g in (0, 1)]
            averages = list(map(mean, measurements))
            session_t, _ = welch(list(map(len, measurements)), averages, list(map(stdev, measurements)))
            sessions.append({'session': session, 'delta': averages[1] - averages[0], 't': session_t})
        results.append(dict(algorithm=algorithm, n=n, mean=av, median=med, sd=sd, box=box, t=t,
                            interval=interval, mean_delta=av[1]-av[0], median_delta=med[1]-med[0],
                            histogram=histogram, histogram_start=lo, histogram_width=width,
                            clipped=clipped, sessions=sessions,
                            cumulative=running_welch([(r['group'], r['ns']) for r in rows])))
    baseline_rows = [r['ns'] for r in records if r['algorithm'] == 'sm']
    baseline = median(baseline_rows) / repetitions if baseline_rows else None
    for item in results:
        pooled = median([r['ns'] for r in records if r['algorithm'] == item['algorithm']]) / repetitions
        item['overhead'] = 100 * (pooled / baseline - 1) if baseline else None
    return results
