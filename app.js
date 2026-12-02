/* ============ 标签成衣 · LABEL ATELIER ============ */

// ---------- 衣服模板 ----------
// 注意：PNG 文件内容和文件名曾错位，下面的 img 路径已修正为指向内容正确的文件
const TOPS = [
  { id:'top_bomber',          name:'飞行夹克',   img:'assets/top_turtleneck.png' },
  { id:'top_turtleneck',      name:'高领毛衣',   img:'assets/pants_shorts.png' },
  { id:'top_hoodie',          name:'连帽卫衣',   img:'assets/top_skirt.png' },
  { id:'top_cropped_jacket',  name:'短款夹克',   img:'assets/pants_flare.png' },
  { id:'top_suit',            name:'西装大衣',   img:'assets/top_hoodie.png' },
  { id:'top_puffer',          name:'长款羽绒服', img:'assets/pants_wide.png' },
  { id:'top_coat_dress',      name:'收腰连衣裙', img:'assets/top_bomber.png' },
  { id:'top_longdress',       name:'长袖连衣裙', img:'assets/top_longdress.png' },
];
const PANTS = [
  { id:'none',             name:'无',         img:null },
  { id:'pants_shorts',     name:'短裤',       img:'assets/top_coat_dress.png' },
  { id:'pants_cropped',    name:'阔腿七分裤', img:'assets/top_suit.png' },
  { id:'pants_wide',       name:'阔腿裤',     img:'assets/top_puffer.png' },
  { id:'pants_flare',      name:'喇叭裤',     img:'assets/top_cropped_jacket.png' },
  { id:'pants_skirt_short',name:'A字短裙',    img:'assets/pants_cropped.png' },
  { id:'pants_long_skirt', name:'长裙',       img:'assets/pants_long_skirt.png' },
];

// ---------- 100 个标签 ----------
const TAG_LIBRARY = {
  app: ['金发','黑发','红发','短发','长发','双马尾','单马尾','齐刘海','波浪卷','丸子头',
        '猫眼','大眼','细眉','雀斑','虎牙','酒窝','眼镜','圆眼镜','雀斑脸','高鼻梁',
        '高挑','娇小','丰满','纤细','小麦色','冷白皮','厚唇','薄唇','美人痣','耳环',
        '锁骨','长腿','宽肩'],
  per: ['高冷','傲娇','社恐','话痨','腹黑','温柔','暴躁','天然呆','认真','懒散',
        '偏执','乐观','悲观','毒舌','善良','心机','直率','敏感','钝感','固执',
        '独立','依赖','勇敢','胆怯','洁癖','邋遢','浪漫','理性','孩子气','成熟',
        '神秘','阳光','阴郁'],
  hob: ['读书','画画','弹琴','唱歌','跳舞','摄影','骑行','攀岩','冲浪','滑雪',
        '烘焙','品酒','养猫','养狗','观鸟','园艺','乐高','拼图','游戏','电竞',
        '手账','茶道','咖啡','登山','露营','旅行','收藏','盲盒','手办','追星',
        '占星','跑团','练字','钓鱼'],
};
const QUOTA = 20;
const MAX_REGIONS = 20;

// ---------- 状态 ----------
const state = {
  top: null, pants: null,
  pool: { app:[], per:[], hob:[] },
  picked: [],
  imgCache: {},
  // 剪裁（多边形版本）
  regions: [],           // [{ id, points: [{x,y}] }]
  nextRegionId: 1,
  selectedRegionId: null,
  brushMode: false,
  currentPath: [],
  cutHistory: [],
  // 排版
  regionAssigned: {},
  hideBody: false,
  activeTag: null,
};

// ---------- 工具 ----------
const $ = (s) => document.querySelector(s);
const shuffle = (a) => { const r=a.slice(); for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];} return r; };

// ============ STEP 1 ============
function renderPickGrids(){
  const gt=$('#grid-top'), gp=$('#grid-pants');
  gt.innerHTML=''; gp.innerHTML='';
  TOPS.forEach(item=>{
    const el=document.createElement('div');
    el.className='grid-item';
    el.innerHTML=`<img src="${item.img}" alt="${item.name}"><div class="label">${item.name}</div>`;
    el.onclick=()=>{ state.top=item; gt.querySelectorAll('.grid-item').forEach(x=>x.classList.remove('selected')); el.classList.add('selected'); updateBtn(); };
    gt.appendChild(el);
  });
  PANTS.forEach(item=>{
    const el=document.createElement('div');
    el.className='grid-item'+(item.id==='none'?' none':'');
    el.innerHTML = item.img
      ? `<img src="${item.img}" alt="${item.name}"><div class="label">${item.name}</div>`
      : `<div style="height:90px;display:flex;align-items:center;justify-content:center;font-size:32px;">∅</div><div class="label">${item.name}</div>`;
    el.onclick=()=>{ state.pants=item; gp.querySelectorAll('.grid-item').forEach(x=>x.classList.remove('selected')); el.classList.add('selected'); updateBtn(); };
    gp.appendChild(el);
  });
}
function updateBtn(){ $('#btn-to-tags').disabled = !(state.top && state.pants); }

