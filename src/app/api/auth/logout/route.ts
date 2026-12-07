import {withApiLogging} from '@/lib/logger';
import {NextRequest,NextResponse} from 'next/server';import {sameOrigin,redirectUrl} from '@/lib/security';
export const POST=withApiLogging(async (req:NextRequest)=>{if(!sameOrigin(req))return NextResponse.json({error:'Forbidden'},{status:403});const response=NextResponse.redirect(redirectUrl(req,'/login'),303);response.cookies.delete('portal_session');return response;})
