import {createHash} from "node:crypto";

// #009/#009A review-only: synthetic reference adapter and evidence.
// No network, storage, real participant input, scoring, eligibility, or official results.
export const TRIAL_REFERENCE_ID="DEMO-REF-001";
export const TRIAL_CATALOG_VERSION="synthetic-v1";
const sport="Movement demonstration",moveId="controlled-arm-raise";
const refAngles=Object.freeze([0,25,60,90,90,60,25,0,0]);
const sequences=Object.freeze({
 A:Object.freeze({angles:Object.freeze([0,22,57,87,90,58,24,0,0]),confidence:0.96}),
 B:Object.freeze({angles:Object.freeze([0,13,40,65,82,88,50,18,0]),confidence:0.91}),
});
const provenanceHash=createHash("sha256").update(JSON.stringify({id:TRIAL_REFERENCE_ID,version:TRIAL_CATALOG_VERSION,sport,moveId,angles:refAngles})).digest("hex");
export type TrialReferenceRequest={referenceId:string;sport:string;moveId:string;catalogVersion:string};
export type TrialOptions={enabled?:boolean};
export function resolveSyntheticTrialReference(request:TrialReferenceRequest,options:TrialOptions={}) {
 if(options.enabled!==true || request.referenceId!==TRIAL_REFERENCE_ID || request.sport!==sport ||
    request.moveId!==moveId || request.catalogVersion!==TRIAL_CATALOG_VERSION)return null;
 return Object.freeze({referenceId:TRIAL_REFERENCE_ID,version:TRIAL_CATALOG_VERSION,category:sport,moveId,moveLabel:"Controlled arm raise",
   source:"synthetic fixture from SIGDUEL-009A",permissionStatus:"synthetic-trial-only",reviewStatus:"approved-for-demo",
   clipId:"DEMO-CLIP-001",phaseMarkers:Object.freeze([0,1.5,2,4]),explanation:"Illustrative arm raise; no athlete attribution.",
   angles:refAngles,provenanceHash,trialOnly:true as const});
}
type AnalysisRequest={reference:TrialReferenceRequest;participant:"A"|"B";original?:boolean;simulateOcclusion?:boolean};
export function analyzeSyntheticTrial(request:AnalysisRequest,options:TrialOptions={}) {
 const unavailable=(reason:string)=>({trialOnly:true as const,officialResultId:null,status:"unavailable" as const,reason});
 if(options.enabled!==true)return unavailable("Trial disabled.");
 if(request.participant!=="A"&&request.participant!=="B")return unavailable("Unknown synthetic participant.");
 const seq=sequences[request.participant];
 if(request.simulateOcclusion||seq.confidence<0.8)return unavailable("Insufficient fixture confidence; human review needed.");
 const peak=Math.max(...seq.angles),peakTimeSeconds=seq.angles.indexOf(peak)*0.5;
 const base={trialOnly:true as const,officialResultId:null,participant:request.participant,peakDegrees:peak,peakTimeSeconds,
   confidence:seq.confidence,confidenceSource:"assigned fixture metadata",humanReviewRequired:true as const};
 if(request.original===true)return {...base,status:"original-declaration" as const,reference:null};
 const reference=resolveSyntheticTrialReference(request.reference,options);
 if(!reference)return unavailable("Unapproved, unknown or mismatched synthetic reference.");
 const deviation=seq.angles.reduce((sum,x,i)=>sum+Math.abs(x-reference.angles[i]),0)/seq.angles.length;
 const referencePeakSeconds=reference.angles.indexOf(Math.max(...reference.angles))*0.5;
 return {...base,status:"synthetic-observation" as const,referenceId:reference.referenceId,referenceVersion:reference.version,
   provenanceHash:reference.provenanceHash,meanDeviationDegrees:Math.round(deviation*100)/100,
   peakDelaySeconds: Math.round((peakTimeSeconds-referencePeakSeconds)*100)/100};
}