// ============ STEP 2 ============
function initPool(){
  state.pool = { app:TAG_LIBRARY.app.slice(), per:TAG_LIBRARY.per.slice(), hob:TAG_LIBRARY.hob.slice() };
  state.picked = [];
}
function renderTagPool(){
  ['app','per','hob'].forEach(cat=>{
    const box=$('#pool-'+cat); box.innerHTML='';
    state.pool[cat].forEach((t,idx)=>{
      const el=document.createElement('div');
      el.className='tp-tag'; el.textContent=t;
      el.onclick=()=>toggleTag(cat,idx,el);
      box.appendChild(el);
    });
  });
  updateCount();
}
function toggleTag(cat,idx,el){
  const text=state.pool[cat][idx];
  const i=state.picked.findIndex(p=>p.text===text);
  if(i>=0){ state.picked.splice(i,1); el.classList.remove('selected'); }
  else{
    if(state.picked.length>=QUOTA) return;
    state.picked.push({cat,text}); el.classList.add('selected');
  }
  updateCount();
}
function updateCount(){
  $('#tag-count').textContent = state.picked.length;
  $('#btn-to-cut').disabled = state.picked.length!==QUOTA;
  document.querySelectorAll('.tp-tag').forEach(el=>{
    el.classList.toggle('disabled', state.picked.length===QUOTA && !el.classList.contains('selected'));
  });
}
function randomPick20(){
  initPool(); renderTagPool();
  const all = ['app','per','hob'].flatMap(cat=>state.pool[cat].map(text=>({cat,text})));
  shuffle(all).slice(0,QUOTA).forEach(p=>{
    state.picked.push(p);
    const idx = state.pool[p.cat].indexOf(p.text);
    $('#pool-'+p.cat).children[idx]?.classList.add('selected');
  });
  updateCount();
}

// ============ 多边形几何切割算法（移植自参考代码） ============
// ---------- 几何工具 ----------
const EPS = 1e-9;
function samePt(a,b){ return Math.hypot(a.x-b.x, a.y-b.y) <= EPS; }
function dist(a,b){ return Math.hypot(b.x-a.x, b.y-a.y); }
function sub(a,b){ return {x:a.x-b.x, y:a.y-b.y}; }
function cross(a,b){ return a.x*b.y - a.y*b.x; }

function removeDups(pts){
  const r=[];
  for(const p of pts){ if(!r.length || !samePt(r[r.length-1], p)) r.push({...p}); }
  return r;
}
function normPoly(pts){
  const r=removeDups(pts);
  if(r.length>1 && samePt(r[0], r[r.length-1])) r.pop();
  return r;
}

function pointOnSeg(pt, a, b){
  const ab=sub(b,a), ap=sub(pt,a);
  const scale=Math.max(1, Math.hypot(ab.x,ab.y)*Math.hypot(ap.x,ap.y));
  if(Math.abs(cross(ab,ap)) > EPS*scale) return false;
  return pt.x>=Math.min(a.x,b.x)-EPS && pt.x<=Math.max(a.x,b.x)+EPS &&
         pt.y>=Math.min(a.y,b.y)-EPS && pt.y<=Math.max(a.y,b.y)+EPS;
}

function nearestOnSeg(pt, a, b){
  const dx=b.x-a.x, dy=b.y-a.y;
  const ls=dx*dx+dy*dy;
  if(ls===0) return {point:{...a}, t:0, distance:dist(pt,a)};
  const t=Math.max(0, Math.min(1, ((pt.x-a.x)*dx+(pt.y-a.y)*dy)/ls));
  return { point:{x:a.x+t*dx, y:a.y+t*dy}, t, distance:dist(pt, {x:a.x+t*dx, y:a.y+t*dy}) };
}

