from pathlib import Path
import sys,unittest,json,tempfile,hashlib
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import refresh,history
class PublicRecords(unittest.TestCase):
    def test_history(self):
        with tempfile.TemporaryDirectory() as folder:
            p=Path(folder)
            for i in [1,1,2]:
                history.save({'v':i},1,'2026',p)
            edits=json.loads((p/'index.json').read_bytes())['editions']
            self.assertEqual(len(edits),2)
            self.assertEqual(json.loads((p/edits[0]['file']).read_bytes()),{'v':1})
    def test_published_archive(self):
        index=json.loads((history.OUT/'index.json').read_bytes())
        self.assertGreater(index['count'],0)
        for e in index['editions']:
            self.assertEqual(hashlib.sha256((history.OUT/e['file']).read_bytes()).hexdigest(),e['sha256'])
    def test_history_integrity(self):
        import gzip
        for f in set(f for edition in json.loads((history.OUT/'index.json').read_bytes())['editions'] for f in json.loads((history.OUT/edition['file']).read_bytes())['files'].values()):
            raw=(history.OUT/f).read_bytes()
            self.assertIn(hashlib.sha256(raw).hexdigest()[:16],f)
            self.assertGreater(len(json.loads(gzip.decompress(raw))),0)
    def test_missing_hour(self):
        self.assertIsNone(refresh.minimum({},'2026-01-03'))
    def test_bad_download(self):
        with self.assertRaises(ValueError):refresh.city(b'empty')

    def test_december_example_sources(self):
        import csv,gzip
        with (history.OUT/'warming-centres-2026-12-22.csv').open(newline='') as f:
            records=list(csv.DictReader(f))
        self.assertEqual([(r['PROGRAM_ID'],r['OCCUPIED_BEDS'],r['CAPACITY_ACTUAL_BED']) for r in records],
                         [('17931','16','59'),('19073','17','22'),('19093','50','62')])
        self.assertTrue(all(r['OCCUPANCY_DATE']=='2026-12-22' and
                            r['OVERNIGHT_SERVICE_TYPE']=='Warming Centre' for r in records))
        edition=json.loads((history.OUT/'archive/2026-12-24-1939aa21a78e1d4e.json').read_bytes())
        self.assertEqual(edition['summaryRows']['2026-12-22'],[83,83])
        data=json.loads(gzip.decompress((history.OUT/edition['files']['2026']).read_bytes()))
        groups=data['2026-12-22'][1]
        rows=[v for key,v in groups.items() if key.startswith('BED|Warming Centre|')]
        self.assertEqual(list(map(sum,zip(*rows))),[83,143,3])
