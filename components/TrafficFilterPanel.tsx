'use client';
import {useCallback,useEffect,useState} from 'react';
type EventRow={id:string;kind:string;occurred_at:string;metadata:Record<string,unknown>};
type Filter={kind:string;from:string;to:string;search:string};
const defaults:Filter={kind:'',from:'',to:'',search:''};
export default function TrafficFilterPanel({domainId}:{domainId:string}){
 const [draft,setDraft]=useState<Filter>(defaults);
 const [active,setActive]=useState<Filter>(defaults);
 const [rows,setRows]=useState<EventRow[]>([]);
 const [cursor,setCursor]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const buildQuery=useCallback((filter:Filter,before?:string,format?:string)=>{
  const q=new URLSearchParams();
  if(filter.kind)q.set('kind',filter.kind);
  if(filter.from)q.set('from',filter.from);
  if(filter.to)q.set('to',filter.to);
  if(filter.search.trim())q.set('search',filter.search.trim());
  if(before)q.set('before',before);
  if(format)q.set('format',format);
  return q.toString();
 },[]);
 const load=useCallback(async(filter:Filter,before?:string)=>{
  setBusy(true);setError('');
  try{
   const r=await fetch('/api/domains/'+domainId+'/events?'+buildQuery(filter,before),{cache:'no-store'});
   const data=await r.json();
   if(!r.ok)throw new Error(data.error||'Unable to load events');
   setRows(previous=>before?[...previous,...data.events]:data.events);
   setCursor(data.nextCursor??null);
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 },[domainId,buildQuery]);
 useEffect(()=>{void load(active);},[active,load]);
 const submit=()=>{
  if(draft.from&&draft.to&&draft.from>draft.to){setError('Start date must be before end date.');return;}
  setActive({...draft});setCursor(null);
 };
 const reset=()=>{setDraft(defaults);setActive(defaults);setCursor(null);};
 return <div className="panel card moduleconsole">
  <h3>Traffic event filter</h3>
  <p className="note">Filter actual recorded analytics events for this domain. This is a read-only log explorer, not visitor targeting or content routing. Data appears only after trusted integrations submit events.</p>
  <div className="traffic-filter-grid">
   <label>Event type<select value={draft.kind} onChange={e=>setDraft(x=>({...x,kind:e.target.value}))}>
    <option value="">All events</option><option value="page_view">Page views</option>
    <option value="conversion">Conversions</option><option value="error">Errors</option><option value="test">Test events</option>
   </select></label>
   <label>From date<input type="date" value={draft.from} onChange={e=>setDraft(x=>({...x,from:e.target.value}))}/></label>
   <label>To date<input type="date" value={draft.to} onChange={e=>setDraft(x=>({...x,to:e.target.value}))}/></label>
   <label>Search event metadata<input type="search" maxLength={80} value={draft.search} onChange={e=>setDraft(x=>({...x,search:e.target.value}))} placeholder="e.g. source"/></label>
  </div>
  <div className="traffic-filter-actions">
   <button className="primary" disabled={busy} onClick={submit}>Apply filters</button>
   <button className="secondary" disabled={busy} onClick={reset}>Reset</button>
   <button className="secondary" disabled={busy} onClick={()=>void load(active)}>Refresh</button>
   <a className="secondary" href={'/api/domains/'+domainId+'/events?'+buildQuery(active,undefined,'csv')}>Export filtered CSV</a>
  </div>
  {error&&<p className="error" role="alert">{error}</p>}
  <p className="note">{busy?'Loading...':rows.length+' recorded events loaded'}</p>
  <div className="modlog">
   {rows.map(e=><div className="statline" key={e.id}>
    <span>{new Date(e.occurred_at).toLocaleString()} · <strong>{e.kind}</strong></span>
    <code>{JSON.stringify(e.metadata??{})}</code>
   </div>)}
   {!busy&&!rows.length&&<p className="note">No matching events. Configure a trusted server-side analytics integration to record real traffic.</p>}
  </div>
  {cursor&&<button className="secondary" disabled={busy} onClick={()=>void load(active,cursor)}>Load more</button>}
 </div>;
}