function segContact(a,b,c,d){
  const r=sub(b,a), s=sub(d,c), q=sub(c,a);
  const rr=r.x*r.x+r.y*r.y, ss=s.x*s.x+s.y*s.y;
  if(rr===0 && ss===0) return samePt(a,c) ? {kind:'point', point:{...a}} : {kind:'none'};
  if(rr===0) return pointOnSeg(a,c,d) ? {kind:'point', point:{...a}} : {kind:'none'};
  if(ss===0) return pointOnSeg(c,a,b) ? {kind:'point', point:{...c}} : {kind:'none'};
  const den=cross(r,s);
  if(Math.abs(den) > EPS*Math.sqrt(rr*ss)){
    const t=cross(q,s)/den, u=cross(q,r)/den;
    if(t<-EPS||t>1+EPS||u<-EPS||u>1+EPS) return {kind:'none'};
    const ct=Math.max(0,Math.min(1,t));
    return {kind:'point', point:{x:a.x+ct*r.x, y:a.y+ct*r.y}};
  }
  const ql=q.x*q.x+q.y*q.y;
  if(Math.abs(cross(q,r)) > EPS*Math.sqrt(rr*Math.max(1,ql))) return {kind:'none'};
  const t0=(q.x*r.x+q.y*r.y)/rr, t1=t0+(s.x*r.x+s.y*r.y)/rr;
  const lo=Math.max(0,Math.min(t0,t1)), hi=Math.min(1,Math.max(t0,t1));
  if(hi<lo-EPS) return {kind:'none'};
  if(hi-lo<=EPS) return {kind:'point', point:{x:a.x+((lo+hi)/2)*r.x, y:a.y+((lo+hi)/2)*r.y}};
  return {kind:'overlap'};
}

function polyArea(pts){
  let s=0;
  for(let i=0;i<pts.length;i++){
    const j=(i+1)%pts.length;
    s+=pts[i].x*pts[j].y - pts[j].x*pts[i].y;
  }
  return s/2;
}

function pointInPoly(pt, poly){
  if(poly.length<3) return false;
  let inside=false;
  for(let i=0;i<poly.length;i++){
    const a=poly[i], b=poly[(i+1)%poly.length];
    if(pointOnSeg(pt,a,b)) return true;
    if((a.y>pt.y)!==(b.y>pt.y) && pt.x < a.x+((pt.y-a.y)*(b.x-a.x))/(b.y-a.y)) inside=!inside;
  }
  return inside;
}

function simplifyPath(pts, tol=1.5){
  const path=removeDups(pts);
  if(path.length<=2) return path;
  const keep=new Array(path.length).fill(false);
  keep[0]=true; keep[path.length-1]=true;
  const stack=[[0,path.length-1]];
  while(stack.length){
    const [first,last]=stack.pop();
    if(!first) continue;
    let farIdx=-1, farDist=tol;
    for(let i=first+1;i<last;i++){
      const d=nearestOnSeg(path[i], path[first], path[last]).distance;
      if(d>farDist){ farDist=d; farIdx=i; }
    }
    if(farIdx>=0){ keep[farIdx]=true; stack.push([first,farIdx],[farIdx,last]); }
  }
  return path.filter((_,i)=>keep[i]);
}

function nearestOnBoundary(pt, poly){
  const verts=normPoly(poly);
  let bestEdge=0, best=nearestOnSeg(pt, verts[0], verts[0]);
  for(let i=0;i<verts.length;i++){
    const c=nearestOnSeg(pt, verts[i], verts[(i+1)%verts.length]);
    if(c.distance<best.distance){ best=c; bestEdge=i; }
  }
  const edgeEnd=verts[(bestEdge+1)%verts.length];
  if(samePt(best.point, edgeEnd)){ bestEdge=(bestEdge+1)%verts.length; best.point={...edgeEnd}; }
  return { point:best.point, edgeIndex:bestEdge, distance:best.distance };
}

function isSimplePoly(pts){
  const poly=normPoly(pts);
  if(poly.length<3 || polyArea(poly)===0) return false;
  for(let i=0;i<poly.length;i++){
    const a=poly[i], b=poly[(i+1)%poly.length];
    for(let j=i+1;j<poly.length;j++){
      const c=poly[j], d=poly[(j+1)%poly.length];
      const contact=segContact(a,b,c,d);
      if(contact.kind==='none') continue;
      const adj = j===i+1 || (i===0 && j===poly.length-1);
      if(!adj || contact.kind==='overlap') return false;
      const shared = j===i+1 ? b : a;
      if(!samePt(contact.point, shared)) return false;
    }
  }
  return true;
}

function hasSelfIntersection(path){
  for(let i=0;i<path.length-1;i++){
    for(let j=i+1;j<path.length-1;j++){
      const c=segContact(path[i],path[i+1],path[j],path[j+1]);
      if(c.kind==='none') continue;
      if(j!==i+1 || c.kind==='overlap') return true;
      if(!samePt(c.point, path[j])) return true;
    }
  }
  return false;
}

