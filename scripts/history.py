"""Validate before writing. Retain each independently referenceable edition."""
from pathlib import Path
import datetime as dt, hashlib, json, subprocess, tempfile, os
from bs4 import BeautifulSoup
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'web/data'
CONFIG = json.loads((ROOT/'settings.json').read_text())
def read(url):
    return subprocess.check_output(['curl','--fail','--location','--show-error','--silent','--retry','2','--max-time','120','--proto','=https','--proto-redir','=https',url])
def table(t):
    return [[' '.join(n.get_text(' ',strip=True).replace('\u200b','').split()) for n in tr.select('th,td')] for tr in t.select('tr')]
def document(b):
    return BeautifulSoup(b,'html.parser',from_encoding='utf-8')
def encoded(obj):
    return (json.dumps(obj,ensure_ascii=False,separators=(',',':'),sort_keys=True,allow_nan=False)+'\n').encode()
def write(path,data):
    path.parent.mkdir(exist_ok=True,parents=True)
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        f.write(data)
    os.chmod(f.name,0o644)
    os.replace(f.name,path)
def previous():
    p=OUT/'index.json'
    if not p.exists():return {}
    return json.loads((OUT/json.loads(p.read_bytes())['editions'][-1]['file']).read_text())
def save(payload,n,edition,out=OUT):
    now=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    path=out/'index.json'
    idx=json.loads(path.read_bytes()) if path.exists() else {'editions':[]}
    data=encoded(payload)
    sha=hashlib.sha256(data).hexdigest()
    if not idx['editions'] or idx['editions'][-1]['sha256']!=sha:
        filename='archive/'+now[:10]+'-'+sha[:16]+'.json'
        write(out/filename,data)
        idx['editions'].append(dict(captured=now,file=filename,sha256=sha,edition=edition,count=n))
    for item in idx['editions']:
        if hashlib.sha256((out/item['file']).read_bytes()).hexdigest()!=item['sha256']:raise ValueError('Corrupt archive')
    idx.update(checked_at=now,count=n,latest=edition)
    write(path,encoded(idx))
    print(now,n,edition,'editions',len(idx['editions']))
