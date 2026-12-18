import { useEffect, useRef, useState, type FormEvent } from "react";
import { ensureVotingSession } from "../lib/voting-session";
import { captureStillFrame, suggestStillFrame } from "../lib/capture-still-frame";
import { Link } from "wouter";

type Card = { id:string; displayName:string; moveName:string; sport:string; division:string; likes:number };
type ReviewCard = Omit<Card,"likes"> & {status:"pending"|"approved"|"rejected"};
type Listing<T> = {cards:T[];hasMore:boolean};

async function request<T>(path:string, init?:RequestInit):Promise<T>{
  const response=await fetch("/api"+path,{credentials:"same-origin",...init});
  const result=await response.json().catch(()=>null);
  if(!response.ok)throw new Error(result?.error??"Still-card service unavailable.");
  if(!result)throw new Error("Still-card service unavailable.");
  return result as T;
}
function errorText(e:unknown){return e instanceof Error?e.message:"Request failed.";}
function json(body:unknown):RequestInit{return {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)};}
function imagePath(id:string,owner=false){return "/api/"+(owner?"studio/":"")+"still-cards/"+encodeURIComponent(id)+"/image";}
function encodeMetadata(data:unknown){const bytes=new TextEncoder().encode(JSON.stringify(data));return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}

export function FreeStillUpload(){
  const [file,setFile]=useState<File|null>(null);
  const [videoUrl,setVideoUrl]=useState<string|null>(null);
  const [previewUrl,setPreviewUrl]=useState<string|null>(null);
  useEffect(()=>{if(!file){setPreviewUrl(null);return;}const url=URL.createObjectURL(file);setPreviewUrl(url);return()=>URL.revokeObjectURL(url);},[file]);
  const [capturing,setCapturing]=useState(false);
  const videoRef=useRef<HTMLVideoElement>(null);
  useEffect(()=>()=>{if(videoUrl) URL.revokeObjectURL(videoUrl);},[videoUrl]);
  async function capture(automatic=false) {
    if(!videoRef.current||capturing||busy)return;
    setCapturing(true);setMessage("");
    try{
      if(automatic){const result=await suggestStillFrame(videoRef.current);setFile(result.file);setMessage("Suggested frame at "+result.seconds.toFixed(2)+" seconds. Review it and your rights consent before submitting.");}
      else{setFile(await captureStillFrame(videoRef.current));setMessage("Still frame selected. Review your rights consent before submitting.");}
    }
    catch(e){setMessage(errorText(e));}finally{setCapturing(false);}
  }
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [draft,setDraft]=useState({displayName:"",moveName:"",sport:"",division:"Open",consent:false});
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!file||!draft.consent||busy||capturing)return;
    if(!["image/jpeg","image/png"].includes(file.type)||file.size>5*1024*1024){setMessage("Choose a JPEG or PNG up to 5 MB.");return;}
    setBusy(true);setMessage("");
    try{
      const result=await request<{id:string;status:string}>("/still-cards",{method:"POST",headers:{"Content-Type":file.type,"X-Still-Card-Metadata":encodeMetadata(draft)},body:file});
      setMessage("Submitted for owner review. Card reference: "+result.id+". When approved, it will appear in the voting gallery.");
      setFile(null);
    }catch(e){setMessage(errorText(e));}finally{setBusy(false);}
  }
  return <section className="state-panel">
    <h1>Upload a free still card</h1>
    <p>Submit your own still image without payment or registration. Only approved cards appear in the public gallery.</p>
    <form onSubmit={submit}>
      <label>Display name <input required maxLength={50} value={draft.displayName} onChange={e=>setDraft({...draft,displayName:e.target.value})}/></label>
      <label>Signature move <input required maxLength={60} value={draft.moveName} onChange={e=>setDraft({...draft,moveName:e.target.value})}/></label>
      <label>Sport or category <input required maxLength={50} value={draft.sport} onChange={e=>setDraft({...draft,sport:e.target.value})}/></label>
      <label>Division <select value={draft.division} onChange={e=>setDraft({...draft,division:e.target.value})}>{["Open","Men's","Women's","Mixed"].map(d=><option key={d}>{d}</option>)}</select></label>
      <label>Still image (JPEG or PNG, max 5 MB) <input type="file" accept="image/jpeg,image/png" disabled={busy||capturing} onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
      <details>
        <summary>Or make a free still from your own video</summary>
        <p>Choose a frame or accept a local sharpness and contrast suggestion from your original footage. The video stays on your device; only the selected still is submitted if you choose to enter. This preview does not recognize athletes, judge moves, or invent camera angles.</p>
        <label>Local video <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={busy||capturing} onChange={e=>{const selected=e.target.files?.[0];setVideoUrl(selected?URL.createObjectURL(selected):null);setMessage("");}}/></label>
        {videoUrl&&<><video key={videoUrl} ref={videoRef} src={videoUrl} controls={!capturing} playsInline preload="metadata" style={{width:"100%",maxHeight:"360px"}} aria-label="Local video frame preview"/><button className="button-primary" type="button" disabled={capturing||busy} onClick={()=>void capture()}>{capturing?"Capturing…":"Select current frame"}</button> <button className="button-primary" type="button" disabled={capturing||busy} onClick={()=>void capture(true)}>{capturing?"Analyzing…":"Suggest a clear frame"}</button></>}
      </details>
      {file&&<div><p role="status">Selected still: {file.name}</p>{previewUrl&&<img src={previewUrl} alt="Selected still-card preview" style={{width:"100%",maxHeight:"360px",objectFit:"contain"}}/>}</div>}
      <label><input type="checkbox" required checked={draft.consent} onChange={e=>setDraft({...draft,consent:e.target.checked})}/> I own or have permission to submit and publicly display this image, including permission from any depicted person or guardian where required.</label>
      <button className="button-primary" disabled={!file||!draft.consent||busy||capturing} type="submit">{busy?"Uploading…":"Submit free card"}</button>
    </form>
    <p role="status" aria-live="polite">{message}</p>
    <Link href="/gallery">View voting gallery</Link>
  </section>;
}