function boundaryChain(entries, from, to){
  const r=[];
  let idx=from;
  for(let c=0;c<=entries.length;c++){
    r.push({...entries[idx].point});
    if(idx===to) return r;
    idx=(idx+1)%entries.length;
  }
  throw new Error('无法沿边界构造切割区域');
}

// ---------- 核心切割函数 ----------
function splitRegion(region, rawPath, childIdA, childIdB){
  const polygon = normPoly(region.points);
  if(!isSimplePoly(polygon)) throw new Error('待切割区域无效');
  if(rawPath.length<2) throw new Error('切割路径过短');

  const simplified = simplifyPath(rawPath);
  if(simplified.length<2) throw new Error('切割路径过短，请从边缘画到边缘');

  const start = nearestOnBoundary(simplified[0], polygon);
  const end = nearestOnBoundary(simplified[simplified.length-1], polygon);
  const bx = { minX: Math.min(...polygon.map(p=>p.x)), maxX: Math.max(...polygon.map(p=>p.x)) };
  const by = { minY: Math.min(...polygon.map(p=>p.y)), maxY: Math.max(...polygon.map(p=>p.y)) };
  const diag = Math.hypot(bx.maxX-bx.minX, by.maxY-by.minY);
  // 收紧吸附容差：端点必须真的在边缘上（2%），中间涂鸦不允许被吸附
  const snapTol = diag * 0.02;
  if(start.distance > snapTol || end.distance > snapTol) throw new Error('切割必须从衣服边缘画到另一边（在衣服中间画线不算）');

  const snapped = simplified.map(p=>({...p}));
  snapped[0] = {...start.point};
  snapped[snapped.length-1] = {...end.point};
  const path = simplifyPath(removeDups(snapped), 0);
  if(path.length<2) throw new Error('切割路径过短');

  let pathLen=0;
  for(let i=0;i<path.length-1;i++) pathLen += dist(path[i], path[i+1]);
  // 切割线长度必须跨过区域的一半，防止短涂鸦被吸附误切
  if(pathLen < diag*0.5) throw new Error('切割线太短，请从衣服一边画到另一边');
  if(samePt(path[0], path[path.length-1])) throw new Error('切割路径两端重合');
  if(start.edgeIndex === end.edgeIndex) throw new Error('切割线两端不能在同一条边上');
  if(hasSelfIntersection(path)) throw new Error('切割线不能自交');

  // 验证路径中点在多边形内
  for(let i=0;i<path.length-1;i++){
    const mx=(path[i].x+path[i+1].x)/2, my=(path[i].y+path[i+1].y)/2;
    if(!pointInPoly({x:mx,y:my}, polygon)) throw new Error('切割线越界，请保持在区域内');
  }

  // 构造两个新多边形
  const attachments = [
    { ...start, cut:0 },
    { ...end, cut:1 },
  ];
  const entries = [];
  for(let ei=0;ei<polygon.length;ei++){
    entries.push({ point:{...polygon[ei]} });
    for(const att of attachments.filter(a=>a.edgeIndex===ei)){
      entries.push({ point:{...att.point}, cut:att.cut });
    }
  }
  const si = entries.findIndex(e=>e.cut===0);
  const ei2 = entries.findIndex(e=>e.cut===1);
  if(si<0||ei2<0) throw new Error('无法定位切割端点');

  const interior = path.slice(1,-1);
  const ptsA = normPoly([...boundaryChain(entries, si, ei2), ...interior.slice().reverse()]);
  const ptsB = normPoly([...boundaryChain(entries, ei2, si), ...interior]);
  if(!isSimplePoly(ptsA) || !isSimplePoly(ptsB)) throw new Error('切割未能生成两个有效区域');

  const origArea = Math.abs(polyArea(polygon));
  const areaA = Math.abs(polyArea(ptsA));
  const areaB = Math.abs(polyArea(ptsB));
  // 每块碎片至少要占原区域 5%，避免切出细长条小碎片
  if(Math.min(areaA, areaB) < origArea*0.05) throw new Error('切出的碎片太小，请画一条更长的线');

  return {
    regions: [
      { id: childIdA, points: ptsA },
      { id: childIdB, points: ptsB },
    ]
  };
}

// ============ SVG 渲染 ============
const SVG_NS = 'http://www.w3.org/2000/svg';
const svg = document.querySelector('#stage');

