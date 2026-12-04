import {NextResponse} from 'next/server';
import {db} from '../../../../../lib/db';
import {currentUser,membership} from '../../../../../lib/auth';
import {fail} from '../../../../../lib/http';
type C={params:Promise<{id:string}>};
type Event={id:string;kind:string;occurred_at:string;metadata:Record<string,string|number|boolean>};
const allowed=new Set(['page_view','conversion','error','test']);
function csvCell(value:string){return '"'+value.replace(/"/g,'""')+'"';}
export async function GET(req:Request,c:C) {
 const user=await currentUser();if(!user)return fail('Unauthorized',401);
 const m=await membership(user.id);if(!m)return fail('Forbidden',403);
 const {id}=await c.params;
 const d=await db.query('SELECT id FROM domains WHERE id=$1 AND workspace_id=$2',[id,m.workspace_id]);
 if(!d.rowCount)return fail('Domain not found',404);
 const params=new URL(req.url).searchParams;
 const kind=params.get('kind');
 if(kind!==null&&!allowed.has(kind))return fail('Invalid event filter');
 const cursor=params.get('before');
 if(cursor!==null&&!/^[1-9][0-9]{0,17}$/.test(cursor))return fail('Invalid event cursor');
 const from=params.get('from');
 const to=params.get('to');
 if(from!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(from))return fail('Invalid start date');
 if(to!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(to))return fail('Invalid end date');
 if(from&&to&&from>to)return fail('Start date must not be after end date');
 const term=params.get('search')?.trim()??'';
 if(term.length>80)return fail('Search term too long');
 const csv=params.get('format')==='csv';
 const {rows}=await db.query(`SELECT id::text AS id,kind,occurred_at,metadata
 FROM domain_events WHERE domain_id=$1
 AND ($2::text IS NULL OR kind=$2)
 AND ($3::bigint IS NULL OR id < $3)
 AND ($4::date IS NULL OR occurred_at >= $4::date)
 AND ($5::date IS NULL OR occurred_at < $5::date + INTERVAL '1 day')
 AND ($6::text = '' OR metadata::text ILIKE '%' || $6 || '%')
 ORDER BY id DESC LIMIT $7`,[id,kind,cursor,from,to,term,csv?5000:100]);
 const events=rows as Event[];
 if(csv){
  const output=['id,kind,occurred_at,metadata',...events.map(e=>[
    csvCell(e.id),csvCell(e.kind),csvCell(new Date(e.occurred_at).toISOString()),
    csvCell(JSON.stringify(e.metadata??{}))
  ].join(','))].join('\r\n');
  return new NextResponse(output+'\r\n',{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="trafficcloud-events.csv"','Cache-Control':'no-store'}});
 }
 return NextResponse.json({events,nextCursor:events.length===100?events[events.length-1].id:null,source:'Trusted server-side events only'});
}
