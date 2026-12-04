'use client';
import {useEffect,useMemo,useState} from 'react';
type EventRow={day:string;kind:string;total:number};
type Overall={daily?:EventRow[];series?:EventRow[];totals?:Array<{kind:string;total:number}>;source?:string;note?:string;byDomain?:unknown[]};
export default function AnalyticsPanel({domainId}:{domainId?:string}){
 const [result,setResult]=useState<Overall|null>(null);
 const [error,setError]=useState(''),[loading,setLoading]=useState(true);
 const endpoint=domainId?'/api/domains/'+domainId+'/analytics':'/api/analytics/overview';
 async function load(){
  setLoading(true);setError('');
  try{const r=await fetch(endpoint,{cache:'no-store'});const d=await r.json();if(!r.ok)throw new Error(d.error||'Request failed');setResult(d);}
  catch(e){setError((e as Error).message);}finally{setLoading(false);}
 }
 useEffect(()=>{load();/* eslint-disable-next-line react-hooks/exhaustive-deps */},[endpoint]);
 const stats=useMemo(()=>{
  const events=result?.daily??result?.series??[];
  const days=new Map<string,{date:string;visits:number;conversions:number;errors:number}>();
  for(const e of events) {
    const date=e.day.slice(0,10);
    const day=days.get(date)??{date,visits:0,conversions:0,errors:0};
    if(e.kind==='page_view')day.visits+=Number(e.total);
    if(e.kind==='conversion')day.conversions+=Number(e.total);
    if(e.kind==='error')day.errors+=Number(e.total);
    days.set(date,day);
  }
  const list=Array.from(days.values()).sort((a,b)=>a.date.localeCompare(b.date));
  const visits=list.reduce((s,v)=>s+v.visits,0);
  const conversions=list.reduce((s,v)=>s+v.conversions,0);
  const errors=list.reduce((s,v)=>s+v.errors,0);
  return {list,visits,conversions,errors};
 },[result]);
 const chart=stats.list.length?stats.list:Array.from({length:7},(_,i)=>({date:'Day '+(i+1),visits:0,conversions:0,errors:0}));
 const max=Math.max(1,...chart.map(d=>d.visits));
 return <div className="panel card analytics-view">
 <div className="analytics-head"><div><h3>{domainId?'Domain analytics':'Workspace analytics'}</h3><p className="note">Last 30 days · trusted server-side events only; no automatic visitor tracking</p></div><button className="secondary" disabled={loading} onClick={load}>Refresh</button></div>
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="metrics">
   <div className="metric"><small>PAGE VIEWS</small><strong>{stats.visits}</strong></div>
   <div className="metric"><small>CONVERSIONS</small><strong>{stats.conversions}</strong></div>
   <div className="metric"><small>ERRORS</small><strong>{stats.errors}</strong></div>
   <div className="metric"><small>CONVERSION RATE</small><strong>{stats.visits?(100*stats.conversions/stats.visits).toFixed(1)+'%':'0%'}</strong></div>
 </div>
 <h3>Daily page views</h3>
 <div className="analytics-bars" role="img" aria-label="Page views per day">
   {chart.map(d=><div className="analytics-bar-col" title={d.date+': '+d.visits+' page views'} key={d.date}>
     <div className="analytics-bar" style={{height:(d.visits?Math.max(3,100*d.visits/max):2)+'%'}}/>
     <small>{d.date.slice(5)}</small>
   </div>)}
 </div>
 <p className="note">{loading?'Loading analytics...':stats.list.length?'Data shown is recorded from authenticated server event submissions.':'No recorded events in the selected period.'}</p>
 </div>;
}