// ---------- 从 PNG 提取轮廓 ----------
function extractOutline(img, offsetX, offsetY, scale){
  // 在离屏 canvas 上画 PNG，读像素找轮廓
  const c=document.createElement('canvas');
  c.width=img.width; c.height=img.height;
  const g=c.getContext('2d');
  g.drawImage(img,0,0);
  const data=g.getImageData(0,0,img.width,img.height).data;
  const W=img.width, H=img.height;

  // 找 alpha>128 的像素
  const mask=[];
  for(let y=0;y<H;y++){
    mask[y]=[];
    for(let x=0;x<W;x++) mask[y][x] = data[(y*W+x)*4+3] > 128;
  }

  // 找起点（最上面的像素）
  let startX=-1, startY=-1;
  outer: for(let y=0;y<H;y++){ for(let x=0;x<W;x++){ if(mask[y][x]){ startX=x; startY=y; break outer; } } }
  if(startX<0) return [];

  // Moore 邻域追踪
  const outline=[];
  let cx=startX, cy=startY;
  let dir=0; // 0=右,1=下,2=左,3=上
  const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
  let steps=0;
  const maxSteps = W*H;

  do {
    outline.push({x: cx*scale+offsetX, y: cy*scale+offsetY});
    let found=false;
    for(let i=0;i<4;i++){
      const d=(dir+i)%4;
      const nx=cx+DIRS[d][0], ny=cy+DIRS[d][1];
      if(nx>=0&&nx<W&&ny>=0&&ny<H && mask[ny][nx]){
        cx=nx; cy=ny; dir=(d+3)%4; // 回退一格
        found=true; break;
      }
    }
    if(!found) break;
    steps++;
  } while((cx!==startX||cy!==startY) && steps<maxSteps);

  // 简化轮廓
  return simplifyPath(outline, 3);
}

// ---------- 构建初始区域 ----------
function buildRegions(){
  const L=layout();
  let allPoints=[];

  if(L.top && state.imgCache[state.top.id]){
    const img=state.imgCache[state.top.id];
    const scale=L.top.w/img.width;
    const pts=extractOutline(img, L.top.x, L.top.y, scale);
    allPoints = allPoints.concat(pts);
  }
  if(L.pants && state.imgCache[state.pants.id]){
    const img=state.imgCache[state.pants.id];
    const scale=L.pants.w/img.width;
    const pts=extractOutline(img, L.pants.x, L.pants.y, scale);
    allPoints = allPoints.concat(pts);
  }

  if(allPoints.length<3){
    // fallback：用矩形
    allPoints=[{x:200,y:100},{x:400,y:100},{x:400,y:700},{x:200,y:700}];
  }

  state.regions = [{ id:'region-0', points: allPoints }];
  state.nextRegionId = 1;
  state.selectedRegionId = 'region-0';
  state.cutHistory = [];
  state.regionAssigned = {};
}

// ---------- 布局计算 ----------
function layout(){
  const out={};
  const padX=40, padTop=30, padBottom=40;
  const topImg = state.top && state.imgCache[state.top.id];
  if(topImg){
    const targetW=Math.min(420, 600-padX*2);
    const scale=targetW/topImg.width;
    out.top={ x:(600-targetW)/2, y:padTop, w:targetW, h:topImg.height*scale };
  }
  const pantsImg = state.pants && state.imgCache[state.pants.id];
  if(pantsImg){
    const targetW=Math.min(260, 600-padX*2);
    const scale=targetW/pantsImg.width;
    const ph=pantsImg.height*scale;
    out.pants={ x:(600-targetW)/2, y:800-padBottom-ph, w:targetW, h:ph };
  }
  return out;
}

