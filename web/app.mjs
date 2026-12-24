import {el,make,fmt,select,start,failed} from './common.mjs';
import {exportCSV} from './common.mjs';
import {combine,matches,season,full} from './model.mjs';
const val=k=>el(k).value,fields=['kind','sector','model','temp','season'],label=y=>y+'–'+(+y+1),fmtTemp=t=>t==null?'Low unavailable':t+'°C';
const warm='BED|Warming Centre',codes=['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun'];
async function load(file){
 const response=await fetch('./data/'+file);if(!response.ok)throw Error(file);
 const bytes=new Uint8Array(await response.arrayBuffer());
 const stream=new Blob([bytes]).stream();
 return new Response(bytes[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json()
}
let seq=0;
start(async(d,last,link,params,edition)=>{
 const ticket=++seq,parts=await Promise.all(Object.values(d.files).map(load));if(ticket!==seq)return;
 const days=Object.entries(Object.assign({},...parts)).sort(([a],[b])=>a.localeCompare(b)),groups=[...new Set(days.flatMap(x=>Object.keys(x[1][1])))].sort().map(x=>x.split('|'));
 const list=a=>[...new Set(a)],types=list(groups.map(([u,k])=>u+'|'+k)),ys=list(days.map(([date])=>String(season(date)))).reverse();
 let selected=params.get('date')||d.latest;
 select('kind',types.map(v=>[v,v.split('|')[1]+(v.startsWith('BED')?' · beds':' · rooms')]),params.get('kind')||warm);
 select('season',ys.map(y=>[y,label(y)]),params.get('season'));
 el('temp').value=['warm','-10','0'].includes(params.get('temp'))?params.get('temp'):'all';
 function configure(s,m){
  const g=groups.filter(([u,k])=>u+'|'+k===val('kind'));
  select('sector',[['','All sectors'],...list(g.map(a=>a[2])).map(x=>[x,x])],s);
  select('model',[['','All models'],...list(g.filter(a=>!val('sector')||a[2]===val('sector')).map(a=>a[3])).map(x=>[x,x])],m);draw()
 }
 function draw(){
  const [unit,service]=val('kind').split('|'),noun=unit==='BED'?'beds':'rooms',y=+val('season');
  const byYear=new Map(ys.map(year=>[+year,[]]));
  for(const [date,[temp,group]] of days){
   if(!matches(temp,val('temp')))continue;
   const result=combine(group,val('kind'),val('sector'),val('model'));
   if(result)byYear.get(season(date)).push([date,temp,...result])
  }
  const rows=byYear.get(y),n=full(rows),sync=()=>link({...Object.fromEntries(fields.map(k=>[k,val(k)])),date:selected});
  el('subtitle').textContent=service+' · '+noun+' · '+label(y);
  el('headline').textContent=rows.length?n+' of '+rows.length+' reported nights at capacity':'No nights match these filters';
  el('definition').textContent='Records through '+d.latest+'. The chart uses Toronto’s program-level counts at 4 a.m. Each square is one recorded date.';
  const calendar=el('calendar');calendar.replaceChildren();el('panel').hidden=!rows.length;
  function show([date,t,u,c,r]){
   selected=date;
   calendar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.date===date)));
   el('day').textContent=date;el('cold').textContent='Overnight · '+fmtTemp(t);
   const fill=make('i');fill.style.width=Math.min(100,u/c*100)+'%';el('meter').replaceChildren(fill);
   el('total').textContent=fmt(u)+' of '+fmt(c)+' '+noun+' occupied ('+(100*u/c).toFixed(1)+'%) · '+r+' program records';
   el('wx').href=d.climate.replace('{year}',date.slice(0,4));
   const other=d.summaryRows[date];
   el('contrast').textContent=val('kind')===warm&&!val('sector')&&!val('model')&&other&&(other[0]!==u||other[1]!==c)?'The city summary showed '+other.join(' of ')+' for this date. Its figures differ from the program file. See the source note below.':'';
   sync()
  }
  for(let i=0;i<12;i++){
   const month=(i+6)%12+1,items=rows.filter(x=>+x[0].slice(5,7)===month);
   if(!items.length)continue;
   const strip=make('div',null,'month');strip.append(make('b',codes[i]));
   for(let j=1;j<=31;j++){
    const row=items.find(x=>+x[0].slice(-2)===j);
    if(!row){strip.append(make('i'));continue}
    const [date,t,u,c]=row,b=make('button',j);b.title=date+' · '+fmtTemp(t)+' · '+u+' of '+c+' '+noun;
    b.setAttribute('aria-label',b.title);b.dataset.date=date;b.dataset.level=u>=c?2:u>=c*.9?1:0;b.onclick=()=>show(row);strip.append(b)
   }
   calendar.append(strip)
  }
  if(rows.length)show(rows.find(r=>r[0]===selected)||rows.at(-1));else{selected='';sync()}
  el('compare').replaceChildren(...Array.from(byYear,([year,records])=>{
   const node=make('div',null,'season'),b=make('button',label(year)),track=make('span'),meter=make('i'),num=full(records);
   b.setAttribute('aria-pressed',String(year===y));b.onclick=()=>{el('season').value=year;draw();el('compare').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
   meter.style.width=(records.length?num/records.length*100:0)+'%';track.append(meter);node.append(b,track,make('b',records.length?num+' / '+records.length+' · '+(num/records.length*100).toFixed(1)+'%':'No returns'));return node
  }));
  el('rows').replaceChildren(...rows.slice().reverse().map(row=>{let tr=make('tr');tr.append(...row.map(n=>make('td',fmt(n))));return tr}));
  el('csv').disabled=!rows.length;
  el('csv').onclick=()=>exportCSV('Toronto-'+label(y),[['Date','Low C','Occupied','Capacity','Programs','Units','Service','Sector','Model','Source'],...rows.map(r=>[...r,noun,service,val('sector')||'All',val('model')||'All',d.city])])
 }
 el('sector').onchange=()=>configure(val('sector'),val('model'));el('kind').onchange=()=>configure('','');
 for(const k of ['model','temp','season'])el(k).onchange=draw;
 for(const [id,v,s,m]of [['warm',warm,'',''],['family','ROOM|Shelter','Families','Emergency'],['youth','BED|Shelter','Youth','']])el(id).onclick=()=>{el('kind').value=v;el('temp').value='all';configure(s,m)};
 configure(params.get('sector'),params.get('model'))
}).catch(failed)
