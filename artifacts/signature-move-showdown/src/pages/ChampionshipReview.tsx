import { useEffect, useState } from "react";
import {Link} from "wouter";
type Card={id:string;displayName:string;moveName:string;sport:string;division:string;likes:number};
type Match={id:string;round:number;position:number;leftId:string|null;rightId:string|null;winnerId:string|null;final:boolean};
type EventCard={id:string;kind:"introduction"|"matchup"|"advancement"|"final-showdown"|"winner"|"permanent-champion";entrantIds:string[];reviewOnly:true};
type Preview={reviewOnly:true;size:number;roundCount:number;matchCount:number;sport:string;division:string;entrants:Card[];matches:Match[];cards:EventCard[];championId:string|null};
async function request<T>(path:string,init?:RequestInit):Promise<T>{
 const r=await fetch("/api"+path,{credentials:"same-origin",...init});const data=await r.json().catch(()=>null);if(!r.ok||!data)throw new Error(data?.error??"Championship review unavailable.");return data as T;
}
const label:Record<EventCard["kind"],string>={"introduction":"Contestant introduction","matchup":"Championship matchup","advancement":"Advancement","final-showdown":"Final Showdown","winner":"Simulated winner","permanent-champion":"Permanent champion card — draft"};
export default function ChampionshipReview(){
 const [authorized,setAuthorized]=useState(false),[checking,setChecking]=useState(true);
 const [offset,setOffset]=useState(0),[listing,setListing]=useState<{cards:Card[];hasMore:boolean}|null>(null);
 const [selected,setSelected]=useState<Card[]>([]),[preview,setPreview]=useState<Preview|null>(null),[outcomes,setOutcomes]=useState<Record<string,string>>({});
 const [savedReview,setSavedReview]=useState<string|null>(null);
 const [ledgerMode,setLedgerMode]=useState(true);
 const [error,setError]=useState(""),[busy,setBusy]=useState(false),[eventFilter,setEventFilter]=useState<EventCard["kind"]>("introduction");
 useEffect(()=>{const controller=new AbortController();request<{reviewOnly:true}>("/studio/championship-preview",{signal:controller.signal}).then(()=>setAuthorized(true)).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setChecking(false);});return()=>controller.abort();},[]);
 useEffect(()=>{if(!authorized)return;const controller=new AbortController();setListing(null);request<{cards:Card[];hasMore:boolean}>("/stage3/qualification?offset="+offset,{signal:controller.signal}).then(setListing).catch(e=>{if(!controller.signal.aborted)setError(e.message);});return()=>controller.abort();},[offset,authorized]);
 const category=selected[0];
 function change(next:Card[]){setSavedReview(null);setSelected(next);setPreview(null);setOutcomes({});setError("");}
 async function generate(next:Record<string,string>){
  if(busy)return;setBusy(true);setError("");
  try{const result=await request<Preview>("/studio/championship-preview",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderedCardIds:selected.map(c=>c.id),simulatedOutcomes:next})});setPreview(result);setOutcomes(next);}
  catch(e){setPreview(null);setOutcomes({});setError(e instanceof Error?e.message:"Could not generate review bracket.");}finally{setBusy(false);}
 }
 const byId=new Map((preview?.entrants??selected).map(c=>[c.id,c]));
 const name=(id:string|null)=>id?byId.get(id)?.displayName??"Unavailable":"Awaiting prior result";
 if(!authorized)return <section className="state-panel"><h1>Championship review</h1><p role="status">{checking?"Checking owner access…":error||"Owner access required."}</p><Link href="/owner">Owner studio</Link></section>;
 return <section className="archive">
  <div className="eyebrow">OWNER REVIEW · STAGE 3</div><h1>Championship card generator</h1>
  <p>Private simulation only. Select approved cards with at least 1,000 recorded likes in the same sport and division. Selection order defines adjacent first-round positions, not official seeding. No votes, results, placements or awards are published.</p>
  <Link href="/owner/still-cards">Return to owner still-card review</Link>
  <h2>Selected field ({selected.length}/64)</h2>
  {category&&<p>{category.sport} · {category.division}</p>}
  <ol>{selected.map((c,i)=><li key={c.id}>{c.displayName} — {c.moveName} ({c.likes.toLocaleString()}) <button type="button" disabled={busy||i===0} onClick={()=>{const n=[...selected];[n[i-1],n[i]]=[n[i],n[i-1]];change(n);}}>Move up</button> <button type="button" disabled={busy} onClick={()=>change(selected.filter(x=>x.id!==c.id))}>Remove</button></li>)}</ol>
  <button disabled={busy||!selected.length} onClick={()=>change([])}>Clear selection</button>
  <h2>Threshold-qualified cards</h2>
  {!listing?<p>Loading qualifying cards…</p>:listing.cards.length===0?<p>No qualifying cards on this page.</p>:<ul>{listing.cards.map(c=><li key={c.id}>{c.displayName} · {c.moveName} · {c.sport} · {c.division} · {c.likes.toLocaleString()} likes <button type="button" disabled={busy||selected.length>=64||selected.some(x=>x.id===c.id)||Boolean(category&&(category.sport!==c.sport||category.division!==c.division))} onClick={()=>change([...selected,c])}>Add</button></li>)}</ul>}
  <button disabled={busy||offset===0} onClick={()=>setOffset(x=>Math.max(0,x-50))}>Previous</button> <button disabled={busy||!listing?.hasMore} onClick={()=>setOffset(x=>x+50)}>Next</button>
  <p>Review sizes: 2, 4, 8, 16, 32 or 64. Other sizes need an approved bye policy.</p>
  <button className="button-primary" disabled={busy||![2,4,8,16,32,64].includes(selected.length)} onClick={()=>void generate({})}>{busy?"Checking…":"Generate review bracket"}</button>
  {error&&<p role="alert">{error}</p>}
  {preview&&<><h2>{preview.size} cards · {preview.roundCount} rounds · {preview.matchCount} matches</h2>
  <p>All results below are simulated. Start a separate saved judging review from the selected card order; simulated winners will not be imported.</p>
  <label><input type="checkbox" checked={ledgerMode} onChange={e=>{setLedgerMode(e.target.checked);setSavedReview(null);}}/> Use closed server-counted matchup voting (isolated review)</label> <button disabled={busy||Boolean(savedReview)} onClick={()=>{setBusy(true);setError("");void request<{id:string}>("/studio/championship-results-review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderedCardIds:selected.map(c=>c.id),voteSource:ledgerMode?"ledger":"trial"})}).then(r=>setSavedReview(r.id)).catch(e=>setError(e.message)).finally(()=>setBusy(false));}}>Save field for judging review</button> {savedReview&&<span>Saved review {savedReview.slice(0,8)}. </span>} <Link href="/owner/championship-results-review">Open judging and result records</Link>
  {Array.from({length:preview.roundCount},(_,i)=><section key={i} className="state-panel"><h3>{i===preview.roundCount-1?"Final Showdown":"Round "+(i+1)}</h3><ul>{preview.matches.filter(m=>m.round===i+1).map(m=><li key={m.id}><strong>Match {m.position}</strong> — {name(m.leftId)} vs {name(m.rightId)} {m.winnerId?<span> · Simulated winner: {name(m.winnerId)}</span>:m.leftId&&m.rightId?<><button disabled={busy} onClick={()=>void generate({...outcomes,[m.id]:m.leftId!})}>Simulate {name(m.leftId)} win</button> <button disabled={busy} onClick={()=>void generate({...outcomes,[m.id]:m.rightId!})}>Simulate {name(m.rightId)} win</button></>:null}</li>)}</ul></section>)}
  {preview.championId&&<p role="status"><strong>Simulated champion: {name(preview.championId)}</strong> — Not an official result.</p>}
  <h2>Championship card previews</h2><label>Card event <select value={eventFilter} onChange={e=>setEventFilter(e.target.value as EventCard["kind"])}>{Object.entries(label).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
  <div className="card-grid">{preview.cards.filter(c=>c.kind===eventFilter).map(c=><article className="state-panel" key={c.id}><h3>{label[c.kind]}</h3><p>REVIEW ONLY</p>{c.entrantIds.map(id=><div key={id}><img src={"/api/still-cards/"+encodeURIComponent(id)+"/image"} alt={name(id)} loading="lazy" style={{width:"100%",maxHeight:"260px",objectFit:"contain"}}/><p>{name(id)} · {byId.get(id)?.moveName}</p></div>)}</article>)}</div>
  {!preview.cards.some(c=>c.kind===eventFilter)&&<p>No card previews for this event yet.</p>}
  </>}
 </section>;
}
