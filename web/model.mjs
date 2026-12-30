export function season(d){return +d.slice(0,4)-Number(+d.slice(5,7)<7)}
export function matches(t,which){return which==='all'||(t!=null&&(which==='warm'?t>=0:t<Number(which)))}
export function combine(group,type,sector,model){
 let used=0,cap=0,n=0;
 for(const [k,[u,c,r]] of Object.entries(group)){
  const [unit,kind,s,m]=k.split('|');
  if(unit+'|'+kind!==type||sector&&sector!==s||model&&model!==m)continue;
  used+=u;cap+=c;n+=r
 }
 return cap>0?[used,cap,n]:null
}
export const full=rows=>rows.filter(x=>x[2]>=x[3]).length;

export const warming='BED|Warming Centre';
export const citywide=(kind,sector,model)=>kind===warming&&!sector&&!model;
export const occupancyRate=(used,capacity)=>capacity>0?(100*used/capacity).toFixed(1)+'%':null;

// A citywide count cannot stand in for a missing program value or a subgroup.
export function withSummary(rows,summaries,kind,sector,model){
 if(!citywide(kind,sector,model))return rows;
 return rows.map(row=>[...row,...(summaries?.[row[0]]??[null,null])])
}
