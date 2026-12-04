import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '../../../../../lib/db';
import { currentUser, membership, canWrite } from '../../../../../lib/auth';
import { rejectCrossOrigin } from '../../../../../lib/request-security';
import { fail } from '../../../../../lib/http';
type Context={params:Promise<{id:string}>};
const policy=z.object({
 enabled:z.boolean(),
 blocked_countries:z.array(z.string().regex(/^[A-Z]{2}$/)).max(249),
 blocked_cidrs:z.array(z.string().max(48)).max(500), // input validation does not imply edge enforcement
 rate_limit_per_minute:z.number().int().min(1).max(100000)
});
async function access(id:string){
 const u=await currentUser();if(!u)return null;
 const m=await membership(u.id);if(!m)return null;
 const {rows}=await db.query('SELECT id FROM domains WHERE id=$1 AND workspace_id=$2',[id,m.workspace_id]);
 return rows.length?m:null;
}
export async function GET(_r:Request,c:Context){
 const {id}=await c.params;const m=await access(id);if(!m)return fail('Not found',404);
 const {rows}=await db.query('SELECT enabled,blocked_countries,blocked_cidrs,rate_limit_per_minute FROM security_policies WHERE domain_id=$1',[id]);
 return NextResponse.json({policy:rows[0]??null,enforced:false,warning:'This is a draft configuration; enforcement requires a separate edge gateway.'});
}
export async function PUT(r:Request,c:Context){
 const origin=rejectCrossOrigin(r);if(origin)return origin;
 const {id}=await c.params;const m=await access(id);if(!m)return fail('Not found',404);if(!canWrite(m.role))return fail('Forbidden',403);
 let input;try{input=await r.json();}catch{return fail('Invalid JSON');}
 const p=policy.safeParse(input);if(!p.success)return fail('Invalid security configuration');
 const {enabled,blocked_countries,blocked_cidrs,rate_limit_per_minute}=p.data;
 await db.query(`INSERT INTO security_policies(domain_id,enabled,blocked_countries,blocked_cidrs,rate_limit_per_minute)
 VALUES($1,$2,$3,$4,$5) ON CONFLICT(domain_id) DO UPDATE SET
 enabled=$2,blocked_countries=$3,blocked_cidrs=$4,rate_limit_per_minute=$5`,
 [id,enabled,blocked_countries,blocked_cidrs,rate_limit_per_minute]);
 return NextResponse.json({saved:true,enforced:false});
}
