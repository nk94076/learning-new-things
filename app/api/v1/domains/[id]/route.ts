import { NextResponse } from 'next/server';
import { db } from '../../../../../lib/db';
import { authenticateApiKey } from '../../../../../lib/api-key-auth';
import { fail } from '../../../../../lib/http';
type C={params:Promise<{id:string}>};
export async function GET(req:Request,c:C){
 const key=await authenticateApiKey(req,'domains:read');if(!key)return fail('Missing or insufficient API key',401);
 const {id}=await c.params;
 const {rows}=await db.query('SELECT id,hostname,label,method,status,created_at FROM domains WHERE id=$1 AND workspace_id=$2 AND archived_at IS NULL',[id,key.workspaceId]);
 return rows[0]?NextResponse.json({domain:rows[0]}):fail('Domain not found',404);
}