// ---------- SVG 渲染 ----------
function renderCut(){
  svg.innerHTML='';

  // 背景
  const bg=document.createElementNS(SVG_NS,'rect');
  bg.setAttribute('width','600'); bg.setAttribute('height','800');
  bg.setAttribute('fill','#f0e6d6');
  svg.appendChild(bg);

  // 画每个区域
  state.regions.forEach(region=>{
    const poly=document.createElementNS(SVG_NS,'polygon');
    poly.setAttribute('points', region.points.map(p=>`${p.x},${p.y}`).join(' '));
    const isSel = region.id===state.selectedRegionId;
    poly.setAttribute('fill', isSel ? '#e8a4a4' : '#e6d9c3');
    poly.setAttribute('stroke', '#1a1a1a');
    poly.setAttribute('stroke-width', '1.5');
    poly.setAttribute('data-region-id', region.id);
    poly.style.cursor = state.brushMode ? 'crosshair' : 'pointer';

    // 区域编号
    if(region.points.length>0){
      const cx=region.points.reduce((s,p)=>s+p.x,0)/region.points.length;
      const cy=region.points.reduce((s,p)=>s+p.y,0)/region.points.length;
      const text=document.createElementNS(SVG_NS,'text');
      text.setAttribute('x',cx); text.setAttribute('y',cy);
      text.setAttribute('text-anchor','middle');
      text.setAttribute('fill','rgba(26,26,26,.6)');
      text.setAttribute('font-size','14');
      text.setAttribute('font-weight','bold');
      text.textContent = region.id.replace('region-','');
      poly.appendChild(text);
    }

    // 红框高亮
    if(isSel){
      const pts=region.points;
      const minX=Math.min(...pts.map(p=>p.x)), maxX=Math.max(...pts.map(p=>p.x));
      const minY=Math.min(...pts.map(p=>p.y)), maxY=Math.max(...pts.map(p=>p.y));
      const rect=document.createElementNS(SVG_NS,'rect');
      rect.setAttribute('x',minX-4); rect.setAttribute('y',minY-4);
      rect.setAttribute('width',maxX-minX+8); rect.setAttribute('height',maxY-minY+8);
      rect.setAttribute('fill','none');
      rect.setAttribute('stroke','#c84630');
      rect.setAttribute('stroke-width','3');
      rect.setAttribute('stroke-dasharray','8,4');
      svg.appendChild(rect);
    }

    svg.appendChild(poly);
  });

  // 当前 path 预览
  if(state.currentPath.length>1){
    const pathEl=document.createElementNS(SVG_NS,'polyline');
    pathEl.setAttribute('points', state.currentPath.map(p=>`${p.x},${p.y}`).join(' '));
    pathEl.setAttribute('fill','none');
    pathEl.setAttribute('stroke','#c84630');
    pathEl.setAttribute('stroke-width','2.5');
    svg.appendChild(pathEl);
  }
}

// ---------- SVG pointer 事件 ----------
function toSvgPoint(evt){
  const pt=svg.createSVGPoint();
  pt.x=evt.clientX; pt.y=evt.clientY;
  const ctm=svg.getScreenCTM();
  if(!ctm) return null;
  return pt.matrixTransform(ctm.inverse());
}

let drawing=false, pathRef=[];

svg.addEventListener('pointerdown', (e)=>{
  if(!$('#screen-cut').classList.contains('active')) return;
  if(e.button!==0) return;
  const pt=toSvgPoint(e);
  if(!pt) return;

  // 找点击的区域
  let clickedRegion=null;
  for(const r of state.regions){
    if(pointInPoly({x:pt.x,y:pt.y}, r.points)){ clickedRegion=r; break; }
  }
  if(!clickedRegion) return;

  state.selectedRegionId = clickedRegion.id;

  if(!state.brushMode){
    renderCut();
    return;
  }

  drawing=true;
  pathRef=[{x:pt.x,y:pt.y}];
  svg.setPointerCapture(e.pointerId);
  renderCut();
});

svg.addEventListener('pointermove', (e)=>{
  if(!drawing) return;
  const pt=toSvgPoint(e);
  if(!pt) return;
  const prev=pathRef[pathRef.length-1];
  if(!prev || Math.hypot(pt.x-prev.x, pt.y-prev.y)>=2){
    pathRef.push({x:pt.x, y:pt.y});
    state.currentPath=pathRef.slice();
    renderCut();
  }
});

svg.addEventListener('pointerup', (e)=>{
  if(!drawing) return;
  drawing=false;
  try{ svg.releasePointerCapture(e.pointerId); }catch(_){}

  if(pathRef.length>=2){
    // 找到当前选中区域
    const region=state.regions.find(r=>r.id===state.selectedRegionId);
    if(region){
      try{
        const childA=`region-${state.nextRegionId}`;
        const childB=`region-${state.nextRegionId+1}`;
        const result=splitRegion(region, pathRef, childA, childB);
        // 替换旧区域为两个新区域
        state.regions = state.regions.filter(r=>r.id!==region.id);
        state.regions.push(...result.regions);
        state.cutHistory.push({ oldRegions: [region], newRegions: result.regions });
        state.nextRegionId+=2;
        showToast('切割成功！');
        updateCutGrid();
      } catch(err){
        showToast(err.message);
      }
    }
  }
  pathRef=[];
  state.currentPath=[];
  renderCut();
});

svg.addEventListener('pointercancel', ()=>{
  drawing=false;
  pathRef=[];
  state.currentPath=[];
  renderCut();
});

