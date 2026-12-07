import { NextRequest, NextResponse } from 'next/server';
export function sameOrigin(req:NextRequest){ const origin=req.headers.get('origin');return !origin||origin===`${req.nextUrl.protocol}//${req.headers.get('host')}`; }
export function forbidden(){return NextResponse.json({error:'Forbidden'},{status:403});}
