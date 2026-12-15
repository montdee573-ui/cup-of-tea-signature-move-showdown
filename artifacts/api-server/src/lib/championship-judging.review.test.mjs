import test from "node:test";import assert from "node:assert/strict";
import {validateScoreSheet,scoreTotal,classification,publicPoints,judgeMatch} from "./championship-judging.ts";
const rules={technical:"difficulty-precision-challenge",publicVoting:"proportional"};
const full={execution:20,originality:15,difficulty:10,precision:10,style:10,challenge:15,publicVoting:20};
test("approved 100 points and bands",()=>{
 assert.equal(scoreTotal(validateScoreSheet(full)),100);
 for(const [n,label] of [[100,"Perfect Signature Move"],[99,"Elite Signature Move"],[95,"Elite Signature Move"],[94.99,"Championship Performance"],[90,"Championship Performance"],[80,"Superior Performance"],[70,"Qualified Performance"],[69.99,"Developing Performance"]])assert.equal(classification(n),label);
 for(const value of [{...full,execution:21},{...full,style:-1},{...full,publicVoting:NaN},{...full,precision:9.999},{...full,extra:0},{execution:20}])assert.throws(()=>validateScoreSheet(value));
});
test("public share, including exact hundredths and zero vote block",()=>{
 assert.deepEqual(publicPoints(60,40),[12,8]);assert.deepEqual(publicPoints(1,2),[6.67,13.33]);assert.deepEqual(publicPoints(1,0),[20,0]);assert.deepEqual(publicPoints(Number.MAX_SAFE_INTEGER-1,1),[20,0]);
 for(const [a,b] of [[0,0],[-1,1],[1.5,2],[NaN,3]])assert.throws(()=>publicPoints(a,b));
});
test("total, execution, 35-point technical, public, unresolved tie",()=>{
 const a={execution:15,originality:10,difficulty:7,precision:7,style:5,challenge:11,publicVoting:10};
 assert.equal(judgeMatch(a,{...a,style:4},rules).reason,"total");
 assert.equal(judgeMatch(a,{...a,execution:14,style:6},rules).reason,"execution");
 assert.equal(judgeMatch(a,{...a,challenge:10,style:6},rules).reason,"technical");
 assert.equal(judgeMatch(a,{...a,publicVoting:9,style:6},rules).reason,"public-voting");
 assert.equal(judgeMatch(a,a,rules).winner,null);
 assert.equal(judgeMatch(a,a,rules).reason,"additional-showdown-required");
});
