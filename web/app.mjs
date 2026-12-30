import {el,make,fmt,select,start,failed} from './common.mjs';
import {exportCSV} from './common.mjs';
import {combine,matches,season,full,citywide,withSummary,warming as warm,occupancyRate} from './model.mjs';
const val=k=>el(k).value,fields=['kind','sector','model','temp','season'],label=y=>y+'–'+(+y+1),fmtTemp=t=>t==null?'Low unavailable':t+'°C';
const codes=['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun'];
async function load(file){
 const response=await fetch('./data/'+file);if(!response.ok)throw Error(file);
 const bytes=new Uint8Array(await response.arrayBuffer());
 const stream=new Blob([bytes]).stream();
 return new Response(bytes[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json()
}
function pair(id,track,u,c,noun){
 const rate=occupancyRate(u,c);
 el(id).textContent=fmt(u)+' of '+fmt(c)+' '+noun+' occupied'+(rate?' · '+rate:'');
 el(track).hidden=!rate;
 const fill=make('i');
 fill.style.width=rate?Math.min(100,u/c*100)+'%':'0%';
 el(track).replaceChildren(fill)
}
let seq=0;
start(async(d,last,link,params,edition)=>{
 const ticket=++seq,parts=await Promise.all(Object.values(d.files).map(load));if(ticket!==seq)return;
 const days=Object.entries(Object.assign({},...parts)).sort(([a],[b])=>a.localeCompare(b)),groups=[...new Set(days.flatMap(x=>Object.keys(x[1][1])))].sort().map(x=>x.split('|'));
 const list=a=>[...new Set(a)],types=list(groups.map(([u,k])=>u+'|'+k)),ys=list(days.map(([date])=>String(season(date)))).reverse();
 let selected=params.get('date')||d.latest;
 select('kind',types.map(v=>[v,v.split('|')[1]+(v.startsWith('BED')?' · beds':' · rooms')]),params.get('kind')||warm);
 select('season',ys.map(y=>[y,label(y)]),params.get('season')||String(season(selected)));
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
  const whole=citywide(val('kind'),val('sector'),val('model'));
  const displayRows=withSummary(rows,d.summaryRows,val('kind'),val('sector'),val('model'));
  el('subtitle').textContent=service+' · '+noun+' · '+label(y);
  el('headline').textContent=rows.length?n+' of '+rows.length+' nights at or above program capacity':'No nights match these filters';
  el('definition').textContent='Records through '+d.latest+'. The chart uses Toronto’s program-level counts at 4 a.m. Each square is one recorded date.';
  const calendar=el('calendar');calendar.replaceChildren();el('panel').hidden=!rows.length;
  el('empty').hidden=!!rows.length;
  el('why').hidden=val('kind')!==warm;
  el('pick').disabled=!rows.length;
  select('pick',rows.slice().reverse().map(([date])=>[date,date]),selected);
  el('pick').onchange=()=>show(rows.find(r=>r[0]===val('pick')));
  function show([date,t,u,c,r]){
   selected=date;el('pick').value=date;
   calendar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.date===date)));
   el('day').textContent=date;el('cold').textContent='Overnight · '+fmtTemp(t);
   el('scope').textContent=[service,val('sector'),val('model'),val('temp')!=='all'&&el('temp').selectedOptions[0].textContent].filter(Boolean).join(' · ');
   pair('total','meter',u,c,noun);
   el('programs').textContent=fmt(r)+' program record'+(r===1?'':'s')+' · 4 a.m.';
   el('wx').href=d.climate.replace('{year}',date.slice(0,4));
   const other=whole&&d.summaryRows?.[date];
   el('city').hidden=!whole;
   if(other){
    pair('contrast','city-meter',...other,'spaces');
    el('city-caption').textContent='All warming centres';
   }else{
    el('contrast').textContent=whole?'No summary saved for this night.':'';
    el('city-caption').textContent='';
    el('city-meter').hidden=true;
   }
   const differs=other&&(other[0]!==u||other[1]!==c);
   el('difference').textContent=differs?'A centre can stop taking new guests while people remain inside. In that case Toronto counts the remaining guests as capacity.':'';
   if(date==='2026-12-22'&&whole&&u===83&&c===143&&other?.[0]===83&&other[1]===83){
    const a=make('a','See the three program records');
    a.href='#sources';
    el('difference').append(' ',a,'.');
   }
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
    b.setAttribute('aria-label',b.title);b.dataset.date=date;b.dataset.level=u>=c?2:u>=c*.9?1:0;b.onclick=()=>{
     show(row);
     if(el('panel').getBoundingClientRect().top<48)el('panel').focus()
    };strip.append(b)
   }
   calendar.append(strip)
  }
  if(rows.length)show(rows.find(r=>r[0]===selected)||rows.at(-1));else{selected='';sync()}
  el('compare').replaceChildren(...Array.from(byYear,([year,records])=>{
   const node=make('div',null,'season'),b=make('button',label(year)),track=make('span'),meter=make('i'),num=full(records);
   b.setAttribute('aria-pressed',String(year===y));b.onclick=()=>{el('season').value=year;draw();el('compare').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
   meter.style.width=(records.length?num/records.length*100:0)+'%';track.append(meter);node.append(b,track,make('b',records.length?num+' / '+records.length+' · '+(num/records.length*100).toFixed(1)+'%':'No returns'));return node
  }));
  for(const col of document.querySelectorAll('.city-column'))col.hidden=!whole;
  el('table-note').textContent=service+' · '+noun+'. '+(whole?'City columns show warming centre spaces in the daily summary. A dash marks missing data.':'Program file only.');
  el('rows').replaceChildren(...displayRows.slice().reverse().map(row=>{let tr=make('tr');tr.append(...row.map(n=>make('td',fmt(n))));return tr}));
  el('csv').disabled=!rows.length;
  el('csv').onclick=()=>exportCSV('Toronto-'+label(y),[
   ['Date','Low C','Occupied','Capacity','Programs','Units','Service','Sector','Model','Source','City summary occupied spaces','City summary capacity','City summary source','Edition captured UTC'],
   ...displayRows.map(([date,t,u,c,n,su,sc])=>[date,t,u,c,n,noun,service,val('sector')||'All',val('model')||'All',d.city,su,sc,su==null?'':d.summary,edition.captured])
  ])
 }
 el('sector').onchange=()=>configure(val('sector'),val('model'));el('kind').onchange=()=>configure('','');
 for(const k of ['model','temp','season'])el(k).onchange=draw;
 for(const [id,v,s,m]of [['warm',warm,'',''],['family','ROOM|Shelter','Families','Emergency'],['youth','BED|Shelter','Youth','']])el(id).onclick=()=>{el('kind').value=v;el('temp').value='all';configure(s,m)};
 el('example').onclick=()=>{
  selected='2026-12-22';el('season').value=season(selected);el('kind').value=warm;el('temp').value='all';
  configure('','');el('pick').focus();el('pick').scrollIntoView({block:'center'})
 };
 configure(params.get('sector'),params.get('model'))
}).catch(failed)
