import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { rejectCrossOrigin } from '../../../../lib/request-security';
export async function POST(req:Request){const cross=rejectCrossOrigin(req);if(cross)return cross;(await cookies()).delete('tc_session');return NextResponse.json({success:true});}
