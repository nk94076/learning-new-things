import { createHash } from 'node:crypto';
import { db } from './db';
export const hashApiKey=(raw:string)=>createHash('sha256').update(raw).digest('hex');
export type KeyContext={workspaceId:string; scopes:string[]; keyId:string};
export async function authenticateApiKey(req:Request,scope:string):Promise<KeyContext|null>{
 const raw=req.headers.get('x-api-key');
 if(!raw||!/^tc_sk_[a-f0-9]{64}$/.test(raw))return null;
 const {rows}=await db.query(`SELECT id,workspace_id,scopes FROM api_keys
 WHERE key_hash=$1 AND revoked_at IS NULL`,[hashApiKey(raw)]);
 if(!rows[0]||!rows[0].scopes.includes(scope))return null;
 return {workspaceId:rows[0].workspace_id,scopes:rows[0].scopes,keyId:rows[0].id};
}
