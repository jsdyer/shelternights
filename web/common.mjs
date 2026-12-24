export const el=id=>document.getElementById(id);
export const fmt=v=>v==null?'—':v.toLocaleString('en-CA');
export function make(tag,txt,cls){const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n}
export function select(id,pairs,k){const s=el(id);s.replaceChildren(...pairs.map(([val,name])=>new Option(name,val)));if(pairs.some(([v])=>String(v)===String(k)))s.value=k}
export function exportCSV(name,rows){
 const esc=s=>'"'+String(s??'').replace(/^[=+@]/,"'$&").replaceAll('"','""')+'"';
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(esc).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=make('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2500)
}
export async function fetchJSON(path){const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error('Unavailable');return r.json()}
export async function start(draw){
 const idx=await fetchJSON('./data/index.json');
 el('checked').textContent=idx.checked_at.slice(0,10);
 const entries=idx.editions, params=new URLSearchParams(location.hash.slice(1));
 select('capture',entries.map((e,i)=>[String(i),e.captured.slice(0,16).replace('T',' · ')+' UTC']).reverse(),String(entries.findIndex(e=>e.sha256===params.get('edition'))));
 let seq=0;
 async function change(){
  const ticket=++seq,n=+el('capture').value,entry=entries[n];
  el('download').href='./data/'+entry.file;
  const [data,last]=await Promise.all([fetchJSON('./data/'+entry.file),n>0?fetchJSON('./data/'+entries[n-1].file):null]);if(ticket!==seq)return;
  await draw(data,last,obj=>{const p=new URLSearchParams({...obj,edition:entry.sha256});history.replaceState(null,'','#'+p);el('permalink').href='#'+p}, new URLSearchParams(location.hash.slice(1)),entry);
 }
 el('capture').onchange=()=>change().catch(failed);await change()
}
export function failed(err){console.error(err);el('error').textContent='This saved edition could not be opened. Reload the page or follow the original source below.';el('error').hidden=false}
