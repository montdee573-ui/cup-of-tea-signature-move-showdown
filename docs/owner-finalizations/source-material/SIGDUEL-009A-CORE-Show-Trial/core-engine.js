(function(root){
"use strict";
const caps=[20,15,10,10,10,15],categories=["Execution","Originality","Difficulty","Precision / control","Style / presentation","Challenge / declared move"];
const reference=Object.freeze({id:"DEMO-REF-001",version:"synthetic-v1",sport:"Movement demonstration",move:"Controlled arm raise",approvedForTrial:true,rights:"synthetic"});
const fixtures={ref:{angles:[0,25,60,90,90,60,25,0,0],confidence:.98},a:{angles:[0,22,57,87,90,58,24,0,0],confidence:.96},b:{angles:[0,13,40,65,82,88,50,18,0],confidence:.91}};
function resolveRef(id,sport){return id===reference.id&&sport===reference.sport&&reference.approvedForTrial?reference:null;}
function analyze(seq,ref,low=false,original=false){
const valid=seq&&Array.isArray(seq.angles)&&seq.angles.length===9&&seq.angles.every(x=>Number.isFinite(x)&&x>=0&&x<=180)&&Number.isFinite(seq.confidence);
if(!valid||low||seq.confidence<.8)return {status:"unavailable",reason:"Insufficient fixture confidence or missing data; human replay required."};
const peak=Math.max(...seq.angles),time=seq.angles.indexOf(peak)*.5;
if(original)return {status:"original declaration",peak,time,confidence:seq.confidence,reason:"No reference comparison; judge evaluates declared move."};
if(!ref||!Array.isArray(ref.angles)||ref.angles.length!==9)return {status:"unavailable",reason:"Approved reference missing."};
const deviation=seq.angles.reduce((sum,x,i)=>sum+Math.abs(x-ref.angles[i]),0)/9;
return {status:"observed synthetic fixture",peak,time,deviation:Math.round(deviation*100)/100,peakDelay:Math.round((time-ref.angles.indexOf(Math.max(...ref.angles))*.5)*100)/100,confidence:seq.confidence};
}
function validScores(s){return Array.isArray(s)&&s.length===6&&s.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=caps[i])}
const sum=x=>x.reduce((a,b)=>a+b,0);
function evaluate(a,b,votes,{confirmed=false,hold=false}={}){
 if(!validScores(a)||!validScores(b))return {status:"hold",reason:"Enter six valid human scores per contestant."};
 if(!Array.isArray(votes)||votes.length!==2||votes.some(v=>!Number.isSafeInteger(v)||v<0)||!Number.isSafeInteger(sum(votes))||sum(votes)===0)return {status:"hold",reason:"No valid closed matchup votes."};
 if(hold||!confirmed)return {status:"hold",reason:hold?"Dispute hold active.":"Human review confirmation required."};
 const p=Math.round(2000*votes[0]/sum(votes)),points=[p,2000-p],totals=[sum(a)*100+points[0],sum(b)*100+points[1]];
 const technical=s=>s[2]+s[3]+s[5];const decisions=[[totals[0],totals[1],"total points"],[a[0],b[0],"execution"],[technical(a),technical(b),"technical performance"],[points[0],points[1],"public vote"]];
 const decision=decisions.find(d=>d[0]!==d[1]);
 return {status:decision?"trial result":"additional showdown",winner:decision?(decision[0]>decision[1]?"A":"B"):null,reason:decision?decision[2]:"All tie-breaks equal",totals:totals.map(t=>t/100),votePoints:points.map(p=>p/100),humanPoints:[sum(a),sum(b)],technicalPoints:[technical(a),technical(b)]};
}
function trialRecord({assessment,scores,votes,disputes,result,original,low,confirmed}){
 return {schema:"sigduel-009a-trial-v1",trialOnly:true,officialResultId:null,source:"synthetic fixtures",reference:original?null:reference,assessment,scores,votes:{fixture:true,counts:votes},disputes,confirmedHumanDemo:confirmed,result,original,low,limitations:["Not a pose-estimation engine","Fixture confidence is assigned, not measured","No official judges or votes","No rights-cleared athlete footage"]};
}
const api={caps,categories,reference,fixtures,resolveRef,analyze,validScores,evaluate,trialRecord};
if(typeof module!=="undefined")module.exports=api;else root.CORE=api;
})(typeof globalThis!=="undefined"?globalThis:this);
