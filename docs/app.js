import {clamp,placeLabels,mergeDetections,onePerCategory} from './layout.js?v=placement-3';
import {imageDimensions,savePhoto} from './export.js';
const $=id=>document.getElementById(id);
const canvas=$('canvas'),source=document.createElement('canvas');
const state={labels:[],layout:[],busy:false,token:0,loaded:false,filename:'photo',drag:null,uploadId:null};
const API='https://label-something-usage.sarforre.chatgpt.site';
const aliases={'cell phone':'phone','potted plant':'plant','dining table':'table','tv':'screen','couch':'sofa'};
let modelPromise;
const icons=()=>window.lucide?.createIcons();window.addEventListener('DOMContentLoaded',icons);icons();
const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const message=text=>$('status').textContent=text;
function error(text){$('error').textContent=text;$('error').hidden=!text;}
function busy(value,text='') {state.busy=value;$('processing').hidden=!value;$('processing-text').textContent=text;$('download').disabled=value||!state.loaded;$('scores').disabled=value||!state.labels.some(l=>Number.isFinite(l.score));$('scores').title='Only available for basic object-detector scores. Vision-language labels do not have confidence percentages.';$('apply').disabled=value||!state.loaded;$('retry').disabled=value;}
function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>{s.remove();reject(new Error('Model unavailable'));};document.head.append(s);});}
async function getModel(){
  if(!modelPromise)modelPromise=(async()=>{
    if(!window.tf)await loadScript('vendor/tf.min.js');
    if(!window.cocoSsd)await loadScript('vendor/coco-ssd.min.js');
    try{await tf.setBackend('webgl');await tf.ready();}catch{await tf.setBackend('cpu');await tf.ready();}
    return await cocoSsd.load({base:'mobilenet_v2',modelUrl:'model/model.json'});
  })().catch(e=>{modelPromise=null;throw e;});
  return modelPromise;
}
function draw(target=canvas){
  if(!state.loaded)return;
  const ctx=target.getContext('2d');
  ctx.clearRect(0,0,target.width,target.height);ctx.drawImage(source,0,0,target.width,target.height);
  const font=18*Math.max(target.width,target.height)/1100;
  ctx.font=`400 ${font}px -apple-system,BlinkMacSystemFont,Arial,sans-serif`;
  const labels=state.labels.map(l=>({...l,display:l.text+($('scores').checked&&Number.isFinite(l.score)?` ${Math.round(l.score*100)}%`:'' )}));
  const layout=placeLabels(labels,target.width,target.height,t=>ctx.measureText(t).width,font);
  if(target===canvas)state.layout=layout;
  for(const p of layout){
    ctx.save();ctx.beginPath();ctx.roundRect(p.x,p.y,p.w,p.h,font*.32);ctx.clip();
    ctx.filter=`blur(${font*.24}px)`;ctx.drawImage(source,0,0,target.width,target.height);ctx.filter='none';ctx.fillStyle='rgba(32,42,49,.79)';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.restore();
    ctx.beginPath();ctx.roundRect(p.x,p.y,p.w,p.h,font*.32);ctx.strokeStyle='rgba(238,250,255,.14)';ctx.lineWidth=Math.max(.5,font*.035);ctx.stroke();
    ctx.fillStyle='#f2f6f7';ctx.textBaseline='middle';ctx.fillText(p.display,p.x+p.pad,p.y+p.h/2,p.w-p.pad*2);
  }
}
async function decode(file){
  let blob=file,url=URL.createObjectURL(blob),img=new Image();
  try{img.src=url;await img.decode();return{img,url};}
  catch{
    URL.revokeObjectURL(url);
    if(!/hei[cf]/i.test(file.type+' '+file.name))throw new Error('Try a JPG, PNG, or screenshot. This image could not be opened.');
    if(!window.heic2any)await loadScript('vendor/heic2any.min.js');
    try{blob=await heic2any({blob:file,toType:'image/jpeg',quality:.92});if(Array.isArray(blob))blob=blob[0];url=URL.createObjectURL(blob);img=new Image();img.src=url;await img.decode();return{img,url};}
    catch{URL.revokeObjectURL(url);throw new Error('Try a JPG or screenshot. This HEIC photo could not be opened.');}
  }
}
async function openFile(file){
  if(!file)return;
  stopVoice();
  if(file.size>30*1024*1024){error('Choose an image smaller than 30 MB.');return;}
  if(!/^image\//i.test(file.type)&&!(/\.(jpe?g|png|webp|hei[cf])$/i.test(file.name))){error('Choose an image file.');return;}
  const token=++state.token;error('');busy(true,'Reading image...');
  try{
    const {img,url}=await decode(file);if(token!==state.token){URL.revokeObjectURL(url);return;}
    Object.assign(source,imageDimensions(img.naturalWidth,img.naturalHeight,3840));
    Object.assign(canvas,imageDimensions(img.naturalWidth,img.naturalHeight,1600));
    source.getContext('2d').drawImage(img,0,0,source.width,source.height);URL.revokeObjectURL(url);
    state.loaded=true;state.labels=[];state.filename=file.name.replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,70)||'photo';
    state.uploadId=crypto.randomUUID();
    fetch(API+'/api/uploads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({uploadId:state.uploadId}),signal:AbortSignal.timeout(6000)}).catch(()=>{});
    $('choose').hidden=true;canvas.hidden=false;$('stage').classList.add('has-photo');$('actions').hidden=false;draw();await detect(token);
  }catch(e){if(token===state.token){error(e.message||'Could not open this image.');busy(false);}}
}
async function detect(token=state.token){
  error('');$('retry').hidden=true;busy(true,'Looking at your photo...');message('Sending a smaller copy to OpenAI. The original stays unchanged.');
  const photo=document.createElement('canvas');
  try{
    Object.assign(photo,imageDimensions(source.width,source.height,1024));photo.getContext('2d').drawImage(source,0,0,photo.width,photo.height);
    // A light coordinate guide helps grounding; it is never included in the saved photo.
    const guide=photo.getContext('2d');guide.save();guide.font='14px Arial';guide.lineWidth=.7;
    for(let i=1;i<10;i++){
      const x=photo.width*i/10,y=photo.height*i/10;
      guide.strokeStyle='rgba(255,255,255,.5)';guide.beginPath();guide.moveTo(x,0);guide.lineTo(x,photo.height);guide.moveTo(0,y);guide.lineTo(photo.width,y);guide.stroke();
      for(const [text,tx,ty] of [[`x=${i/10}`,x+3,15],[`y=${i/10}`,3,y-3]]){guide.lineWidth=3;guide.strokeStyle='rgba(255,255,255,.85)';guide.strokeText(text,tx,ty);guide.fillStyle='#26323b';guide.fillText(text,tx,ty);}guide.lineWidth=.7;
    }guide.restore();
    const response=await fetch(API+'/api/label',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:crypto.randomUUID(),uploadId:state.uploadId,image:photo.toDataURL('image/jpeg',.82),instructions:$('description').value.trim()}),signal:AbortSignal.timeout(55000)});
    const result=await response.json();if(token!==state.token)return;
    if(!response.ok)throw new Error(result.error||'AI labeling is unavailable.');
    if(!Array.isArray(result.labels))throw new Error('The response could not be read.');
    state.labels=result.labels.map((p,i)=>{const [x,y,w,h]=p.bbox;return{id:i,text:p.text,original:p.class,score:null,ax:clamp(x+w/2,0,1),ay:clamp(y+h*.5,0,1),bbox:p.bbox};});
    draw();message(state.labels.length?`${state.labels.length} labels. AI can make mistakes; review before sharing. Confidence scores are unavailable for these labels.`:'No clear matches. Try a closer photo or add a description.');
  }catch(e){
    if(token!==state.token)return;
    await detectLocal(token);
    if(token===state.token)error((e.name==='TimeoutError'?'AI labeling timed out.':e.message)+' Showing basic object labels; text instructions were not applied.');
  }finally{photo.width=photo.height=1;if(token===state.token)busy(false);}
}
async function detectLocal(token=state.token){
  error('');$('retry').hidden=true;busy(true,'Loading basic detector...');message('Basic detection runs on your device. First use downloads the model.');
  try{
    const model=await getModel();if(token!==state.token)return;
    // Overlapping close-ups help the 300px detector find smaller objects.
    const crops=[[0,0,1,1]];for(const y of [0,.3,.6])for(const x of [0,.3,.6])crops.push([x,y,.4,.4]);
    const found=[];
    for(let pass=0;pass<crops.length;pass++){
      if(token!==state.token)return;$('processing-text').textContent=`Labeling (${pass+1}/${crops.length})...`;await frame();
      const [cx,cy,cw,ch]=crops[pass],small=document.createElement('canvas'),scale=Math.min(1,1000/Math.max(source.width*cw,source.height*ch));
      small.width=Math.max(1,Math.round(source.width*cw*scale));small.height=Math.max(1,Math.round(source.height*ch*scale));small.getContext('2d').drawImage(source,cx*source.width,cy*source.height,cw*source.width,ch*source.height,0,0,small.width,small.height);
      const batch=await model.detect(small,20,.65);
      for(const p of batch){const [x,y,w,h]=p.bbox;found.push({...p,bbox:[cx+x/small.width*cw,cy+y/small.height*ch,w/small.width*cw,h/small.height*ch]});}
    }
    if(token!==state.token)return;
    state.labels=onePerCategory(mergeDetections(found)).slice(0,10).map((p,i)=>{const [x,y,w,h]=p.bbox;return{id:i,text:aliases[p.class]||p.class,original:p.class,score:p.score,ax:clamp(x+w/2,0,1),ay:clamp(y+h*.55,0,1),bbox:p.bbox};});
    draw();const n=state.labels.length;message(n?`${n} ${n===1?'label':'labels'}. AI can make mistakes; review before sharing.`:'No confident matches. Try a closer or clearer photo.');
  }catch{if(token===state.token){error('Detection could not finish. Check your connection and try again.');$('retry').hidden=false;message('Your original image is unchanged.');}}
  finally{if(token===state.token)busy(false);}
}
// Keep the native file input under the tap, including in mobile in-app browsers.
for(const id of ['file','replace-file'])$(id).addEventListener('change',e=>{const file=e.target.files[0];e.target.value='';if(file)openFile(file);});
for(const type of ['dragenter','dragover'])$('stage').addEventListener(type,e=>{e.preventDefault();$('stage').classList.add('dragging');});
$('stage').addEventListener('dragleave',()=>$('stage').classList.remove('dragging'));$('stage').addEventListener('drop',e=>{e.preventDefault();$('stage').classList.remove('dragging');openFile(e.dataTransfer.files[0]);});
$('scores').oninput=()=>draw();$('retry').onclick=()=>detect(++state.token);
$('guidance').onsubmit=e=>{e.preventDefault();stopVoice();if(state.loaded&&!state.busy)detect(++state.token);};
let recognition=null;
function stopVoice(){if(recognition){recognition.abort();recognition=null;}$('mic').setAttribute('aria-pressed','false');}
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SpeechRecognition){$('mic').disabled=true;$('mic').title='Voice is unavailable in this browser. You can type instead.';}
$('mic').onclick=()=>{
  if(recognition){stopVoice();return;}error('');
  const speech=new SpeechRecognition();recognition=speech;speech.lang=navigator.language||'en-US';speech.continuous=false;speech.interimResults=false;
  speech.onresult=e=>{$('description').value=e.results[0][0].transcript.slice(0,500);$('description').focus();};
  speech.onerror=e=>{if(e.error!=='aborted')error('Voice input is unavailable. Please type your instructions instead.');};
  speech.onend=()=>{if(recognition===speech){recognition=null;$('mic').setAttribute('aria-pressed','false');}};
  try{$('mic').setAttribute('aria-pressed','true');speech.start();}catch{stopVoice();error('Could not start voice input. Please type instead.');}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice();});
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
canvas.addEventListener('pointerdown',e=>{if(state.busy)return;const p=point(e),hit=[...state.layout].reverse().find(l=>p.x>=l.x&&p.x<=l.x+l.w&&p.y>=l.y&&p.y<=l.y+l.h);if(!hit)return;state.drag={id:hit.id,dx:p.x-hit.x,dy:p.y-hit.y};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!state.drag)return;const p=point(e),l=state.labels.find(l=>l.id===state.drag.id);if(l){l.position={x:(p.x-state.drag.dx)/canvas.width,y:(p.y-state.drag.dy)/canvas.height};draw();}});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>state.drag=null);
$('download').onclick=async()=>{
  const output=document.createElement('canvas');
  $('download').disabled=true;$('download-text').textContent='Preparing...';error('');
  try{
    Object.assign(output,imageDimensions(source.width,source.height,3840,{upscale:true}));
    draw(output);
    const name=state.filename+'-labeled-4k'+($('scores').checked?'-scores':'')+'.png';
    const blob=await new Promise(resolve=>output.toBlob(resolve,'image/png'));
    if(!blob)throw new Error('Could not export the image. Please try again.');
    const file=new File([blob],name,{type:'image/png'});
    const result=await savePhoto(file,{preferShare:navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches});
    if(result!=='cancelled')message(result==='shared'?'4K PNG opened in your phone\'s save/share sheet.':'4K PNG downloaded. Your original image is unchanged.');
  }catch(e){error(e.message||'Could not save the image. Please try again.');}
  finally{output.width=output.height=1;$('download').disabled=state.busy||!state.loaded;$('download-text').textContent='Save 4K';}
};
