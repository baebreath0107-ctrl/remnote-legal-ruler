// Pure document index: never changes the backing notes.
export function plainText(rich) {
  if (!Array.isArray(rich)) return typeof rich === 'string' ? rich : '';
  return rich.map(x => typeof x === 'string' ? x : x?.i === 'm' ? x.text || '' :
    x?.i === 'q' ? plainText(x.textOfDeletedRem) : x?.i === 'i' ? '〔圖片〕' : '').join('');
}
export function marker(text, heading, depth, hasChildren) {
  const t = text.normalize('NFKC').trim();
  const a = t.match(/^\s*(?:[（(]?\d+[.)）]\s*)?(?:[\p{Script=Han}]{1,16}\s*)?(?:§{1,2}\s*(\d{1,5}(?:\s*[-–之]\s*\d{1,4})?)|第\s*(\d{1,5}(?:\s*[-–之]\s*\d{1,4})?)\s*條(?:之\s*(\d{1,4}))?)/u);
  if (a) return {kind:'law', short:(a[1]||a[2]).replace(/\s/g,'').replace(/[–之]/g,'-')+(a[3]?'-'+a[3]:''), priority:2};
  const c=t.match(/^第\s*([一二三四五六七八九十百千零〇兩\d]+)\s*([編章節款目])/u);
  if(c) return {kind:'chapter',short:c[1]+c[2],priority:c[2]==='編'?5:c[2]==='章'?4:3};
  if(heading) return {kind:'heading',short:'',priority:heading==='H1'?4:heading==='H2'?3:2};
  if(hasChildren && depth===0 && t.length>0 && t.length<=70) return {kind:'section',short:'',priority:1};
  return null;
}
export function orderedTree(root, descendants) {
  const byId = new Map(descendants.map(x=>[x._id,x]));
  const out=[], seen=new Set([root._id]);
  const stack=(root.children||[]).slice().reverse().map(id=>[id,0]);
  while(stack.length) {
    const [id, depth]=stack.pop(); if(seen.has(id)) continue;
    const rem=byId.get(id); if(!rem) continue;
    seen.add(id);out.push({rem,depth});
    for (const child of (rem.children||[]).slice().reverse()) stack.push([child,depth+1]);
  }
  // Do not invent locations for portal results or missing descendants.
  return out;
}
export function makeIndex(root, ordered, headings=new Map()) {
  const nodes=[]; let total=0;
  for(const {rem,depth} of ordered) {
    const text=plainText(rem.text).trim();
    const back=plainText(rem.backText).trim();
    const width=Math.max(16,34-depth*2);
    // Relative length is estimated, not pixel scroll geometry.
    const count=(text+' '+back).split('\n').reduce((n,s)=>n+Math.max(1,Math.ceil([...s].length/width)),0);
    const images=(Array.isArray(rem.text)?rem.text:[]).filter(e=>e?.i==='i').length;
    const weight=Math.min(120,Math.max(1,count+images*6));
    nodes.push({id:rem._id,text:text||'未命名項目',depth,start:total,weight,marker:marker(text,headings.get(rem._id),depth,!!rem.children?.length)});
    total+=weight;
  }
  for(const n of nodes){n.p=total>0?n.start/total:0;n.end=total>0?(n.start+n.weight)/total:1}
  return {rootId:root._id,title:plainText(root.text)||'目前文件',nodes,total};
}
export function atFraction(nodes,p) {
  if(!nodes.length)return null;
  p=Math.min(1,Math.max(0,Number.isFinite(p)?p:0));
  let lo=0,hi=nodes.length-1;
  while(lo<hi){const m=Math.floor((lo+hi+1)/2);if(nodes[m].p<=p)lo=m;else hi=m-1}
  return nodes[lo];
}
export function chooseTicks(nodes,height) {
  const anchors=nodes.filter(n=>n.marker).sort((a,b)=>b.marker.priority-a.marker.priority||a.p-b.p);
  const chosen=[];
  const y=n=>Math.max(7,Math.min(height-7,n.p*height));
  for(const n of anchors) {
    if(chosen.every(other=>Math.abs(y(other)-y(n))>=15))chosen.push(n);
  }
  return chosen.sort((a,b)=>a.p-b.p);
}
