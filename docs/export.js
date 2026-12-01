export function imageDimensions(width,height,longestEdge,{upscale=false}={}){
  const scale=upscale?longestEdge/Math.max(width,height):Math.min(1,longestEdge/Math.max(width,height));
  return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}

function downloadFile(file){
  const url=URL.createObjectURL(file),a=document.createElement('a');
  a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}

export async function savePhoto(file,{nav=globalThis.navigator,preferShare=false,download=downloadFile}={}){
  if(preferShare&&nav?.share&&nav?.canShare?.({files:[file]})){
    try{await nav.share({files:[file]});return 'shared';}
    catch(e){if(e.name==='AbortError')return 'cancelled';}
  }
  download(file);return 'downloaded';
}
