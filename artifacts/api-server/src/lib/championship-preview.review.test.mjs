import test from "node:test";import assert from "node:assert/strict";
import {registerHooks} from "node:module";
const hooks=registerHooks({resolve(specifier,context,nextResolve){return nextResolve(specifier==="./three-stage-eligibility"?specifier+".ts":specifier,context);}});
const {buildChampionshipPreview}=await import("./championship-preview.ts");hooks.deregister();
const field=Array.from({length:64},(_,i)=>({id:"card-"+(i+1),displayName:"Synthetic "+i,moveName:"Move",sport:"Basketball",division:"Open",likes:1000}));
test("64 qualified cards form 6 rounds and 63 matches; full simulated progression",()=>{
 let result=buildChampionshipPreview(field),outcomes={};
 assert.equal(result.roundCount,6);assert.equal(result.matchCount,63);assert.equal(result.cards.filter(c=>c.kind==="introduction").length,64);assert.equal(result.cards.filter(c=>c.kind==="matchup").length,32);assert.equal(result.championId,null);
 for(let round=1;round<=6;round++){
  for(const m of result.matches.filter(m=>m.round===round)){assert.ok(m.leftId&&m.rightId);outcomes[m.id]=m.leftId;}
  result=buildChampionshipPreview(field,outcomes);
 }
 assert.equal(result.championId,"card-1");assert.equal(result.cards.filter(c=>c.kind==="final-showdown").length,1);assert.equal(result.cards.filter(c=>c.kind==="winner").length,1);assert.equal(result.cards.filter(c=>c.kind==="permanent-champion").length,1);assert.ok(result.cards.every(c=>c.reviewOnly));
});
test("smaller fields and invalid outcomes",()=>{
 for(const n of [2,4,8,16,32])assert.equal(buildChampionshipPreview(field.slice(0,n)).matchCount,n-1);
 assert.throws(()=>buildChampionshipPreview(field.slice(0,3)));
 assert.throws(()=>buildChampionshipPreview([field[0],field[0]]));
 assert.throws(()=>buildChampionshipPreview([field[0],{...field[1],likes:999}]));
 assert.throws(()=>buildChampionshipPreview([field[0],{...field[1],division:"Mixed"}]));
 assert.throws(()=>buildChampionshipPreview(field,{"r2-m1":"card-1"}));
 assert.throws(()=>buildChampionshipPreview(field,{"r1-m1":"card-3"}));
 assert.throws(()=>buildChampionshipPreview(field,{"fake":"card-1"}));
});
