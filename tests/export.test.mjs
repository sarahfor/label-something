import test from 'node:test';
import assert from 'node:assert/strict';
import {imageDimensions,savePhoto} from '../docs/export.js';

test('4K exports preserve aspect ratio for portrait, landscape, and square photos',()=>{
  for(const [w,h] of [[1052,1495],[6000,4000],[1200,1200],[10,10000]]){
    const result=imageDimensions(w,h,3840,{upscale:true});
    assert.equal(Math.max(result.width,result.height),3840);
    assert(Math.abs(result.width-result.height*w/h)<=Math.max(1,w/h));
  }
});
test('preview and source dimensions do not unnecessarily upscale',()=>{
  assert.deepEqual(imageDimensions(800,600,1600),{width:800,height:600});
  assert.deepEqual(imageDimensions(6000,4000,1600),{width:1600,height:1067});
});
test('mobile saving shares a real PNG file when supported',async()=>{
  const file=new File(['image'],'photo.png',{type:'image/png'});let shared;
  const result=await savePhoto(file,{preferShare:true,nav:{canShare:()=>true,share:async data=>shared=data},download:()=>assert.fail('unwanted download')});
  assert.equal(result,'shared');assert.equal(shared.files[0],file);
});
test('cancelling the share sheet does not force a download',async()=>{
  const result=await savePhoto({}, {preferShare:true,nav:{canShare:()=>true,share:async()=>{throw new DOMException('Cancelled','AbortError');}},download:()=>assert.fail('unwanted download')});
  assert.equal(result,'cancelled');
});
test('desktop, unsupported sharing, and permission errors fall back to download',async()=>{
  for(const options of [{preferShare:false},{preferShare:true,nav:{}},{preferShare:true,nav:{canShare:()=>true,share:async()=>{throw new DOMException('Denied','NotAllowedError');}}}]){
    let downloaded=false;const result=await savePhoto({}, {...options,download:()=>downloaded=true});
    assert.equal(result,'downloaded');assert(downloaded);
  }
});
