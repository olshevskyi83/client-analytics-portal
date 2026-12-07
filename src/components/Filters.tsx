import type { Filters as F } from '@/lib/analytics';
export default function Filters({filters,campaigns,tenantId,action}:{filters:F;campaigns:{id:number;name:string}[];tenantId?:number;action:string}){
 return <form action={action} className="card flex flex-wrap items-end gap-3 p-4">
  {tenantId&&<input type="hidden" name="tenant" value={tenantId}/>}
  <label className="text-xs font-semibold text-slate-500">From<input aria-label="From date" className="input mt-1 block" type="date" name="from" defaultValue={filters.from}/></label>
  <label className="text-xs font-semibold text-slate-500">To<input aria-label="To date" className="input mt-1 block" type="date" name="to" defaultValue={filters.to}/></label>
  <label className="text-xs font-semibold text-slate-500">Channel<select aria-label="Channel" className="input mt-1 block min-w-36" name="channel" defaultValue={filters.channel}><option value="">All channels</option>{['Google Ads','Meta Ads','LinkedIn Ads'].map(x=><option key={x}>{x}</option>)}</select></label>
  <label className="text-xs font-semibold text-slate-500">Campaign<select aria-label="Campaign" className="input mt-1 block min-w-44 max-w-56" name="campaign" defaultValue={filters.campaign}><option value="">All campaigns</option>{campaigns.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
  <button className="btn-primary">Apply filters</button>
 </form>
}
