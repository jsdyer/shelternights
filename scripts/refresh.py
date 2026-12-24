"""Count city services by compatible unit, sector, service and program model."""
import csv,datetime as dt,io,hashlib,json,re,sys,collections
import gzip
from history import table,document,CONFIG,OUT,previous,read,save,encoded,write

def city(raw):
    groups=collections.defaultdict(lambda:collections.defaultdict(lambda:[0,0,0]))
    ids=set()
    for r in csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))):
        d=r['OCCUPANCY_DATE'].split('T')[0]
        if len(d)==8:d='20'+d
        dt.date.fromisoformat(d)
        key=(d,r['PROGRAM_ID'])
        if key in ids:raise ValueError('Duplicate program date')
        ids.add(key)
        unit={'Bed Based Capacity':'BED','Room Based Capacity':'ROOM'}[r['CAPACITY_TYPE']]
        row=groups[d]['|'.join([unit,r['OVERNIGHT_SERVICE_TYPE'] or 'Unspecified',r['SECTOR'],r['PROGRAM_MODEL'] or 'Unspecified'])]
        cap=int(float(r['CAPACITY_ACTUAL_'+unit]))
        used=int(float(r['OCCUPIED_'+unit+'S']))
        if min(cap,used)<0:raise ValueError('Negative count')
        row[0]+=used
        row[1]+=cap
        row[2]+=1
    if not groups or len(ids)<len(groups)*50:raise ValueError('Partial city extract')
    return groups

def hours(raw):
    readings={}
    for r in csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))):
        if r['CLIMATE_IDENTIFIER']!=CONFIG['station']:raise ValueError('Station changed')
        t=dt.datetime.fromisoformat(r['LOCAL_DATE'])
        if r['TEMP'] and (t.hour>=21 or t.hour<=4):
            if t in readings:raise ValueError('Duplicate climate observation')
            readings[t]=float(r['TEMP'])
    if not readings:raise ValueError('No temperatures')
    return readings

def minimum(readings,d):
    end=dt.datetime.fromisoformat(d+' 04:00:00')
    series=[readings.get(end-dt.timedelta(hours=h)) for h in range(8)]
    return None if None in series else min(series)

def summary(raw):
    doc=document(raw)
    reported=dt.date.fromisoformat(doc.select_one('meta[name=dmshort]')['content'])
    found={}
    for heading in doc.select('[aria-controls^="accordion-daily-shelter-overnight-service-usage-for-"]'):
        suffix=heading['aria-controls'].split('-for-')[-1]
        try:
            date=dt.datetime.strptime(str(reported.year)+'-'+suffix,'%Y-%B-%d').date()
        except ValueError:continue
        if date>reported:date=date.replace(year=date.year-1)
        for row in table(doc.find(id=heading['aria-controls'])):
            if len(row)==6 and row[0]=='Warming Centres' and all(x.isdigit() for x in row[2:5]):
                found[date.isoformat()]=[int(row[2]),int(row[4])]
    return found

def main(fetch=read,full=False):
    old=previous()
    resources=json.loads(fetch(CONFIG['city']))['result']['resources']
    files={};checksums={};days={};latest=0
    for res in resources:
        url=res['url']
        if not re.fullmatch('https://ckan0.cf.opendata.inter.prod-toronto.ca/datastore/dump/[a-f0-9-]+',url):continue
        year=res['name'].split('-')[-1]
        checksums[year]=res.get('last_modified')
        if not full and dt.date.today().day!=10 and year.isdigit() and year in old.get('files',{}) and old.get('checksums',{}).get(year)==checksums[year]:
            files.update({k:v for k,v in old['files'].items() if k.startswith(year)})
            continue
        rows=city(fetch(url))
        if days.keys()&rows.keys():raise ValueError('Overlapping annual files')
        days.update(rows)
        latest=max(latest,int(max(rows)[:4]))
    if not days or max(days)<old.get('latest',''):raise ValueError('Stale report')
    weather={}
    for year in range(int(min(days)[:4])-1,latest+1):
        weather.update(hours(fetch(CONFIG['climate'].format(year=year))))
    months=collections.defaultdict(dict)
    for d,g in sorted(days.items()):
        months[d[:4]][d]=[minimum(weather,d),g]
    for m,chunk in months.items():
        data=gzip.compress(encoded(chunk),mtime=0)
        f='years/'+m+'-'+hashlib.sha256(data).hexdigest()[:16]+'.json.gz'
        if not (OUT/f).exists():write(OUT/f,data)
        files[m]=f
    n=0
    for m,f in files.items():
        blob=(OUT/f).read_bytes()
        if hashlib.sha256(blob).hexdigest()[:16] not in f:raise ValueError('Damaged month')
        chunk=json.loads(gzip.decompress(blob))
        if old.get('files',{}).get(m) and not set(json.loads(gzip.decompress((OUT/old['files'][m]).read_bytes()))).issubset(chunk):raise ValueError('Lost dates')
        n+=len(chunk)
    if min(files)!=str(CONFIG['start']) or not set(old.get('files',{})).issubset(files):raise ValueError('Missing annual files')
    totals={**old.get('summaryRows',{}),**summary(fetch(CONFIG['summary']))}
    save(dict(files=files,summaryRows=totals,checksums=checksums,latest=max(days),**CONFIG),n,max(days))
if __name__=='__main__':main(full='--all' in sys.argv)