// ---------- 撤销 ----------
function undoCut(){
  const last=state.cutHistory.pop();
  if(!last) return;
  // 移除新区域，恢复旧区域
  state.regions = state.regions.filter(r=>!last.newRegions.find(nr=>nr.id===r.id));
  state.regions.push(...last.oldRegions);
  state.nextRegionId-=2;
  renderCut();
  updateCutGrid();
}

// ---------- 进度 ----------
function updateCutGrid(){
  const nRegions=state.regions.length;
  const filled=nRegions-1;
  const grid=$('#cut-grid');
  grid.innerHTML='';
  for(let i=0;i<MAX_REGIONS;i++){
    const c=document.createElement('div');
    c.className='cell'+(i<filled?' filled':'');
    grid.appendChild(c);
  }
  $('#cut-remain-num').textContent = MAX_REGIONS-1-filled;
  $('#cut-counter').textContent = `${filled} / ${MAX_REGIONS-1}`;
  $('#btn-to-layout').disabled = nRegions < 1;
}

// ============ STEP 4 排版 ============
const layoutSvg = document.querySelector('#stage-layout');

function renderLayout(){
  layoutSvg.innerHTML='';

  // 背景
  const bg=document.createElementNS(SVG_NS,'rect');
  bg.setAttribute('width','600'); bg.setAttribute('height','800');
  bg.setAttribute('fill','#f0e6d6');
  layoutSvg.appendChild(bg);

  state.regions.forEach(region=>{
    const poly=document.createElementNS(SVG_NS,'polygon');
    poly.setAttribute('points', region.points.map(p=>`${p.x},${p.y}`).join(' '));
    poly.setAttribute('fill', state.hideBody ? 'rgba(0,0,0,0.03)' : 'rgba(26,26,26,.08)');
    poly.setAttribute('stroke', 'rgba(26,26,26,.4)');
    poly.setAttribute('stroke-width','1');

    // 已放置的标签
    const asg=state.regionAssigned[region.id];
    if(asg){
      const cx=region.points.reduce((s,p)=>s+p.x,0)/region.points.length;
      const cy=region.points.reduce((s,p)=>s+p.y,0)/region.points.length;
      const chars=asg.text.split('');
      const fs=22;
      if(asg.fmt==='v'){
        const step=fs*1.1;
        const startY=cy-step*(chars.length-1)/2;
        chars.forEach((c,i)=>{
          const t=document.createElementNS(SVG_NS,'text');
          t.setAttribute('x',cx); t.setAttribute('y',startY+i*step);
          t.setAttribute('text-anchor','middle');
          t.setAttribute('dominant-baseline','middle');
          t.setAttribute('fill',asg.color);
          t.setAttribute('font-size',fs);
          t.setAttribute('font-weight','900');
          t.setAttribute('font-family','Impact, PingFang SC, Microsoft YaHei, sans-serif');
          t.textContent=c;
          layoutSvg.appendChild(t);
        });
      } else {
        const step=fs*1.05;
        const startX=cx-step*(chars.length-1)/2;
        chars.forEach((c,i)=>{
          const t=document.createElementNS(SVG_NS,'text');
          t.setAttribute('x',startX+i*step); t.setAttribute('y',cy);
          t.setAttribute('text-anchor','middle');
          t.setAttribute('dominant-baseline','middle');
          t.setAttribute('fill',asg.color);
          t.setAttribute('font-size',fs);
          t.setAttribute('font-weight','900');
          t.setAttribute('font-family','Impact, PingFang SC, Microsoft YaHei, sans-serif');
          t.textContent=c;
          layoutSvg.appendChild(t);
        });
      }
    }
    layoutSvg.appendChild(poly);
  });
}

// 排版屏点击
function toLayoutSvgPoint(evt){
  const pt=layoutSvg.createSVGPoint();
  pt.x=evt.clientX; pt.y=evt.clientY;
  const ctm=layoutSvg.getScreenCTM();
  if(!ctm) return null;
  return pt.matrixTransform(ctm.inverse());
}
layoutSvg.addEventListener('pointerdown', (e)=>{
  if(!$('#screen-layout').classList.contains('active')) return;
  if(!state.activeTag) return;
  const pt=toLayoutSvgPoint(e);
  if(!pt) return;
  for(const r of state.regions){
    if(pointInPoly({x:pt.x,y:pt.y}, r.points)){
      state.regionAssigned[r.id]={
        text: state.activeTag.text,
        fmt: state.activeTag.fmt||'auto',
        color: state.activeTag.color||'#1a1a1a',
      };
      state.activeTag.used=true;
      state.activeTag=null;
      renderLayoutTagLists();
      renderLayout();
      return;
    }
  }
});

