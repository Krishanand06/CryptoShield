import csv
import json
import math
from pathlib import Path
from statistics import mean, stdev
import unittest
import tempfile
from unittest.mock import patch

from backend import lab
from backend.server import validate_import

COMPILER = next(iter(lab.COMPILERS), None)


class TimingLabTests(unittest.TestCase):
    @unittest.skipUnless(COMPILER, 'Native compiler required')
    def test_all_classes_and_optimization(self):
        for case, opt in zip(lab.CASES, ('-O0', '-O2', '-O3', '-O2')):
            with self.subTest(case=case, opt=opt):
                config = lab.settings(dict(case=case, count=100, seed=48, sessions=2,
                                           algorithms=list(lab.ALGORITHMS), compiler=COMPILER, opt=opt))
                data = lab.trial(config, lambda *_: None)
                self.assertEqual(data['meta']['correctness'], 10025)
                self.assertEqual(len(data['rows']), 1200)
                imported = validate_import(json.loads(json.dumps(data)))
                self.assertEqual(imported['results'], data['results'])
                for item in data['results']:
                    groups = [[r['ns']/lab.REPETITIONS for r in data['rows']
                               if r['algorithm'] == item['algorithm'] and r['group'] == g] for g in (0, 1)]
                    vals = list(map(mean, groups))
                    self.assertEqual(item['n'], [200, 200])
                    self.assertEqual(item['mean'], vals)
                    error = math.sqrt(sum(stdev(g)**2/len(g) for g in groups))
                    if error:
                        self.assertAlmostEqual(item['t'], (vals[1]-vals[0])/error)
                    self.assertEqual(sum(sum(b) for b in item['histogram'])+sum(item['clipped']), 400)
                bad = json.loads(json.dumps(data))
                bad['rows'][0]['exponent'] = 0
                with self.assertRaises(ValueError):
                    validate_import(bad)

    @unittest.skipUnless(COMPILER, 'Native compiler required')
    def test_real_assembly(self):
        for program in ('carry', 'engine'):
            for opt in lab.FLAGS:
                result = lab.assembly(COMPILER, opt, program)
                self.assertIn(opt, result['flags'])
                self.assertIn('wide_add' if program == 'carry' else 'ladder', result['assembly'])

    @unittest.skipUnless(COMPILER, 'Native compiler required')
    def test_shift_add_study_batches_remain_balanced_and_importable(self):
        config = lab.settings(dict(case='16/16', count=120, seed=48, sessions=1,
                                   algorithms=list(lab.ALGORITHMS), compiler=COMPILER, opt='-O2'))
        data = lab.trial(config, lambda *_: None, arithmetic='shift-add', block_pairs=50)
        self.assertEqual(data['meta']['correctness'], 10025)
        self.assertIn('-DCRYPTOSHIELD_SHIFT_ADD', data['meta']['flags'])
        self.assertEqual(validate_import(data)['results'], data['results'])
        for algorithm in lab.ALGORITHMS:
            rows = [row for row in data['rows'] if row['algorithm'] == algorithm]
            for start in range(0, len(rows), 100):
                block = rows[start:start + 100]
                for group in (0, 1):
                    self.assertEqual(sum(row['group'] == group for row in block), len(block) // 2)

    def test_rejects_arbitrary_compiler(self):
        with self.assertRaises(ValueError):
            lab.settings(dict(case='8/24', count=100, seed=48, sessions=1,
                              algorithms=['sm'], compiler='custom-command', opt='-O2'))

    def test_bundled_native_pilot(self):
        d = json.loads((lab.RESULTS / 'seminar-pilot.json').read_text())
        for actual, saved in zip(validate_import(d)['results'], d['results'], strict=True):
            # SciPy builds on different targets can round the t quantile differently.
            for fresh, old in zip(actual['interval'], saved['interval'], strict=True):
                self.assertAlmostEqual(fresh, old, places=10)
            self.assertEqual(dict(actual, interval=saved['interval']), saved)
        self.assertEqual(len(d['rows']), 9600)
        self.assertEqual(d['meta']['source'], 'Native timing')

    def test_save_preserves_raw_rows_in_both_formats(self):
        data = json.loads((lab.RESULTS / 'seminar-pilot.json').read_text())
        with tempfile.TemporaryDirectory() as tmp, patch.object(lab, 'RESULTS', Path(tmp)):
            lab.save('test.json', data)
            self.assertEqual(json.loads((Path(tmp) / 'test.json').read_text()), data)
            with (Path(tmp) / 'test.csv').open(newline='') as f:
                rows = list(csv.DictReader(f))
            self.assertEqual(len(rows), len(data['rows']))
            for actual, original in zip(rows, data['rows']):
                self.assertEqual(actual['algorithm'], original['algorithm'])
                for key in ('session', 'order', 'group', 'base', 'exponent'):
                    self.assertEqual(int(actual[key]), original[key])
                self.assertEqual(int(actual['batch_elapsed_ns']), original['ns'])

    @unittest.skipUnless(COMPILER, 'Native compiler required')
    def test_custom_weights_are_measured_and_importable(self):
        config = lab.settings(dict(case='11/19', count=100, seed=48, sessions=1,
                                   algorithms=['sm'], compiler=COMPILER, opt='-O2'))
        data = lab.trial(config, lambda *_: None)
        self.assertEqual(data['meta']['class_definitions'], ['HW 11', 'HW 19'])
        self.assertEqual(validate_import(data)['results'], data['results'])
        for row in data['rows']:
            self.assertEqual(bin(row['exponent']).count('1'), (11, 19)[row['group']])
        for invalid in ['0/17', '8/33', '11/11', '01/2', None]:
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                lab.settings(dict(config, case=invalid))