function StillCardTile({card,allowLike=true}:{card:Card;allowLike?:boolean}){
  const [likes,setLikes]=useState(card.likes);
  const [busy,setBusy]=useState(false);
  const [liked,setLiked]=useState(false);
  const [message,setMessage]=useState("");
  useEffect(()=>{setLikes(card.likes);},[card.likes]);
  async function like(){
    if(busy||liked)return;
    setBusy(true);setMessage("");
    try{
      await ensureVotingSession();
      const result=await request<{likes:number;alreadyLiked:boolean}>("/still-cards/"+encodeURIComponent(card.id)+"/likes",json({}));
      setLikes(result.likes);setLiked(true);setMessage(result.alreadyLiked?"You already liked this card.":"Like recorded.");
    }catch(e){setMessage(errorText(e));}finally{setBusy(false);}
  }
  return <article className="state-panel">
    <img src={imagePath(card.id)} alt={card.displayName+" — "+card.moveName} loading="lazy" style={{width:"100%",height:"auto",maxHeight:"360px",objectFit:"contain"}}/>
    <h2>{card.moveName}</h2><p>{card.displayName} · {card.sport} · {card.division}</p>
    <p><strong>{likes.toLocaleString()}</strong> independent recorded likes</p>
    {allowLike&&<button className="button-primary" disabled={busy||liked} aria-pressed={liked} aria-label={(liked?"Liked ":"Like ")+card.moveName+" by "+card.displayName} onClick={()=>void like()}>{busy?"Recording…":liked?"Liked":"Like this card — free"}</button>}
    <p role="status" aria-live="polite">{message}</p>
    <Link href={"/still-cards/"+encodeURIComponent(card.id)} aria-label={"Open or share "+card.moveName+" by "+card.displayName}>Open / share card</Link>
  </article>;
}
export function StillCardGallery({qualified=false,leaderboard=false}:{qualified?:boolean;leaderboard?:boolean}){
  const [offset,setOffset]=useState(0),[version,setVersion]=useState(0);
  const [listing,setListing]=useState<Listing<Card>|null>(null),[error,setError]=useState("");
  useEffect(()=>{
    let live=true;const controller=new AbortController();
    setListing(null);setError("");
    request<Listing<Card>>((qualified?"/stage3/qualification":"/still-cards")+"?offset="+offset+(leaderboard?"&sort=likes":""),{signal:controller.signal})
      .then(v=>{if(live)setListing(v);}).catch(e=>{if(live)setError(errorText(e));});
    return()=>{live=false;controller.abort();};
  },[offset,qualified,leaderboard,version]);
  return <section className="archive">
    <div className="eyebrow">{qualified?"STAGE 3":"STAGE 2"}</div>
    <h1>{qualified?"Championship qualification review":leaderboard?"Still-card leaderboard":"Free still-card voting"}</h1>
    <p>{qualified?"Review candidates: approved still cards with at least 1,000 active server-recorded likes. Official qualification requires voting-integrity review; bracket placement is not automatic.":"Like any approved card for free. No account, email, or sign-in required. One independent like per anonymous browser identifier per card. Matchup voting is separate; the still-versus-still matchup workflow is not yet released."}</p>
    <p>{qualified?"Anonymous identifiers are not proof of unique people; official eligibility remains subject to voting integrity review.":"Only independent valid card likes count toward Stage 3. Repeat requests from the same browser identifier do not add likes; this review method does not prove distinct people. No purchase is required."}</p>
    <Link href={qualified?"/gallery":"/create-still"} className="button-primary">{qualified?"Return to free voting":"Upload a free still card"}</Link>
    {error?<div role="alert"><p>{error}</p><button onClick={()=>setVersion(v=>v+1)}>Retry</button></div>:!listing?<p role="status">Loading…</p>:listing.cards.length===0?<p>No {qualified?"threshold-reaching":"approved"} cards yet.</p>:<div className="card-grid">{listing.cards.map(card=><StillCardTile key={card.id} card={card} allowLike={!qualified}/>)}</div>}
    <div><button disabled={offset===0} onClick={()=>setOffset(v=>Math.max(0,v-50))}>Previous</button><button disabled={!listing?.hasMore} onClick={()=>setOffset(v=>v+50)}>Next</button><button onClick={()=>setVersion(v=>v+1)}>Refresh</button></div>
    {!qualified&&<><Link href="/qualification">Stage 3 qualification</Link> · <Link href="/community-gallery">Existing community video archive</Link> · <Link href="/showdown">Legacy video exhibition (review only)</Link></>}
  </section>;
}
export function IndividualStillCard({id}:{id:string}){
  const [card,setCard]=useState<Card|null>(null),[error,setError]=useState("");
  useEffect(()=>{let live=true;const controller=new AbortController();setCard(null);setError("");
    request<Card>("/still-cards/"+encodeURIComponent(id),{signal:controller.signal}).then(v=>{if(live)setCard(v);}).catch(e=>{if(live)setError(errorText(e));});
    return()=>{live=false;controller.abort();};},[id]);
  return <section className="archive"><h1>Still card</h1><Link href="/gallery">Back to gallery</Link>{error?<p role="alert">{error}</p>:card?<StillCardTile key={card.id} card={card}/>:<p role="status">Loading…</p>}</section>;
}

