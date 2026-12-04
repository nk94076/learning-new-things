import { NextResponse } from 'next/server';
import { db } from '../../../../lib/db';
import { authenticateApiKey } from '../../../../lib/api-key-auth';
import { fail } from '../../../../lib/http';
export async function GET(req:Request){
 const key=await authenticateApiKey(req,'domains:read');
 if(!key)return fail('Missing or insufficient API key',401);
 const {rows}=await db.query(`SELECT id,hostname,label,method,status,created_at
 FROM domains WHERE workspace_id=$1 AND archived_at IS NULL ORDER BY created_at DESC LIMIT 500`,[key.workspaceId]);
 return NextResponse.json({domains:rows});
}
