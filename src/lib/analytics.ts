import { query } from './db';
export type Filters={ from:string; to:string; channel:string; campaign:string };
export type Totals={spend:number;revenue:number;impressions:number;clicks:number;conversions:number;roas:number;cpa:number;ctr:number;cpc:number;clickToConversion:number};
export type MetricRow={date:string;campaign_id:number;campaign:string;channel:string;spend:number;revenue:number;impressions:number;clicks:number;conversions:number};
const dateRE=/^\d{4}-\d{2}-\d{2}$/;
function validDate(s?:string):s is string{
 if(!s||!dateRE.test(s)) return false;
 const d=new Date(`${s}T00:00:00Z`);
 return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;
}
export function parseFilters(p:Record<string,string|undefined>):Filters{
 const now=new Date(); const end=now.toISOString().slice(0,10); const start=new Date(now.getTime()-29*86400000).toISOString().slice(0,10);
 const from=validDate(p.from)?p.from:start; const to=validDate(p.to)?p.to:end;
 return {from:from<=to?from:to,to:to>=from?to:from,channel:['Google Ads','Meta Ads','LinkedIn Ads'].includes(p.channel||'')?p.channel!:'',campaign:/^\d+$/.test(p.campaign||'')?p.campaign!:''};
}
export function totals(rows:MetricRow[]):Totals{
 const sum=(key:keyof MetricRow)=>rows.reduce((n,r)=>n+Number(r[key]),0);
 const spend=sum('spend'),revenue=sum('revenue'),impressions=sum('impressions'),clicks=sum('clicks'),conversions=sum('conversions');
 return {spend,revenue,impressions,clicks,conversions,roas:spend?revenue/spend:0,cpa:conversions?spend/conversions:0,ctr:impressions?clicks/impressions*100:0,cpc:clicks?spend/clicks:0,clickToConversion:clicks?conversions/clicks*100:0};
}
export async function metricRows(tenantId:number,f:Filters):Promise<MetricRow[]>{
 const rows=await query<MetricRow>(`SELECT m.date::text AS date,m.campaign_id,c.name AS campaign,c.channel,m.spend,m.revenue,m.impressions,m.clicks,m.conversions FROM daily_metrics m JOIN campaigns c ON c.id=m.campaign_id AND c.tenant_id=m.tenant_id WHERE m.tenant_id=$1 AND m.date BETWEEN $2 AND $3 AND ($4='' OR c.channel=$4) AND ($5='' OR m.campaign_id=$5::integer) ORDER BY m.date,c.name`,[tenantId,f.from,f.to,f.channel,f.campaign]);
 return rows.map(r=>({...r,spend:Number(r.spend),revenue:Number(r.revenue),impressions:Number(r.impressions),clicks:Number(r.clicks),conversions:Number(r.conversions)}));
}
export async function previousRows(tenantId:number,f:Filters){
 const start=new Date(`${f.from}T12:00:00Z`),end=new Date(`${f.to}T12:00:00Z`); const days=Math.round((end.getTime()-start.getTime())/86400000)+1;
 const prevTo=new Date(start.getTime()-86400000).toISOString().slice(0,10); const prevFrom=new Date(start.getTime()-days*86400000).toISOString().slice(0,10);
 return metricRows(tenantId,{...f,from:prevFrom,to:prevTo});
}
export function group(rows:MetricRow[],key:'date'|'channel'|'campaign'){
 const map=new Map<string,MetricRow[]>(); for(const r of rows){const k=String(r[key]);map.set(k,[...(map.get(k)||[]),r]);}
 return [...map.entries()].map(([name,items])=>({name,...totals(items),campaign_id:items[0].campaign_id,channel:items[0].channel}));
}
