import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { query } from './db';
export type User = { id:number; email:string; name:string; role:'admin'|'client'; tenant_id:number|null };
const secret=()=>new TextEncoder().encode(process.env.SESSION_SECRET || '');
export async function makeSession(user:User){ return new SignJWT({ role:user.role }).setProtectedHeader({alg:'HS256'}).setSubject(String(user.id)).setIssuedAt().setExpirationTime('7d').sign(secret()); }
export async function currentUser():Promise<User|null>{
 const token=(await cookies()).get('portal_session')?.value;
 if(!token) return null;
 try { const {payload}=await jwtVerify(token,secret()); const rows=await query<User>('SELECT id,email,name,role,tenant_id FROM users WHERE id=$1',[Number(payload.sub)]); return rows[0]??null; } catch { return null; }
}
export async function requireUser(){ const user=await currentUser(); if(!user) redirect('/login'); return user; }
export async function tenantFor(user:User, requested?:string|null){
 const id=user.role==='admin' ? Number(requested)||1 : user.tenant_id;
 if(!id) throw new Error('No workspace');
 const rows=await query<{id:number;name:string;slug:string;primary_color:string;logo_url:string|null}>('SELECT id,name,slug,primary_color,logo_url FROM tenants WHERE id=$1',[id]);
 if(!rows[0]) throw new Error('Workspace not found');
 return rows[0];
}
