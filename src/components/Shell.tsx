import Link from 'next/link';
import { LayoutDashboard, Megaphone, FileBarChart, Users, Settings, LogOut, Activity } from 'lucide-react';
import type { User } from '@/lib/auth';
const nav=[['Dashboard','/dashboard',LayoutDashboard],['Campaigns','/campaigns',Megaphone],['Reports','/reports',FileBarChart],['Clients','/clients',Users],['Settings','/settings',Settings]] as const;
export default function Shell({user,tenant,active,children}:{user:User;tenant:{id:number;name:string;primary_color:string};active:string;children:React.ReactNode}){
 const suffix=user.role==='admin'?`?tenant=${tenant.id}`:'';
 return <div className="min-h-screen md:flex">
  <aside className="flex w-full shrink-0 flex-col bg-navy text-slate-300 md:fixed md:inset-y-0 md:w-64">
   <div className="flex items-center gap-3 px-6 py-7"><div className="rounded-xl bg-teal p-2 text-white"><Activity size={21}/></div><div><div className="text-lg font-bold tracking-tight text-white">signalboard<span className="text-teal">.</span></div><div className="text-[10px] uppercase tracking-[.2em] text-slate-400">Client intelligence</div></div></div>
   <div className="mx-4 mb-5 rounded-xl border border-white/10 bg-white/5 px-4 py-3"><div className="text-[10px] uppercase tracking-widest text-slate-400">Workspace</div><div className="mt-1 flex items-center gap-2 font-semibold text-white"><span className="h-2 w-2 rounded-full" style={{background:tenant.primary_color}}/>{tenant.name}</div></div>
   <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-1">{nav.filter(([label])=>label!=='Clients'||user.role==='admin').map(([label,href,Icon])=><Link key={label} href={href+suffix} className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium ${active===label?'bg-teal text-white':'hover:bg-white/10 hover:text-white'}`}><Icon size={18}/>{label}</Link>)}</nav>
   <div className="mt-auto hidden border-t border-white/10 p-4 md:block"><div className="mb-3 px-2 text-sm"><div className="font-semibold text-white">{user.name}</div><div className="truncate text-xs text-slate-400">{user.email}</div></div><form action="/api/auth/logout" method="post"><button className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-white/10"><LogOut size={16}/> Sign out</button></form></div>
  </aside>
  <main className="min-w-0 flex-1 md:ml-64"><div className="border-b border-slate-200 bg-white px-5 py-4 md:px-8"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-widest text-slate-400">{active} / {tenant.name}</span><div className="flex items-center gap-3"><span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-semibold text-teal">{user.role==='admin'?'Administrator':'Client workspace'}</span><span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">{user.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</span></div></div></div><div className="mx-auto max-w-7xl p-5 md:p-8">{children}</div></main>
 </div>
}
