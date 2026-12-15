// No login/email. Establish a cookie first; serialize same-browser initiation where Web Locks are supported.
let pending:Promise<void>|null=null;
async function initialize(){
 const response=await fetch("/api/still-cards/voter-session",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:"{}"});
 if(!response.ok){const data=await response.json().catch(()=>null);throw new Error(data?.error??"Voting session unavailable.");}
}
async function initializeWithLock():Promise<void>{
 if(typeof navigator!=="undefined"&&navigator.locks){
  await navigator.locks.request("sigduel-voter-session",initialize);
 }else{await initialize();}
}
export function ensureVotingSession():Promise<void>{
 if(pending)return pending;
 const task=initializeWithLock().finally(()=>{pending=null;});
 pending=task;
 return task;
}
