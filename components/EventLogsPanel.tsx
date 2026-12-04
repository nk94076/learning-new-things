'use client';
import {useEffect,useState} from 'react';
type Row={id:string;kind:string;occurred_at:string;metadata:Record<string,unknown>};
export default function EventLogsPanel({domainId}:{domainId:string}){
 const [kind,setKind]=useState('all'),[rows,setRows]=useState<Row[]>([]),[cursor,setCursor]=useState<string|null>(null);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function load(before?:string){
  setBusy(true);setError('');
  try{
   const q=new URLSearchParams();
   if(kind!=='all')q.set('kind',kind);
   if(before)q.set('before',before);
   const r=await fetch('/api/domains/'+domainId+'/events?'+q,{cache:'no-store'});
   const d=await r.json();
   if(!r.ok)throw new Error(d.error||'Unable to load events');
   setRows(before?[...rows,...d.events]:d.events);
   setCursor(d.nextCursor??null);
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 useEffect(()=>{load();/* eslint-disable-next-line react-hooks/exhaustive-deps */},[domainId,kind]);
 const query=new URLSearchParams({format:'csv'});
 if(kind!=='all')query.set('kind',kind);
 return <div className="panel card moduleconsole">
  <h3>Recorded events</h3>
  <p className="note">Only events submitted from authorized server integrations appear here. This is not a raw visitor request log.</p>
  {error&&<p className="error">{error}</p>}
  <div className="modcheck">
   <label>Event type<select value={kind} onChange={e=>setKind(e.target.value)}><option value="all">All</option><option value="page_view">Page views</option><option value="conversion">Conversions</option><option value="error">Errors</option><option value="test">Tests</option></select></label>
   <button className="secondary" disabled={busy} onClick={()=>load()}>Refresh</button>
   <a className="secondary" href={'/api/domains/'+domainId+'/events?'+query}>Export CSV</a>
  </div>
  <div className="modlog">
   {rows.map(e=><div key={e.id} className="statline"><span>{new Date(e.occurred_at).toLocaleString()} · <strong>{e.kind}</strong></span><code>{JSON.stringify(e.metadata)}</code></div>)}
   {!rows.length&&<p className="note">No recorded events in this filter.</p>}
  </div>
  {cursor&&<button className="secondary" disabled={busy} onClick={()=>load(cursor)}>Load more</button>}
 </div>;
}
