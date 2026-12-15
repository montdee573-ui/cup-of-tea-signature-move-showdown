import {useEffect,useState} from "react";
import {useParams} from "wouter";
import {ensureVotingSession} from "../lib/voting-session";
type Card={id:string;displayName:string;moveName:string;sport:string;division:string};
type State={reviewOnly:true;status:"open"|"closed";cards:Card[]};
export default function ChampionshipVoteReview(){
 const {id="",matchId=""}=useParams<{id:string;matchId:string}>();
 const path="/api/stage3/matchup-review/"+encodeURIComponent(id)+"/"+encodeURIComponent(matchId);
 const [state,setState]=useState<State|null>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[chosen,setChosen]=useState<string|null>(null);
 useEffect(()=>{const controller=new AbortController();setChosen(null);setState(null);setMessage("");fetch(path,{credentials:"same-origin",signal:controller.signal}).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error);setState(data);}).catch(e=>{if(!controller.signal.aborted)setMessage(e.message);});return()=>controller.abort();},[path]);
 async function cast(choiceId:string){
  if(busy||chosen)return;setBusy(true);setMessage("");
  try{await ensureVotingSession();const r=await fetch(path+"/votes",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({choiceId})});const data=await r.json();if(!r.ok)throw new Error(data.error);setChosen(data.choiceId);setMessage(data.voided?"The existing ballot was invalidated.":data.alreadyVoted?"You have already voted in this matchup.":"Review ballot recorded.");}catch(e){setMessage(e instanceof Error?e.message:"Review vote failed.");}finally{setBusy(false);}
 }
 return <section className="archive"><h1>Championship matchup — review only</h1><p>Private development test. Test votes do not establish official standings or count toward 1,000 still-card likes. No purchase or account required.</p>{state&&<div className="card-grid">{state.cards.map(c=><article className="state-panel" key={c.id}><img alt={c.displayName+" — "+c.moveName} src={"/api/still-cards/"+encodeURIComponent(c.id)+"/image"} style={{maxWidth:"100%",maxHeight:"360px",objectFit:"contain"}}/><h2>{c.displayName}</h2><p>{c.moveName}</p><button className="button-primary" disabled={busy||!!chosen||state.status!=="open"} onClick={()=>void cast(c.id)}>{chosen===c.id?"Selected":state.status==="closed"?"Voting closed":"Cast one review vote"}</button></article>)}</div>}<p role="status">{message}</p></section>;
}
