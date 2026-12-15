import {useEffect,useState} from "react";
import {Link} from "wouter";
const categories=[["execution","Execution",20],["originality","Originality",15],["difficulty","Difficulty",10],["precision","Precision/control",10],["style","Style/presentation",10],["challenge","Pro challenge or declared move",15],["publicVoting","Trial public voting",20]] as const;
type Key=typeof categories[number][0];
type Sheet=Record<Key,number>;
type Score={status:"draft"|"cleared";winnerId:string|null;leftVotes:number;rightVotes:number;evaluation:{leftTotal:number;rightTotal:number;leftClassification:string;rightClassification:string;reason:string;left:Sheet;right:Sheet}};
type Match={id:string;round:number;position:number;leftId:string|null;rightId:string|null;winnerId:string|null;final:boolean};
type Entrant={id:string;displayName:string;moveName:string};
type RecordState={id:string;revision:number;reviewOnly:true;scoringRules:{technical:string;publicVoting:string};scoreRecords:Record<string,Score>;bracket:{entrants:Entrant[];matches:Match[];championId:string|null;size:number};cards:{id:string;kind:string;entrantIds:string[];matchId?:string;score:Score|null}[]};
const empty=()=>Object.fromEntries(categories.map(([key])=>[key,0])) as Sheet;
async function api<T>(p:string,init?:RequestInit):Promise<T>{const r=await fetch("/api/studio/championship-results-review"+p,{credentials:"same-origin",...init});const data=await r.json().catch(()=>null);if(!r.ok||!data)throw new Error(data?.error??"Results review unavailable.");return data;}
const post=(body:unknown):RequestInit=>({method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
export default function ChampionshipResultsReview(){
 const [records,setRecords]=useState<{id:string;revision:number;size:number}[]>([]);
 const [allowed,setAllowed]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const [ids,setIds]=useState(""),[state,setState]=useState<RecordState|null>(null),[matchId,setMatchId]=useState("");
 const [left,setLeft]=useState<Sheet>(empty),[right,setRight]=useState<Sheet>(empty);
 const [reason,setReason]=useState(""),[leftVotes,setLeftVotes]=useState(0),[rightVotes,setRightVotes]=useState(0);
 async function list(){const data=await api<{records:typeof records}>("");setRecords(data.records);setAllowed(true);}
 useEffect(()=>{void list().catch(e=>setError(e.message));},[]);
 function install(s:RecordState){setState(s);setMatchId("");setLeft(empty());setRight(empty());setReason("");setLeftVotes(0);setRightVotes(0);}
 async function run(task:()=>Promise<void>){if(busy)return;setBusy(true);setError("");try{await task();}catch(e){setError(e instanceof Error?e.message:"Review operation failed.");}finally{setBusy(false);}}
 const names=new Map(state?.bracket.entrants.map(c=>[c.id,c])??[]);
 const name=(id:string|null)=>id?names.get(id)?.displayName??id:"Awaiting result";
 const match=state?.bracket.matches.find(m=>m.id===matchId);
 function choose(id:string){setMatchId(id);const old=state?.scoreRecords[id];setLeft(old?.evaluation.left??empty());setRight(old?.evaluation.right??empty());setReason("");setLeftVotes(old?.leftVotes??0);setRightVotes(old?.rightVotes??0);}
 async function save(action:"draft"|"clear"){
  if(!state||!match)return;
  await run(async()=>{const next=await api<RecordState>("/"+state.id+"/score",post({revision:state.revision,matchId:match.id,left,right,leftVotes,rightVotes,action,reason}));install(next);await list();});
 }
 if(!allowed)return <section className="state-panel"><h1>Championship results review</h1><p role="status">{error||"Checking owner access…"}</p><Link href="/owner">Owner studio</Link></section>;
 return <section className="archive"><h1>Championship judging and cleared results — private review</h1><p>Trial judging only. A cleared review score advances the saved test bracket and generates review cards; it is not an official competition result. Actual public voting and final contest release are separate.</p><Link href="/owner/championship-review">Return to bracket selection</Link>
 <h2>Saved review brackets</h2><ul>{records.map(r=><li key={r.id}>{r.size} cards · revision {r.revision} <button disabled={busy} onClick={()=>void run(async()=>install(await api<RecordState>("/"+r.id)))}>Open {r.id.slice(0,8)}</button></li>)}</ul>
 <details><summary>Create from ordered qualifying card IDs</summary><label>Ordered card UUIDs, separated by whitespace<textarea value={ids} onChange={e=>setIds(e.target.value)} rows={4}/></label><button disabled={busy||!ids.trim()} onClick={()=>void run(async()=>{install(await api<RecordState>("",post({orderedCardIds:ids.trim().split(/\s+/)})));await list();})}>Create saved review bracket</button></details>
 {error&&<p role="alert">{error}</p>}
 {state&&<><h2>{state.bracket.size} cards · revision {state.revision}</h2><p>Technical tie-break: {state.scoringRules.technical}; public scoring: {state.scoringRules.publicVoting}. Rules recorded with this review.</p>
 <button disabled={busy} onClick={()=>void run(async()=>install(await api<RecordState>("/"+state.id)))}>Reload latest revision</button>
 <ol>{state.bracket.matches.map(m=><li key={m.id}>Round {m.round}, match {m.position}: {name(m.leftId)} vs {name(m.rightId)} {state.scoreRecords[m.id]?.status==="cleared"?<strong> · Cleared review winner: {name(m.winnerId)}</strong>:m.leftId&&m.rightId?<button disabled={busy} onClick={()=>choose(m.id)}>{state.scoreRecords[m.id]?"Review saved draft":"Judge match"}</button>:null}</li>)}</ol>
 {match&&<section className="state-panel"><h3>{name(match.leftId)} vs {name(match.rightId)}</h3><p>100 points per contestant. Pro challenge or declared original move uses the same 15-point category.</p><table><thead><tr><th>Category</th><th>Maximum</th><th>{name(match.leftId)}</th><th>{name(match.rightId)}</th></tr></thead><tbody>{categories.filter(([k])=>state.scoringRules.publicVoting!=="proportional"||k!=="publicVoting").map(([k,title,max])=><tr key={k}><th>{title}</th><td>{max}</td><td><input aria-label={title+" left"} type="number" min={0} max={max} step=".01" value={left[k]} onChange={e=>setLeft({...left,[k]:Number(e.target.value)})}/></td><td><input aria-label={title+" right"} type="number" min={0} max={max} step=".01" value={right[k]} onChange={e=>setRight({...right,[k]:Number(e.target.value)})}/></td></tr>)}</tbody></table>
 {state.scoringRules.publicVoting==="proportional"&&<><label>Trial matchup votes — left <input type="number" min="0" step="1" value={leftVotes} onChange={e=>setLeftVotes(Number(e.target.value))}/></label><label>Trial matchup votes — right <input type="number" min="0" step="1" value={rightVotes} onChange={e=>setRightVotes(Number(e.target.value))}/></label></>}
 <label>Audit reason<textarea value={reason} onChange={e=>setReason(e.target.value)} maxLength={500}/></label><button disabled={busy||!reason.trim()} onClick={()=>void save("draft")}>Save scored draft</button> <button className="button-primary" disabled={busy||!reason.trim()} onClick={()=>void save("clear")}>Clear trial result and advance</button><p>Cleared trial results cannot be overwritten. An unresolved tie will not advance.</p></section>}
 {state.bracket.championId&&<p><strong>Cleared review champion: {name(state.bracket.championId)}</strong> (not official).</p>}
 <h2>Scored championship cards</h2><div className="card-grid">{state.cards.filter(c=>c.score?.status==="cleared"&&["advancement","winner","permanent-champion"].includes(c.kind)).map(c=><article key={c.id} className="state-panel"><h3>{c.kind.replaceAll("-"," ")} · REVIEW ONLY</h3>{c.entrantIds.map(id=><div key={id}><img alt={name(id)} src={"/api/still-cards/"+encodeURIComponent(id)+"/image"} style={{width:"100%",maxHeight:"240px",objectFit:"contain"}}/><p>{name(id)}</p></div>)}<p>{c.score?.evaluation.leftTotal} – {c.score?.evaluation.rightTotal} points</p><p>{c.score?.evaluation.leftClassification} · {c.score?.evaluation.rightClassification}</p></article>)}</div>
 </>}
 </section>;
}
