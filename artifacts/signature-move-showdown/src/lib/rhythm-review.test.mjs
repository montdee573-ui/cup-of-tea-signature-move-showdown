import test from 'node:test';
import assert from 'node:assert/strict';
import {beatAt,preferences,cueFor,BEAT_SECONDS,WINDOW_SECONDS} from './rhythm-review.ts';
test('120 BPM has eight beats in four seconds, seek and wrap are deterministic',()=>{
 assert.equal(BEAT_SECONDS,.5);assert.equal(WINDOW_SECONDS,4);
 assert.deepEqual(Array.from({length:8},(_,i)=>beatAt(i*.5)),[0,1,2,3,4,5,6,7]);
 assert.equal(beatAt(4),0);assert.equal(beatAt(17.75),3);assert.equal(beatAt(-1),0);assert.equal(beatAt(NaN),0);
});
test('preferences default and recover from invalid data',()=>{
 assert.deepEqual(preferences(null,false),{muted:false,volume:.45,reduced:false});
 assert.deepEqual(preferences('{bad',true),{muted:false,volume:.45,reduced:true});
 assert.deepEqual(preferences('{"muted":true,"volume":2,"reduced":false}',true),{muted:true,volume:1,reduced:true});
});
test('context cues preserve contest separation',()=>{
 assert.match(cueFor('/submit'),/four seconds/);assert.match(cueFor('/gallery'),/does not count as a vote/);
 assert.match(cueFor('/championship'),/human judges/);assert.match(cueFor('/merch'),/runway/);assert.match(cueFor('/'),/Elk Rat/);
});
