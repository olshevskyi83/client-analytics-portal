import {NextRequest,NextResponse} from 'next/server';import {sameOrigin} from '@/lib/security';
export async function POST(req:NextRequest){if(!sameOrigin(req))return NextResponse.json({error:'Forbidden'},{status:403});const response=NextResponse.redirect(new URL('/login',req.url),303);response.cookies.delete('portal_session');return response;}
