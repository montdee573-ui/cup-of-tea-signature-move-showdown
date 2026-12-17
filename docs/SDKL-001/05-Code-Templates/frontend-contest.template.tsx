// Reference pattern only, based on candidate CoreTrialReview.tsx.
// Use Wouter and TanStack Query. For mutations, create an idempotency key once per logical action,
// reuse it across transport retries and invalidate the relevant query only after a verified server receipt.
// Do not route accountless public ballots through Clerk or create fake success.
import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Link} from "wouter";
import {CoreReviewResponseSchema} from "@workspace/api-zod";
export default function CoreTrialReview(){
 const [mode,setMode]=useState<"recreation"|"original">("recreation");
 const [occluded,setOccluded]=useState<"none"|"A"|"B">("none");
 const q=useQuery({queryKey:["owner-core-review",mode,occluded],retry:false,staleTime:0,gcTime:0,refetchOnMount:"always",refetchOnWindowFocus:true,
  queryFn:async({signal})=>{
   const params=new URLSearchParams({mode,occluded,catalogVersion:"synthetic-v1"});
   const res=await fetch("/api/studio/core-review?"+params,{signal,credentials:"same-origin",cache:"no-store"});
   if(!res.ok)throw new Error(res.status===401?"Owner access required.":res.status===503?"C.O.R.E. trial is not activated.":"Synthetic review unavailable.");
   return CoreReviewResponseSchema.parse(await res.json());
  }});
 return <section className="archive" aria-label="Private C.O.R.E. trial">
  <Link href="/owner">Return to owner studio</Link>
  <div className="eyebrow">PRIVATE OWNER REVIEW · SYNTHETIC FIXTURES</div>
  <h1>S.M.I.E. / C.O.R.E. trial</h1>
  <p>Development evidence only. No real athletes, official scores, votes, winners or bracket changes.</p>
  {q.isPending||q.isFetching?<p role="status">Checking owner access and trial evidence…</p>:q.isError||!q.data?<p role="alert">{q.error instanceof Error?q.error.message:"Synthetic review unavailable."}</p>:<>
   <fieldset><legend>Review options</legend>
    <label>Move pathway <select value={mode} onChange={e=>setMode(e.target.value==="original"?"original":"recreation")}><option value="recreation">Reference comparison</option><option value="original">Original declaration</option></select></label>
    <label>Simulated occlusion <select value={occluded} onChange={e=>setOccluded(e.target.value==="A"?"A":e.target.value==="B"?"B":"none")}><option value="none">None</option><option value="A">Fixture A</option><option value="B">Fixture B</option></select></label>
   </fieldset>
   {q.data.reference?<section><h2>Approved synthetic reference</h2><p>{q.data.reference.moveLabel} · {q.data.reference.version}</p><p>{q.data.reference.permissionStatus}; no athlete attribution.</p><details><summary>Reference provenance</summary><p>{q.data.reference.source}</p><p style={{overflowWrap:"anywhere"}}>{q.data.reference.provenanceHash}</p></details></section>:<p>Original declaration: no reference comparison.</p>}
   <div className="grid gap-4 md:grid-cols-2">{q.data.evidence.map(e=><article key={e.participant} className="rounded-lg border p-4"><h2>Fixture {e.participant}</h2>
    {e.status==="unavailable"?<p role="status">{e.reason}</p>:<><dl><dt>Peak angle</dt><dd>{e.peakDegrees}°</dd><dt>Peak time</dt><dd>{e.peakTimeSeconds}s</dd><dt>Assigned fixture confidence</dt><dd>{Math.round(e.confidence*100)}%</dd>{e.status==="synthetic-observation"&&<><dt>Mean reference deviation</dt><dd>{e.meanDeviationDegrees}°</dd><dt>Peak delay</dt><dd>{e.peakDelaySeconds}s</dd></>}</dl><p>Human review required. This is not measured model confidence.</p></>}
   </article>)}</div>
   <p>Human judges retain authority; no result can be published from this interface.</p>
  </>}
 </section>;
}
