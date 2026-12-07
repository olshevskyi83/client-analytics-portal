import { NextRequest, NextResponse } from 'next/server';
export function sameOrigin(req:NextRequest){ const origin=req.headers.get('origin');return !origin||origin===trustedOrigin(); }
export function forbidden(){return NextResponse.json({error:'Forbidden'},{status:403});}
export function trustedOrigin(){
 const value=process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL;
 if(!value) throw new Error('APP_ORIGIN must be configured');
 const url=new URL(value);
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.pathname!=='/'||url.search||url.hash) throw new Error('APP_ORIGIN must be an origin');
 return url.origin;
}
export function redirectUrl(_req:NextRequest,path:string){
 if(!path.startsWith('/')||path.startsWith('//')||path.includes('\\')) throw new Error('Unsafe redirect path');
 return new URL(path,trustedOrigin());
}
