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
