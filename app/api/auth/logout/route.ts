import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
export async function POST(){(await cookies()).delete('tc_session');return NextResponse.json({success:true});}
