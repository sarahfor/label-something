import { clamp, placeLabels, mergeDetections } from './layout.js';
const $ = id => document.getElementById(id);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const source = document.createElement('canvas');
const state = { labels:[], selected:null, original:false, theme:'dark', busy:false, token:0, loaded:false, layout:[], filename:'photo', drag:null };
const aliases = { 'cell phone':'phone', 'potted plant':'plant', 'dining table':'table', 'tv':'screen', 'couch':'sofa' };
let modelPromise;
function icons() { window.lucide?.createIcons(); }
window.addEventListener('DOMContentLoaded', icons); icons();
const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
function message(text) { $('status').textContent = text; }
function error(text) { $('error').textContent = text; $('error').hidden = !text; }
function setBusy(busy, text='') {
  state.busy=busy; $('processing').hidden=!busy; $('processing-text').textContent=text;
  $('settings').disabled=busy||!state.loaded;
  for (const id of ['add','download','share','reset','original']) $(id).disabled=busy||!state.loaded;
  $('retry').disabled=busy; $('labels').querySelectorAll('input,button').forEach(el=>el.disabled=busy);
}
function loadScript(src) {
  return new Promise((resolve,reject) => {
    const script=document.createElement('script'); script.src=src; script.onload=resolve;
    script.onerror=()=>{script.remove();reject(new Error('Could not load the model. Check your connection and retry.'));};
    document.head.append(script);
  });
}
async function getModel() {
  if(!modelPromise) modelPromise=(async()=>{
    if(!window.tf) await loadScript('vendor/tf.min.js');
    if(!window.cocoSsd) await loadScript('vendor/coco-ssd.min.js');
    try { await tf.setBackend('webgl'); await tf.ready(); } catch { await tf.setBackend('cpu'); await tf.ready(); }
    return await cocoSsd.load({base:'mobilenet_v2',modelUrl:'model/model.json'});
  })().catch(e=>{modelPromise=null;throw e;});
  return modelPromise;
}
function visibleLabels() { return state.labels.filter(l=>l.score===null||l.score>=Number($('threshold').value)/100).slice(0,10); }
function draw() {
  if(!state.loaded) return;
  ctx.clearRect(0,0,canvas.width,canvas.height); ctx.drawImage(source,0,0);
  if(state.original) return;
  const fontSize=Number($('size').value)*Math.max(canvas.width,canvas.height)/1100;
  ctx.font=`400 ${fontSize}px -apple-system, BlinkMacSystemFont, Arial, sans-serif`;
  const labels=visibleLabels().map(l=>({...l,display:l.text+($('scores').checked&&l.score!==null?` ${Math.round(l.score*100)}%`:'' )}));
  state.layout=placeLabels(labels,canvas.width,canvas.height,text=>ctx.measureText(text).width,fontSize);
  for (const p of state.layout) {
    if($('connectors').checked) {
      ctx.beginPath();ctx.moveTo(p.anchorX,p.anchorY);ctx.lineTo(clamp(p.anchorX,p.x,p.x+p.w),clamp(p.anchorY,p.y,p.y+p.h));
      ctx.strokeStyle=state.theme==='dark'?'rgba(209,231,241,.8)':'rgba(55,76,84,.75)';ctx.lineWidth=Math.max(.8,fontSize*.055);ctx.stroke();
      ctx.beginPath();ctx.arc(p.anchorX,p.anchorY,fontSize*.12,0,Math.PI*2);ctx.fillStyle='#effaff';ctx.fill();
    }
    ctx.save();ctx.beginPath();ctx.roundRect(p.x,p.y,p.w,p.h,fontSize*.32);ctx.clip();
    ctx.filter=`blur(${fontSize*.24}px)`;ctx.drawImage(source,0,0);ctx.filter='none';
    ctx.fillStyle=state.theme==='dark'?'rgba(32,42,49,.79)':'rgba(249,252,251,.82)';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.restore();
    ctx.beginPath();ctx.roundRect(p.x,p.y,p.w,p.h,fontSize*.32);ctx.strokeStyle=state.theme==='dark'?'rgba(238,250,255,.13)':'rgba(255,255,255,.8)';ctx.lineWidth=Math.max(.5,fontSize*.035);ctx.stroke();
    ctx.fillStyle=state.theme==='dark'?'#f2f6f7':'#293f3c';ctx.textBaseline='middle';
    ctx.fillText(p.display,p.x+p.pad,p.y+p.h/2,p.w-p.pad*2);
  }
}
function renderList() {
  const labels=visibleLabels(); $('count').textContent=labels.length; $('labels').replaceChildren();
  if(!labels.length) {const p=document.createElement('p');p.className='muted empty-list';p.textContent=state.loaded?'No labels at this confidence':'No photo selected';$('labels').append(p);}
  for(const label of labels) {
    const row=document.createElement('div');row.className='label-row'+(state.selected===label.id?' selected':'');
    const dot=document.createElement('span');dot.className='label-dot';
    const content=document.createElement('div');const input=document.createElement('input');input.value=label.text;input.maxLength=45;input.setAttribute('aria-label',`Edit ${label.text} label`);
    const detail=document.createElement('small');detail.textContent=label.score===null?'Custom label':`${Math.round(label.score*100)}% model confidence`;
    input.addEventListener('input',()=>{label.text=input.value.slice(0,45);if(label.text!==label.originalText){label.score=null;detail.textContent='Custom label';}draw();});
    input.addEventListener('change',()=>{label.text=label.text.trim()||'object';input.value=label.text;draw();});
    input.addEventListener('focus',()=>{state.selected=label.id;document.querySelectorAll('.label-row').forEach(e=>e.classList.remove('selected'));row.classList.add('selected');});
    const remove=document.createElement('button');remove.className='icon-btn';remove.title='Remove label';remove.setAttribute('aria-label',`Remove ${label.text} label`);remove.innerHTML='<i data-lucide="x"></i>';
    remove.addEventListener('click',()=>{state.labels=state.labels.filter(l=>l.id!==label.id);renderList();draw();});
    content.append(input,detail);row.append(dot,content,remove);$('labels').append(row);
  }
  icons();
}
async function decode(file) {
  let blob=file, url=URL.createObjectURL(blob), img=new Image();
  try {img.src=url;await img.decode();return {img,url};}
  catch {
    URL.revokeObjectURL(url);
    if(!/hei[cf]/i.test(file.type+' '+file.name))throw new Error('This image could not be opened. Try a JPG, PNG, or screenshot.');
    if(!window.heic2any) await loadScript('vendor/heic2any.min.js');
    try {blob=await heic2any({blob:file,toType:'image/jpeg',quality:.92});if(Array.isArray(blob))blob=blob[0];url=URL.createObjectURL(blob);img=new Image();img.src=url;await img.decode();return {img,url};}
    catch {URL.revokeObjectURL(url);throw new Error('This HEIC photo could not be opened. Share it as a JPG or screenshot and try again.');}
  }
}
async function openFile(file) {
  if(!file) return;
  if(file.size>30*1024*1024){error('Choose a photo smaller than 30 MB.');return;}
  if(!/^image\//i.test(file.type)&&!(/\.(jpe?g|png|webp|hei[cf])$/i.test(file.name))){error('Choose a JPG, PNG, WebP, or HEIC photo.');return;}
  const token=++state.token;error('');setBusy(true,'Opening photo...');
  try {
    const {img,url}=await decode(file);
    if(token!==state.token){URL.revokeObjectURL(url);return;}
    const scale=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight));
    source.width=canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));source.height=canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    source.getContext('2d').drawImage(img,0,0,source.width,source.height);URL.revokeObjectURL(url);
    state.loaded=true;state.labels=[];state.original=false;state.filename=file.name.replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,70)||'photo';
    $('empty').hidden=true;canvas.hidden=false;$('stage').classList.add('has-photo');$('image-toolbar').hidden=false;$('original').setAttribute('aria-pressed','false');
    $('dimensions').textContent=`${canvas.width} × ${canvas.height} px`;renderList();draw();await detect(token);
  } catch(e){if(token===state.token){error(e.message||'Something went wrong opening this photo.');setBusy(false);}}
}
async function detect(token=state.token) {
  error('');$('retry').hidden=true;setBusy(true,'Loading vision model...');message('First use downloads the model. Your photo stays here.');
  try {
    const model=await getModel();if(token!==state.token)return;
    $('processing-text').textContent='Finding objects...';await frame();
    // Overlapping close-up passes make small objects visible to the 300px detector.
    const crops=[[0,0,1,1],[0,0,.62,.62],[.38,0,.62,.62],[0,.38,.62,.62],[.38,.38,.62,.62]];
    const found=[];
    for(let pass=0;pass<crops.length;pass++) {
      if(token!==state.token)return;
      $('processing-text').textContent=`Finding objects (${pass+1}/${crops.length})...`;
      await frame();const [cx,cy,cw,ch]=crops[pass];const small=document.createElement('canvas');
      const scale=Math.min(1,1000/Math.max(source.width*cw,source.height*ch));
      small.width=Math.round(source.width*cw*scale);small.height=Math.round(source.height*ch*scale);
      small.getContext('2d').drawImage(source,cx*source.width,cy*source.height,cw*source.width,ch*source.height,0,0,small.width,small.height);
      const batch=await model.detect(small,20,.45);
      for(const p of batch){const [x,y,w,h]=p.bbox;found.push({...p,bbox:[cx+x/small.width*cw,cy+y/small.height*ch,w/small.width*cw,h/small.height*ch]});}
    }
    if(token!==state.token)return;const predictions=mergeDetections(found);
    state.labels=predictions.sort((a,b)=>b.score-a.score).map((p,i)=>{
      const [x,y,w,h]=p.bbox;const text=aliases[p.class]||p.class;
      return {id:`model-${i}`,text,originalText:text,original:p.class,score:p.score,ax:clamp(x+w/2,0,1),ay:clamp(y+h*.55,0,1),bbox:[x,y,w,h]};
    });
    renderList();draw();const n=visibleLabels().length;
    message(n?`${n} ${n===1?'label':'labels'} found. Review before sharing. Your photo stays on your device.`:'No confident matches. You can add your own labels with +.');
  } catch(e) {if(token===state.token){error('Automatic detection could not finish. You can retry or add labels with +.');$('retry').hidden=false;message('Your photo is still available. No image was uploaded.');}}
  finally {if(token===state.token){setBusy(false);renderList();}}
}
function choose(){$('file').click();}
$('choose').onclick=choose;$('replace').onclick=choose;$('camera').onclick=()=>$('camera-file').click();
for(const id of ['file','camera-file'])$(id).addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';openFile(f);});
for(const event of ['dragenter','dragover'])$('stage').addEventListener(event,e=>{e.preventDefault();$('stage').classList.add('dragging');});
$('stage').addEventListener('dragleave',()=>$('stage').classList.remove('dragging'));
$('stage').addEventListener('drop',e=>{e.preventDefault();$('stage').classList.remove('dragging');openFile(e.dataTransfer.files[0]);});
$('add').onclick=()=>{if(visibleLabels().length>=10){error('Keep up to 10 labels. Remove one before adding another.');return;}error('');const label={id:crypto.randomUUID(),text:'your label',originalText:'your label',original:'',score:null,ax:.5,ay:.5};state.labels.unshift(label);state.selected=label.id;renderList();draw();$('labels').querySelector('input')?.select();};
for(const id of ['size','connectors','scores'])$(id).addEventListener('input',draw);
$('threshold').addEventListener('input',()=>{$('threshold-value').textContent=$('threshold').value+'%';renderList();draw();});
document.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>{state.theme=b.dataset.theme;document.querySelectorAll('.swatch').forEach(s=>{s.classList.toggle('active',s===b);s.setAttribute('aria-pressed',String(s===b));});draw();});
$('original').onclick=()=>{state.original=!state.original;$('original').setAttribute('aria-pressed',String(state.original));draw();};
$('reset').onclick=()=>{state.labels.forEach(l=>{delete l.position;});draw();};$('retry').onclick=()=>detect();
function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
canvas.addEventListener('pointerdown',e=>{
  if(state.busy||state.original)return;
  const p=point(e),target=[...state.layout].reverse().find(l=>p.x>=l.x&&p.x<=l.x+l.w&&p.y>=l.y&&p.y<=l.y+l.h);
  const dot=!target&&$('connectors').checked&&state.layout.find(l=>Math.hypot(p.x-l.anchorX,p.y-l.anchorY)<canvas.width*.025);
  const hit=target||dot;if(!hit)return;
  state.drag={id:hit.id,type:target?'tag':'dot',dx:p.x-hit.x,dy:p.y-hit.y};state.selected=hit.id;canvas.setPointerCapture(e.pointerId);renderList();
});
canvas.addEventListener('pointermove',e=>{if(!state.drag)return;const p=point(e),l=state.labels.find(l=>l.id===state.drag.id);if(!l)return;if(state.drag.type==='tag')l.position={x:(p.x-state.drag.dx)/canvas.width,y:(p.y-state.drag.dy)/canvas.height};else{l.ax=clamp(p.x/canvas.width,0,1);l.ay=clamp(p.y/canvas.height,0,1);}draw();});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{state.drag=null;});
function exportBlob(){return new Promise((resolve,reject)=>{const original=state.original;state.original=false;draw();canvas.toBlob(blob=>{state.original=original;draw();blob?resolve(blob):reject(new Error('Image export failed. Please try again.'));},'image/png');});}
$('download').onclick=async()=>{try{const blob=await exportBlob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=state.filename+'-labeled.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);message('PNG ready. Your original photo is unchanged.');}catch(e){error(e.message);}};
if(navigator.canShare){$('share').hidden=false;$('share').onclick=async()=>{try{const file=new File([await exportBlob()],state.filename+'-labeled.png',{type:'image/png'});if(!navigator.canShare({files:[file]})){message('Image sharing is unavailable here. Use Download PNG instead.');return;}await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')error('Sharing is unavailable here. Use Download PNG instead.');}};}
