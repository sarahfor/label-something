import test from 'node:test';import assert from 'node:assert/strict';import {clamp,placeLabels,overlaps,mergeDetections,iou,onePerCategory} from '../docs/layout.js';
test('clamps values',()=>{assert.equal(clamp(-2,0,1),0);assert.equal(clamp(2,0,1),1);});
test('labels remain within landscape and portrait images',()=>{for(const [w,h] of [[1052,1495],[300,400],[1200,500]]){const labels=Array.from({length:10},(_,i)=>({id:i,display:'a long object label '+i,ax:i/9,ay:i/9}));const result=placeLabels(labels,w,h,t=>t.length*10,20);for(const p of result){assert(p.x>=0&&p.y>=0);assert(p.x+p.w<=w);assert(p.y+p.h<=h);}}});
test('manual positions are constrained',()=>{const [l]=placeLabels([{display:'phone',ax:.5,ay:.5,position:{x:10,y:-2}}],1000,1000,()=>50,20);assert(l.x+l.w<=1000);assert(l.y>=0);});
test('separated labels avoid collisions',()=>{const out=placeLabels([{display:'phone',ax:.3,ay:.3},{display:'cup',ax:.7,ay:.7}],1000,1000,()=>100,20);assert(!overlaps(...out));});
test('deduplicates overlapping crop detections without merging distinct objects',()=>{const result=mergeDetections([{class:'cup',score:.9,bbox:[.1,.1,.2,.2]},{class:'cup',score:.7,bbox:[.11,.12,.2,.2]},{class:'cup',score:.8,bbox:[.7,.7,.2,.2]}]);assert.equal(result.length,2);assert.equal(result[0].score,.9);assert.equal(iou([0,0,1,1],[0,0,1,1]),1);});
test('distinct people stay labeled while other categories appear once',()=>{
  const input=[{class:'bus',score:.7,bbox:[0,0,.1,.1]},{class:'person',score:.8,bbox:[.2,.2,.1,.1]},{class:'bus',score:.9,bbox:[.9,.9,.1,.1]},{class:'person',score:.95,bbox:[.7,.7,.1,.1]}];
  const out=onePerCategory(mergeDetections(input));
  assert.deepEqual(out.map(p=>[p.class,p.score]),[['person',.95],['bus',.9],['person',.8]]);
  assert.equal(input.length,4);
});
test('duplicate crop detections of one person still collapse to one label',()=>{
  const out=onePerCategory(mergeDetections([{class:'person',score:.9,bbox:[.1,.1,.3,.7]},{class:'person',score:.8,bbox:[.11,.1,.3,.7]}]));
  assert.equal(out.length,1);
});
