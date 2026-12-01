export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export function iou(a,b) {
  const intersection=Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
  return intersection/Math.max(1e-9,a[2]*a[3]+b[2]*b[3]-intersection);
}
export function mergeDetections(predictions) {
  const result=[];
  for(const p of [...predictions].sort((a,b)=>b.score-a.score)) {
    if(!result.some(other=>{
      if(other.class!==p.class)return false;
      const a=other.bbox,b=p.bbox,intersection=Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
      return iou(a,b)>.25||intersection/Math.max(1e-9,Math.min(a[2]*a[3],b[2]*b[3]))>.8;
    }))result.push(p);
  }
  return result;
}
export function onePerCategory(predictions){
  const seen=new Set();
  return [...predictions].sort((a,b)=>b.score-a.score).filter(p=>{
    const category=p.class.trim().toLowerCase();
    if(category==='person')return true;
    if(seen.has(category))return false;
    seen.add(category);return true;
  });
}
export function overlaps(a, b, gap = 5) { return a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y; }
export function placeLabels(labels, width, height, measure, fontSize) {
  const pad = fontSize * .55, margin = Math.max(5, fontSize * .35);
  const placed = [];
  for (const label of labels) {
    const w = Math.min(width - 2 * margin, measure(label.display) + pad * 2);
    const h = fontSize * 1.9;
    const ax = clamp(label.ax * width, margin, width - margin), ay = clamp(label.ay * height, margin, height - margin);
    let best;
    if (label.position) best = { x: label.position.x * width, y: label.position.y * height };
    else {
      const candidates = [];
      for (const dy of [-h * 1.8, h * .8, -h * 3, h * 2, -h * 4.2, h * 3.3]) {
        for (const dx of [-w - fontSize, fontSize, -w / 2]) candidates.push({ x: ax + dx, y: ay + dy });
      }
      let bestScore = Infinity;
      for (const c of candidates) {
        c.x = clamp(c.x, margin, width - w - margin); c.y = clamp(c.y, margin, height - h - margin);
        const box = { ...c, w, h };
        let score = Math.hypot(c.x + w / 2 - ax, c.y + h / 2 - ay);
        for (const p of placed) if (overlaps(box, p, margin)) score += width * 20;
        // Keep tags out of the upper face region of detected people.
        for (const person of labels.filter(l => l.original === 'person' && l.bbox)) {
          const [x,y,bw,bh] = person.bbox;
          if (overlaps(box, {x:x*width+bw*width*.2,y:y*height,w:bw*width*.6,h:bh*height*.28},0)) score += width * 5;
        }
        if (score < bestScore) { bestScore = score; best = c; }
      }
    }
    placed.push({ ...label, x:clamp(best.x,margin,Math.max(margin,width-w-margin)), y:clamp(best.y,margin,Math.max(margin,height-h-margin)), w,h,anchorX:ax,anchorY:ay,pad });
  }
  return placed;
}
