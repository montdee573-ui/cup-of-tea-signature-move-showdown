export const JUDGING_CAPS={execution:20,originality:15,difficulty:10,precision:10,style:10,challenge:15,publicVoting:20} as const;
export type ScoreKey=keyof typeof JUDGING_CAPS;
export type ScoreSheet=Record<ScoreKey,number>;
export class JudgingError extends Error {}
export function validateScoreSheet(raw:unknown):ScoreSheet {
  if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new JudgingError("All seven judging categories are required.");
  const v=raw as Record<string,unknown>;
  if(Object.keys(v).length!==7||Object.keys(v).some(k=>!Object.hasOwn(JUDGING_CAPS,k)))throw new JudgingError("Unexpected or missing score category.");
  for(const [key,cap] of Object.entries(JUDGING_CAPS)){
    const n=v[key];
    if(typeof n!=="number"||!Number.isFinite(n)||n<0||n>cap||Math.abs(n*100-Math.round(n*100))>0.000001)throw new JudgingError("Invalid score for "+key+" (0–"+cap+", at most two decimal places).");
  }
  return Object.fromEntries(Object.keys(JUDGING_CAPS).map(k=>[k,v[k]])) as ScoreSheet;
}
export function scoreTotal(sheet:ScoreSheet):number {
  return Object.values(sheet).reduce((n,v)=>n+Math.round(v*100),0)/100;
}
export function classification(total:number):string {
  if(total===100)return "Perfect Signature Move";
  if(total>=95)return "Elite Signature Move";
  if(total>=90)return "Championship Performance";
  if(total>=80)return "Superior Performance";
  if(total>=70)return "Qualified Performance";
  return "Developing Performance";
}
export type ScoringRules={technical:"difficulty-precision-challenge"|"difficulty-precision"|"pending";publicVoting:"proportional"|"manual-review"};
export function publicPoints(left:number,right:number):[number,number] {
  if(!Number.isSafeInteger(left)||!Number.isSafeInteger(right)||left<0||right<0||!Number.isSafeInteger(left+right)||left+right===0)throw new JudgingError("Provide nonnegative integer matchup votes with a nonzero total.");
  const denominator=BigInt(left)+BigInt(right);const first=Number((4000n*BigInt(left)+denominator)/(2n*denominator));return [first/100,(2000-first)/100];
}
export function judgeMatch(leftRaw:unknown,rightRaw:unknown,rules:ScoringRules) {
  const left=validateScoreSheet(leftRaw),right=validateScoreSheet(rightRaw);
  const leftTotal=scoreTotal(left),rightTotal=scoreTotal(right);
  const base={left,right,leftTotal,rightTotal,leftClassification:classification(leftTotal),rightClassification:classification(rightTotal)};
  const decide=(a:number,b:number,reason:string)=>a===b?null:{...base,winner:a>b?"left" as const:"right" as const,reason};
  const direct=decide(leftTotal,rightTotal,"total");if(direct)return direct;
  const execution=decide(left.execution,right.execution,"execution");if(execution)return execution;
  if(rules.technical==="pending")return {...base,winner:null,reason:"technical-rule-pending"};
  const technical=(s:ScoreSheet)=>Math.round(s.difficulty*100)+Math.round(s.precision*100)+(rules.technical==="difficulty-precision-challenge"?Math.round(s.challenge*100):0);
  const tech=decide(technical(left),technical(right),"technical");if(tech)return tech;
  const pub=decide(left.publicVoting,right.publicVoting,"public-voting");if(pub)return pub;
  return {...base,winner:null,reason:"additional-showdown-required"};
}
