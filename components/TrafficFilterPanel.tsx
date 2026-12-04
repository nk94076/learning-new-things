'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {Check,ChevronDown,ChevronUp,Copy,Filter,Globe,Plus,RefreshCw,Save,Search,ShieldCheck,Trash2} from 'lucide-react';

type RuleField='country'|'device'|'os'|'browser'|'language'|'event_kind';
type Rule={id:string;field:RuleField;operator:'is'|'is_not';values:string[]};
type Config={mode:'all'|'matching'|'errors'|'conversions';logic:'AND'|'OR';rules:Rule[]};
type SavedTemplate={id:string;label:string;config:Config;created_at:string};
type EventRow={id:string;kind:string;occurred_at:string;metadata:Record<string,unknown>};
const blank:Config={mode:'all',logic:'AND',rules:[]};
const kinds=['page_view','conversion','error','test'];
const fields:{id:RuleField;label:string}[]=[
 {id:'country',label:'Country'},{id:'device',label:'Device'},
 {id:'os',label:'Operating system'},{id:'browser',label:'Browser'},
 {id:'language',label:'Language'},{id:'event_kind',label:'Event type'}
];
const choices:Record<RuleField,string[]>={
 country:[],
 device:['Desktop','Mobile','Tablet'],
 os:['Windows','macOS','Linux','Android','iOS'],
 browser:['Chrome','Firefox','Safari','Edge','Other'],
 language:['en','hi','de','fr','es','pt','ar','bn','ja','zh'],
 event_kind:kinds
};
const countryCodes='AF AL DZ AS AD AO AI AQ AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR BN BG BF BI KH CM CA CV KY CF TD CL CN CO KM CG CR HR CU CY CZ DK DJ DM DO EC EG SV EE ET FJ FI FR GA GM GE DE GH GR GT GN GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KW KG LA LV LB LR LY LT LU MG MW MY MV ML MT MU MX MD MN ME MA MZ MM NA NP NL NZ NI NE NG NO OM PK PA PS PY PE PH PL PT QA RO RU RW SA SN RS SG SK SI SO ZA KR ES LK SD SR SE CH SY TW TJ TZ TH TL TG TN TT TN TR UG UA AE GB US UY UZ VE VN YE ZM ZW'.split(' ');
const countryNames=typeof Intl!=='undefined'?new Intl.DisplayNames(['en'],{type:'region'}):null;
const countries=Array.from(new Set(countryCodes)).map(code=>({code,name:countryNames?.of(code)??code})).sort((a,b)=>a.name.localeCompare(b.name));
const flag=(iso:string)=>/^[A-Z]{2}$/.test(iso)?String.fromCodePoint(...iso.split('').map(c=>127397+c.charCodeAt(0))):'🌐';
function fresh(field:RuleField='country'):Rule{return {id:crypto.randomUUID(),field,operator:'is',values:[]};}
const presetCards=[
 {id:'all',title:'All Events',sub:'Complete recorded history',symbol:'◉',config:{mode:'all',logic:'AND',rules:[]} as Config},
 {id:'geo',title:'Geography',sub:'Compare countries',symbol:'🌎',config:{mode:'matching',logic:'AND',rules:[{id:'preset',field:'country',operator:'is',values:['IN']}] } as Config},
 {id:'device',title:'Device Analytics',sub:'Mobile events',symbol:'▣',config:{mode:'matching',logic:'AND',rules:[{id:'preset',field:'device',operator:'is',values:['Mobile']}] } as Config},
 {id:'errors',title:'Error Monitoring',sub:'Recorded errors only',symbol:'⚠',config:{mode:'errors',logic:'AND',rules:[]} as Config},
 {id:'browser',title:'Browser Insights',sub:'Chrome events',symbol:'◎',config:{mode:'matching',logic:'AND',rules:[{id:'preset',field:'browser',operator:'is',values:['Chrome']}] } as Config},
 {id:'conversions',title:'Conversions',sub:'Recorded conversion events',symbol:'↗',config:{mode:'conversions',logic:'AND',rules:[]} as Config},
 {id:'language',title:'Language',sub:'English-language events',symbol:'文',config:{mode:'matching',logic:'AND',rules:[{id:'preset',field:'language',operator:'is',values:['en']}] } as Config},
 {id:'os',title:'OS Diagnostics',sub:'Operating system view',symbol:'⌘',config:{mode:'matching',logic:'AND',rules:[{id:'preset',field:'os',operator:'is',values:['Windows']}] } as Config}
];
function valid(input:unknown):input is Config{
 if(!input||typeof input!=='object')return false;
 const c=input as Config;
 return ['all','matching','errors','conversions'].includes(c.mode)&&['AND','OR'].includes(c.logic)&&Array.isArray(c.rules);
}
function matches(row:EventRow,config:Config){
 if(config.mode==='errors'&&row.kind!=='error')return false;
 if(config.mode==='conversions'&&row.kind!=='conversion')return false;
 if(config.mode==='all')return true;
 if(config.rules.length===0)return true;
 const outcomes=config.rules.map(rule=>{
  const received=rule.field==='event_kind'?row.kind:row.metadata?.[rule.field];
  const value=String(received??'').toLowerCase();
  const present=rule.values.some(v=>v.toLowerCase()===value);
  return rule.operator==='is'?present:!present;
 });
 return config.logic==='AND'?outcomes.every(Boolean):outcomes.some(Boolean);
}
export default function TrafficFilterPanel({domainId}:{domainId:string}){
 const [config,setConfig]=useState<Config>(blank);
 const [templates,setTemplates]=useState<SavedTemplate[]>([]);
 const [events,setEvents]=useState<EventRow[]>([]);
 const [openRule,setOpenRule]=useState<string|null>(null);
 const [countrySearch,setCountrySearch]=useState('');
 const [templateSearch,setTemplateSearch]=useState('');
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');
 const [loaded,setLoaded]=useState(false);
 const base='/api/domains/'+encodeURIComponent(domainId);
 const editable=true;
 const load=useCallback(async()=>{
  setBusy(true);setError('');setNotice('');
  const paths=['/filter-settings','/filter-templates','/events'];
  const responses=await Promise.allSettled(paths.map(async p=>{
   const response=await fetch(base+p,{cache:'no-store'});
   const payload=await response.json();
   if(!response.ok)throw new Error(payload.error||'Could not fetch '+p);
   return payload;
  }));
  if(responses[0].status==='fulfilled'&&valid(responses[0].value.config))setConfig(responses[0].value.config);
  if(responses[1].status==='fulfilled')setTemplates(responses[1].value.templates??[]);
  if(responses[2].status==='fulfilled')setEvents(responses[2].value.events??[]);
  const failures=responses.filter(r=>r.status==='rejected') as PromiseRejectedResult[];
  if(failures.length)setError(failures.map(f=>String(f.reason?.message??f.reason)).join('; '));
  setLoaded(true);setBusy(false);
 },[base]);
 useEffect(()=>{void load();},[load]);
 const matched=useMemo(()=>events.filter(e=>matches(e,config)),[events,config]);
 const filteredPresets=presetCards.filter(p=>(p.title+' '+p.sub).toLowerCase().includes(templateSearch.toLowerCase()));
 const customTemplates=templates.filter(p=>p.label.toLowerCase().includes(templateSearch.toLowerCase()));
 const changeRule=(id:string,changes:Partial<Rule>)=>setConfig(c=>({...c,rules:c.rules.map(r=>r.id===id?{...r,...changes}:r)}));
 const choosePreset=(p:Config)=>{
  setConfig({...p,rules:p.rules.map(r=>({...r,id:crypto.randomUUID(),values:[...r.values]}))});
  setNotice('Preset loaded. Save to store it for this domain.');
 };
 const save=async()=>{
  if(config.rules.some(r=>r.values.length===0)){setError('Every rule needs at least one selected value.');return;}
  setBusy(true);setError('');setNotice('');
  try{
   const r=await fetch(base+'/filter-settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(config)});
   const d=await r.json();
   if(!r.ok)throw new Error(d.error||'Save failed');
   setNotice('Filter settings saved for this domain (analytics-only, not traffic routing).');
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 };
 const saveTemplate=async()=>{
  const label=window.prompt('Enter a name for this analytics template');
  if(!label)return;
  if(config.rules.some(r=>r.values.length===0)){setError('Complete each rule before saving a template.');return;}
  setBusy(true);setError('');
  try{
   const r=await fetch(base+'/filter-templates',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({label:label.trim(),config})});
   const data=await r.json();
   if(!r.ok)throw new Error(data.error||'Template save failed');
   const list=await fetch(base+'/filter-templates',{cache:'no-store'}).then(x=>x.json());
   setTemplates(list.templates??[]);
   setNotice('Saved template: '+data.template.label);
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 };
 return <div className="rf-shell">
  <div className="rf-topline"><div><span className="rf-eyebrow"><Filter size={13}/> TRAFFIC FILTER</span><h2>Rules &amp; Monitoring</h2><p>Create, save and compare event filters for your domain. Rules analyze existing records; no live visitor routing occurs.</p></div>
   <div className="rf-topactions"><button type="button" className="rf-iconbtn" onClick={()=>void load()} title="Refresh" disabled={busy}><RefreshCw size={16}/></button><button type="button" className="rf-save" onClick={()=>void save()} disabled={busy||!loaded}><Save size={15}/> Save</button></div>
  </div>
  <div className="rf-advisory"><ShieldCheck size={16}/> <span>Analytics-only configuration. These rules do not redirect visitors, serve alternate pages, or change live firewall behavior.</span></div>
  {error&&<div className="rf-alert rf-error" role="alert">{error}</div>}
  {notice&&<div className="rf-alert rf-notice" role="status">{notice}</div>}
  <section className="rf-panel">
   <div className="rf-panel-head"><h3>Stream Mode &amp; Event Scope</h3></div>
   <div className="rf-panel-body">
    <span className="rf-caption">STREAM MODE</span>
    <div className="rf-mode-grid">
     {([{id:'all',title:'All Events',caption:'See all recorded events.',icon:'▷'},
      {id:'matching',title:'Rule Matching',caption:'Filter events using rules.',icon:'⊞'},
      {id:'errors',title:'Errors Only',caption:'Focus on error events.',icon:'⚡'},
      {id:'conversions',title:'Conversions',caption:'View conversion records.',icon:'◇'}] as const).map(m=><button type="button" key={m.id} className={'rf-mode '+(config.mode===m.id?'rf-selected':'')} onClick={()=>setConfig(c=>({...c,mode:m.id}))}><span className="rf-mode-symbol">{m.icon}</span><span><strong>{m.title}</strong><small>{m.caption}</small></span>{config.mode===m.id&&<Check size={15}/>}</button>)}
    </div>
    <div className="rf-scope-grid"><div className="rf-scope">
      <h4>EVENT SOURCE</h4><label>Collection<select value="server" disabled><option value="server">Trusted server-side analytics</option></select></label>
      <label>Domain<input readOnly value={domainId} /></label>
    </div><div className="rf-scope">
      <h4>REPORT VIEW</h4><label>Display<select value={config.mode} onChange={e=>setConfig(c=>({...c,mode:e.target.value as Config['mode']}))}><option value="all">All recorded events</option><option value="matching">Matching rules</option><option value="errors">Errors only</option><option value="conversions">Conversions only</option></select></label>
      <p className="rf-muted">Changing this view never changes the public website.</p>
    </div></div>
   </div>
  </section>
  <section className="rf-panel">
   <div className="rf-panel-head rf-flexhead"><h3>♧ &nbsp;Templates</h3><div className="rf-template-tools"><label className="rf-search"><Search size={14}/><input aria-label="Search templates" placeholder="Search templates..." value={templateSearch} onChange={e=>setTemplateSearch(e.target.value)}/></label><button type="button" className="rf-outline" onClick={()=>void saveTemplate()} disabled={busy}>Save current...</button></div></div>
   <div className="rf-panel-body"><div className="rf-template-grid">
    {filteredPresets.map(t=><button type="button" className="rf-template" key={t.id} onClick={()=>choosePreset(t.config)}><span className="rf-template-icon">{t.symbol}</span><strong>{t.title}</strong><small>{t.sub}</small></button>)}
    {customTemplates.map(t=><button type="button" className="rf-template rf-custom" key={t.id} onClick={()=>choosePreset(t.config)}><span className="rf-template-icon">▤</span><strong>{t.label}</strong><small>Saved domain template</small></button>)}
    {!filteredPresets.length&&!customTemplates.length&&<span className="rf-muted">No templates found.</span>}
   </div></div>
  </section>
  <section className="rf-panel">
   <div className="rf-panel-head rf-flexhead"><div className="rf-rule-title"><h3>⚲ &nbsp;Rules <small>({config.rules.length})</small></h3><div className="rf-toggle"><button type="button" className={config.logic==='AND'?'rf-on':''} onClick={()=>setConfig(c=>({...c,logic:'AND'}))}>AND</button><button type="button" className={config.logic==='OR'?'rf-on':''} onClick={()=>setConfig(c=>({...c,logic:'OR'}))}>OR</button></div></div><div className="rf-template-tools"><button type="button" className="rf-outline" onClick={()=>setConfig(c=>({...c,rules:[]}))}>Clear all</button><button type="button" className="rf-add" disabled={config.rules.length>=20} onClick={()=>setConfig(c=>({...c,rules:[...c.rules,fresh()]}))}><Plus size={15}/> Add rule</button></div></div>
   <div className="rf-panel-body rf-rulebody">
    {config.rules.map((rule,i)=><div className="rf-rule-row" key={rule.id}><span className="rf-row-num">#{i+1}</span>
      <select aria-label={'Rule '+(i+1)+' field'} value={rule.field} onChange={e=>changeRule(rule.id,{field:e.target.value as RuleField,values:[]})}>{fields.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select>
      <select aria-label={'Rule '+(i+1)+' comparator'} value={rule.operator} onChange={e=>changeRule(rule.id,{operator:e.target.value as Rule['operator']})}><option value="is">Is in</option><option value="is_not">Is not in</option></select>
      <div className="rf-rule-value">
       {rule.field==='country'?<><button type="button" className="rf-country-trigger" onClick={()=>{setOpenRule(o=>o===rule.id?null:rule.id);setCountrySearch('');}}><span>{rule.values.length?rule.values.map(v=>countries.find(c=>c.code===v)?.name??v).join(', '):'Select countries...'}</span>{openRule===rule.id?<ChevronUp size={16}/>:<ChevronDown size={16}/>}</button>
        {openRule===rule.id&&<div className="rf-country-pop"><label className="rf-country-search"><Search size={14}/><input value={countrySearch} placeholder="Search country name or code..." onChange={e=>setCountrySearch(e.target.value)}/></label><div className="rf-country-list">
         {countries.filter(c=>(c.name+' '+c.code).toLowerCase().includes(countrySearch.toLowerCase())).map(c=><button type="button" className={'rf-country '+(rule.values.includes(c.code)?'rf-country-picked':'')} key={c.code} onClick={()=>changeRule(rule.id,{values:rule.values.includes(c.code)?rule.values.filter(v=>v!==c.code):[...rule.values,c.code]})}><span>{flag(c.code)}</span><small>{c.code}</small><span>{c.name}</span>{rule.values.includes(c.code)&&<Check size={12}/>}</button>)}
        </div><div className="rf-country-footer"><span>{rule.values.length} selected</span><button type="button" onClick={()=>setOpenRule(null)}>Done</button></div></div>}
       </>:<select aria-label={'Rule '+(i+1)+' value'} value={rule.values[0]??''} onChange={e=>changeRule(rule.id,{values:e.target.value?[e.target.value]:[]})}><option value="">Select a value...</option>{choices[rule.field].map(v=><option value={v} key={v}>{v}</option>)}</select>}
      </div>
      <button type="button" className="rf-delete" title="Remove rule" aria-label={'Remove rule '+(i+1)} onClick={()=>setConfig(c=>({...c,rules:c.rules.filter(r=>r.id!==rule.id)}))}><Trash2 size={15}/></button>
     </div>)}
    {!config.rules.length&&<div className="rf-empty">No rules yet. Choose a template or click <strong>Add rule</strong> to create an analytics filter.</div>}
   </div>
   <div className="rf-panel-foot"><span>{config.rules.length} rule{config.rules.length===1?'':'s'} configured · {config.logic}</span><button type="button" className="rf-outline rf-template-save" onClick={()=>void saveTemplate()} disabled={busy}>▣ &nbsp;Save as Template</button></div>
  </section>
  <section className="rf-panel">
   <div className="rf-panel-head rf-flexhead"><h3>◎ &nbsp;Recorded Event Preview</h3><span className="rf-muted">{events.length} recent events loaded</span></div>
   <div className="rf-panel-body"><div className="rf-preview-grid"><div><strong>{matched.length}</strong><small>matching events in loaded sample</small></div><div><strong>{events.length}</strong><small>total loaded events</small></div><div><strong>{config.mode==='matching'?config.rules.length:0}</strong><small>active matching rules</small></div></div>
    <p className="rf-muted">Preview only evaluates your most recent loaded analytics events. Matching does not trigger redirects or website security actions. Events need trusted server-side instrumentation.</p>
   </div>
  </section>
  <div className="rf-bottom"><button type="button" onClick={()=>void save()} className="rf-save" disabled={busy||!loaded}><Save size={15}/> Save Configuration</button></div>
 </div>;
}
