import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { db } from '../../../lib/db';
import { currentUser,membership,canWrite } from '../../../lib/auth';
import { rejectCrossOrigin } from '../../../lib/request-security';
import { fail } from '../../../lib/http';
/** Offline content-consistency lab: accepts submitted HTML, never fetches external URLs or impersonates ad reviewers. */
const schema=z.object({
 label:z.string().max(100),
 originalHtml:z.string().max(100000),
 comparisonHtml:z.string().max(100000)
});
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const clean=(s:string)=>s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')
 .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
 .replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
export async function POST(req:Request){
 const cross=rejectCrossOrigin(req);if(cross)return cross;
 const u=await currentUser();if(!u)return fail('Unauthorized',401);
 const m=await membership(u.id);if(!m||!canWrite(m.role))return fail('Forbidden',403);
 let input;try{input=await req.json();}catch{return fail('Invalid JSON');}
 const p=schema.safeParse(input);if(!p.success)return fail('Invalid review input');
 const a=clean(p.data.originalHtml), b=clean(p.data.comparisonHtml);
 const result={label:p.data.label,contentIdentical:a===b,htmlIdentical:digest(p.data.originalHtml)===digest(p.data.comparisonHtml),originalLength:a.length,comparisonLength:b.length,warning:'Offline comparison only; not a Google Ads review or evasion verdict.'};
 await db.query('INSERT INTO review_checks(workspace_id,actor_id,result) VALUES($1,$2,$3)',[m.workspace_id,u.id,JSON.stringify(result)]);
 return NextResponse.json({result});
}
export async function GET(){
 const u=await currentUser();if(!u)return fail('Unauthorized',401);
 const m=await membership(u.id);if(!m)return fail('Forbidden',403);
 const {rows}=await db.query('SELECT id,result,created_at FROM review_checks WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 50',[m.workspace_id]);
 return NextResponse.json({reviews:rows});
}
