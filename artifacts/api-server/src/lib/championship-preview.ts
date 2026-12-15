import { REQUIRED_UNIQUE_LIKES } from "./three-stage-eligibility";
export type QualifiedStill = {id:string;displayName:string;moveName:string;sport:string;division:string;likes:number};
export type PreviewMatch = {id:string;round:number;position:number;leftId:string|null;rightId:string|null;winnerId:string|null;final:boolean};
export type ChampionshipCard = {id:string;kind:"introduction"|"matchup"|"advancement"|"final-showdown"|"winner"|"permanent-champion";entrantIds:string[];matchId?:string;reviewOnly:true};
export class ChampionshipPreviewError extends Error {}
const sizes=[2,4,8,16,32,64];
export function buildChampionshipPreview(ordered:readonly QualifiedStill[],outcomes:Record<string,string>={}) {
  if(!sizes.includes(ordered.length))throw new ChampionshipPreviewError("Select 2, 4, 8, 16, 32 or 64 cards; smaller non-power-of-two fields require an approved bye policy.");
  if(new Set(ordered.map(c=>c.id)).size!==ordered.length)throw new ChampionshipPreviewError("Duplicate card IDs are not allowed.");
  const sport=ordered[0].sport,division=ordered[0].division;
  if(ordered.some(c=>c.sport!==sport||c.division!==division||!Number.isSafeInteger(c.likes)||c.likes<REQUIRED_UNIQUE_LIKES))throw new ChampionshipPreviewError("All cards must currently meet the threshold in the same sport and division.");
  const matches:PreviewMatch[]=[];
  const cards:ChampionshipCard[]=ordered.map(c=>({id:"intro-"+c.id,kind:"introduction",entrantIds:[c.id],reviewOnly:true}));
  let prior:(string|null)[]=ordered.map(c=>c.id);
  let round=1;
  const accepted=new Set<string>();
  while(prior.length>1){
    const next:(string|null)[]=[];
    for(let i=0;i<prior.length;i+=2){
      const id="r"+round+"-m"+(i/2+1),leftId=prior[i],rightId=prior[i+1],final=prior.length===2;
      const winnerId=Object.hasOwn(outcomes,id)?outcomes[id]:null;
      if(winnerId!==null){
        if(!leftId||!rightId||(winnerId!==leftId&&winnerId!==rightId))throw new ChampionshipPreviewError("Outcome is not a currently playable matchup participant: "+id);
        accepted.add(id);
      }
      matches.push({id,round,position:i/2+1,leftId,rightId,winnerId,final});
      if(leftId&&rightId)cards.push({id:"match-"+id,kind:final?"final-showdown":"matchup",entrantIds:[leftId,rightId],matchId:id,reviewOnly:true});
      if(winnerId)cards.push({id:"advance-"+id,kind:final?"winner":"advancement",entrantIds:[winnerId],matchId:id,reviewOnly:true});
      next.push(winnerId);
    }
    prior=next;round++;
  }
  if(Object.keys(outcomes).some(id=>!accepted.has(id)))throw new ChampionshipPreviewError("Unknown or unresolved matchup outcome.");
  const championId=prior[0]??null;
  if(championId)cards.push({id:"champion-"+championId,kind:"permanent-champion",entrantIds:[championId],matchId:matches.at(-1)?.id,reviewOnly:true});
  return {reviewOnly:true as const,sport,division,size:ordered.length,roundCount:round-1,matchCount:matches.length,entrants:ordered,matches,cards,championId};
}
