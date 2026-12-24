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
