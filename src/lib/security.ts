import { NextRequest, NextResponse } from 'next/server';
export function sameOrigin(req:NextRequest){ const origin=req.headers.get('origin');return !origin||origin===`${req.nextUrl.protocol}//${req.headers.get('host')}`; }
export function forbidden(){return NextResponse.json({error:'Forbidden'},{status:403});}
export function redirectUrl(req:NextRequest,path:string){
 const host=req.headers.get('x-forwarded-host')||req.headers.get('host')||req.nextUrl.host;
 const proto=req.headers.get('x-forwarded-proto')||req.nextUrl.protocol.replace(':','');
 return new URL(path,`${proto}://${host}`);
}