function renderLayoutTagLists(){
  const used=new Set(Object.values(state.regionAssigned).map(a=>a.text));
  const box=$('#layout-tag-lists');
  box.innerHTML='';
  ['app','per','hob'].forEach(cat=>{
    const section=document.createElement('div');
    section.className='layout-tag-section';
    section.innerHTML=`<div class="layout-tag-cat">${cat==='app'?'外貌':cat==='per'?'性格':'爱好'}</div>`;
    const row=document.createElement('div');
    row.className='layout-tag-row';
    state.picked.filter(p=>p.cat===cat).forEach(p=>{
      const el=document.createElement('div');
      el.className='lt-tag'+(used.has(p.text)?' used':'');
      el.textContent=p.text;
      el.onclick=()=>{
        document.querySelectorAll('.lt-tag').forEach(x=>x.classList.remove('active'));
        el.classList.add('active');
        state.activeTag=p;
      };
      row.appendChild(el);
    });
    section.appendChild(row);
    box.appendChild(section);
  });
  $('#layout-tag-count').textContent=`${used.size}/20`;
}

// ============ 屏切换 ============
function goto(screenId, stepNum){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  $(screenId).classList.add('active');
  document.querySelectorAll('.step').forEach(s=>s.classList.remove('active'));
  document.querySelector(`.step[data-step="${stepNum}"]`)?.classList.add('active');
}

$('#btn-to-tags').onclick=()=>goto('#screen-tags',2);
$('#btn-to-cut').onclick=()=>{
  goto('#screen-cut',3);
  const jobs=[];
  [state.top,state.pants].forEach(it=>{
    if(it&&it.img&&!state.imgCache[it.id]){
      jobs.push(new Promise(res=>{
        const im=new Image();
        im.onload=()=>{state.imgCache[it.id]=im;res()};
        im.onerror=res;
        im.src=it.img;
      }));
    }
  });
  Promise.all(jobs).then(()=>{
    buildRegions();
    updateCutGrid();
    renderCut();
  });
};
$('#btn-to-layout').onclick=()=>{
  goto('#screen-layout',4);
  renderLayoutTagLists();
  renderLayout();
};
$('#btn-undo-cut').onclick=undoCut;
$('#btn-brush').onclick=()=>{
  state.brushMode=!state.brushMode;
  $('#btn-brush').classList.toggle('active', state.brushMode);
  $('#btn-brush').lastChild.textContent = state.brushMode
    ? '✎ 画笔模式：开（点击拖动画线）'
    : '✎ 画笔模式：关（只点选区域）';
  renderCut();
};
$('#btn-random-20').onclick=randomPick20;
$('#btn-clear-tags').onclick=()=>{ initPool(); renderTagPool(); };
$('#btn-hide-body').onclick=()=>{
  state.hideBody=!state.hideBody;
  $('#hide-body-state').textContent=state.hideBody?'已开启':'已关闭';
  renderLayout();
};
$('#btn-export-layout').onclick=()=>{
  const serializer=new XMLSerializer();
  const svgStr=serializer.serializeToString(layoutSvg);
  const blob=new Blob([svgStr],{type:'image/svg+xml'});
  const url=URL.createObjectURL(blob);
  const im=new Image();
  im.onload=()=>{
    const c=document.createElement('canvas');
    c.width=600; c.height=800;
    const g=c.getContext('2d');
    g.drawImage(im,0,0);
    URL.revokeObjectURL(url);
    const link=document.createElement('a');
    link.download='label-atelier.png';
    link.href=c.toDataURL('image/png');
    link.click();
  };
  im.src=url;
};

// ============ Toast ============
let toastTimer=null;
function showToast(msg){
  let el=document.getElementById('toast');
  if(!el){
    el=document.createElement('div');
    el.id='toast';
    el.style.cssText='position:fixed;bottom:40px;left:50%;transform:translateX(-50%);background:#1a1a1a;color:#f0e6d6;padding:12px 28px;font-size:14px;letter-spacing:2px;z-index:999;border:2px solid #f0e6d6;box-shadow:4px 4px 0 #c84630;opacity:0;transition:opacity .2s;font-family:"STKaiti","KaiTi",serif;pointer-events:none;';
    document.body.appendChild(el);
  }
  el.textContent=msg;
  el.style.opacity='1';
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{ el.style.opacity='0'; },2000);
}

// ============ 启动 ============
renderPickGrids();
initPool();
renderTagPool();