export function StillCardOwnerReview(){
  const [listing,setListing]=useState<Listing<ReviewCard>|null>(null),[offset,setOffset]=useState(0),[version,setVersion]=useState(0),[pending,setPending]=useState(""),[error,setError]=useState("");
  useEffect(()=>{let live=true;const controller=new AbortController();setListing(null);setError("");
    request<Listing<ReviewCard>>("/studio/still-cards?offset="+offset,{signal:controller.signal}).then(v=>{if(live)setListing(v);}).catch(e=>{if(live)setError(errorText(e));});
    return()=>{live=false;controller.abort();};},[offset,version]);
  async function review(id:string,status:"approved"|"rejected"){
    setPending(id);setError("");
    try{await request("/studio/still-cards/"+encodeURIComponent(id)+"/review",json({status}));setVersion(v=>v+1);}
    catch(e){setError(errorText(e));}finally{setPending("");}
  }
  return <section className="archive"><Link href="/owner">Back to owner studio</Link><h1>Still-card moderation</h1><Link href="/owner/championship-review">Championship bracket and card generator review</Link>
    <p>Confirm ownership, consent and submission suitability before public display. Rejection removes the card from public likes and qualification.</p>
    {error&&<p role="alert">{error}</p>}
    {listing?<div className="card-grid">{listing.cards.map(c=><article key={c.id} className="state-panel"><img loading="lazy" src={imagePath(c.id,true)} alt={c.moveName} style={{maxWidth:"100%",maxHeight:"240px"}}/><h2>{c.moveName}</h2><p>{c.displayName} · {c.sport} · {c.division} · {c.status}</p><button disabled={!!pending||c.status==="approved"} onClick={()=>void review(c.id,"approved")}>Approve</button><button disabled={!!pending||c.status==="rejected"} onClick={()=>void review(c.id,"rejected")}>Reject</button></article>)}</div>:!error&&<p>Loading…</p>}
    <button disabled={offset===0} onClick={()=>setOffset(v=>Math.max(0,v-50))}>Previous</button><button disabled={!listing?.hasMore} onClick={()=>setOffset(v=>v+50)}>Next</button><button onClick={()=>setVersion(v=>v+1)}>Refresh</button>
  </section>;
}
