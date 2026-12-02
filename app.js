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
  // 剪裁
  labels: null,
  nextRegionId: 1,
  selectedRegion: -1,
  brushMode: false,
  drawing: false,
  currentPath: [],
  cutHistory: [],
  regionMeta: {},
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

// ============ 共享画布 ============
const STAGE_W=600, STAGE_H=800;
const canvas=$('#stage'), ctx=canvas.getContext('2d');
canvas.width=STAGE_W; canvas.height=STAGE_H;

function layout(){
  const out={};
  const padX=40, padTop=30, padBottom=40;
  const topImg = state.top && state.imgCache[state.top.id];
  if(topImg){
    const targetW=Math.min(420, STAGE_W-padX*2);
    const scale=targetW/topImg.width;
    out.top={ x:(STAGE_W-targetW)/2, y:padTop, w:targetW, h:topImg.height*scale };
  }
  const pantsImg = state.pants && state.imgCache[state.pants.id];
  if(pantsImg){
    const targetW=Math.min(260, STAGE_W-padX*2);
    const scale=targetW/pantsImg.width;
    const ph=pantsImg.height*scale;
    out.pants={ x:(STAGE_W-targetW)/2, y:STAGE_H-padBottom-ph, w:targetW, h:ph };
  }
  return out;
}

function buildRegions(){
  const c=document.createElement('canvas');
  c.width=STAGE_W; c.height=STAGE_H;
  const g=c.getContext('2d');
  const L=layout();
  g.fillStyle='#fff';
  if(L.top){ const im=state.imgCache[state.top.id]; g.drawImage(im,L.top.x,L.top.y,L.top.w,L.top.h); }
  if(L.pants){ const im=state.imgCache[state.pants.id]; g.drawImage(im,L.pants.x,L.pants.y,L.pants.w,L.pants.h); }
  const data=g.getImageData(0,0,STAGE_W,STAGE_H).data;
  state.labels = new Int32Array(STAGE_W*STAGE_H);
  for(let i=0;i<STAGE_W*STAGE_H;i++){
    state.labels[i] = data[i*4+3] > 128 ? 0 : -1;
  }
  state.nextRegionId = 1;
  state.selectedRegion = 0;
  state.cutHistory = [];
  state.regionAssigned = {};
  computeRegionMeta();
}

function computeRegionMeta(){
  state.regionMeta = {};
  const counts = {};
  for(let y=0;y<STAGE_H;y++){
    for(let x=0;x<STAGE_W;x++){
      const id = state.labels[y*STAGE_W+x];
      if(id<0) continue;
      if(!counts[id]) counts[id]={sx:0,sy:0,n:0};
      counts[id].sx+=x; counts[id].sy+=y; counts[id].n++;
    }
  }
  for(const id in counts){
    const c=counts[id];
    state.regionMeta[id] = { cx:c.sx/c.n, cy:c.sy/c.n, n:c.n };
  }
}

// ============ STEP 3 剪裁渲染 ============
function renderCut(){
  ctx.clearRect(0,0,STAGE_W,STAGE_H);
  ctx.fillStyle='#f0e6d6';
  ctx.fillRect(0,0,STAGE_W,STAGE_H);

  const ids = Object.keys(state.regionMeta).map(Number).sort((a,b)=>a-b);
  const off=document.createElement('canvas');
  off.width=STAGE_W; off.height=STAGE_H;
  const og=off.getContext('2d');
  const img=og.createImageData(STAGE_W,STAGE_H);
  for(let i=0;i<STAGE_W*STAGE_H;i++){
    const id=state.labels[i];
    if(id<0) continue;
    const isSel = id===state.selectedRegion;
    img.data[i*4]   = isSel ? 232 : 230;
    img.data[i*4+1] = isSel ? 164 : 220;
    img.data[i*4+2] = isSel ? 164 : 200;
    img.data[i*4+3] = 255;
  }
  og.putImageData(img,0,0);
  ctx.drawImage(off,0,0);

  // 画区域分割线
  ctx.strokeStyle='#1a1a1a';
  ctx.lineWidth=1.5;
  ctx.beginPath();
  for(let y=0;y<STAGE_H;y++){
    for(let x=0;x<STAGE_W;x++){
      const id=state.labels[y*STAGE_W+x];
      if(id<0) continue;
      const r = x+1<STAGE_W ? state.labels[y*STAGE_W+x+1] : -99;
      const d = y+1<STAGE_H ? state.labels[(y+1)*STAGE_W+x] : -99;
      if(r!==id){ ctx.moveTo(x+1,y); ctx.lineTo(x+1,y+1); }
      if(d!==id){ ctx.moveTo(x,y+1); ctx.lineTo(x+1,y+1); }
    }
  }
  ctx.stroke();

  // 红框高亮选中区域（bounding box 矩形）
  if(state.selectedRegion>=0){
    let minX=STAGE_W, minY=STAGE_H, maxX=0, maxY=0;
    for(let y=0;y<STAGE_H;y++){
      for(let x=0;x<STAGE_W;x++){
        if(state.labels[y*STAGE_W+x]===state.selectedRegion){
          if(x<minX)minX=x; if(x>maxX)maxX=x;
          if(y<minY)minY=y; if(y>maxY)maxY=y;
        }
      }
    }
    ctx.strokeStyle='#c84630';
    ctx.lineWidth=3;
    ctx.setLineDash([8,4]);
    ctx.strokeRect(minX-4, minY-4, (maxX-minX)+8, (maxY-minY)+8);
    ctx.setLineDash([]);
  }

  ctx.font='bold 14px "PingFang SC", sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle='rgba(26,26,26,.6)';
  ids.forEach(id=>{
    const m=state.regionMeta[id];
    if(m.n>300) ctx.fillText(String(id).padStart(2,'0'), m.cx, m.cy);
  });

  if(state.currentPath.length>1){
    ctx.strokeStyle='#c84630';
    ctx.lineWidth=2.5;
    ctx.beginPath();
    state.currentPath.forEach((p,i)=> i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));
    ctx.stroke();
  }
}

// ============ 剪裁交互 ============
function getPos(e){
  const rect=canvas.getBoundingClientRect();
  const sx=(e.clientX-rect.left)*(STAGE_W/rect.width);
  const sy=(e.clientY-rect.top)*(STAGE_H/rect.height);
  return {x:sx,y:sy};
}
canvas.addEventListener('pointerdown',(e)=>{
  if(!$('#screen-cut').classList.contains('active')) return;
  const p=getPos(e);
  const idx=Math.floor(p.y)*STAGE_W+Math.floor(p.x);
  const id = state.labels && state.labels[idx];
  if(id===undefined || id<0) return;

  if(!state.brushMode){
    state.selectedRegion = id;
    renderCut();
    return;
  }

  state.selectedRegion = id;
  state.drawing = true;
  state.currentPath = [p];
  canvas.setPointerCapture(e.pointerId);
  renderCut();
});
canvas.addEventListener('pointermove',(e)=>{
  if(!state.drawing) return;
  const p=getPos(e);
  state.currentPath.push(p);
  renderCut();
});
canvas.addEventListener('pointerup',(e)=>{
  if(!state.drawing) return;
  state.drawing=false;
  try{ canvas.releasePointerCapture(e.pointerId); }catch(_){}
  const result = trySplit(state.selectedRegion, state.currentPath);
  state.currentPath=[];
  if(result && result.ok){
    state.cutHistory.push(result);
    computeRegionMeta();
    updateCutGrid();
    showToast('切割成功！');
  } else {
    showToast(result ? result.reason : '切割失败，请重试');
  }
  renderCut();
});
canvas.addEventListener('pointercancel',()=>{
  state.drawing=false;
  state.currentPath=[];
  renderCut();
});

function trySplit(regionId, path){
  if(path.length<3) return { ok:false, reason:'线太短，多画一点' };
  const W=STAGE_W, H=STAGE_H;

  // 1. 统计 path 命中 region 的比例
  let hitCount=0;
  for(const p of path){
    const x=Math.round(p.x), y=Math.round(p.y);
    if(x>=0&&x<W&&y>=0&&y<H && state.labels[y*W+x] === regionId) hitCount++;
  }
  if(hitCount < path.length*0.5) return { ok:false, reason:'线没有落在衣服上，重新画' };

  // 2. 构建 barrier —— path 的膨胀
  const barrier=new Uint8Array(W*H);
  for(const p of path){
    const x=Math.round(p.x), y=Math.round(p.y);
    for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++){
      const nx=x+dx, ny=y+dy;
      if(nx>=0&&nx<W&&ny>=0&&ny<H && state.labels[ny*W+nx]===regionId) barrier[ny*W+nx]=1;
    }
  }

  // 3. 自动延伸 barrier 两端到 region 边缘（关键修复！）
  //    从 path 起点和终点出发，沿四个方向扫描，把 region 内的路径加入 barrier
  function extendBarrier(px, py){
    const sx=Math.round(px), sy=Math.round(py);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      let x=sx, y=sy;
      let steps=0;
      while(x>=0&&x<W&&y>=0&&y<H && steps<200){
        if(state.labels[y*W+x]===regionId){
          barrier[y*W+x]=1;
          // 加宽
          for(let w=-1;w<=1;w++){
            const wx=x+ (dy===0?w:0), wy=y+ (dx===0?w:0);
            if(wx>=0&&wx<W&&wy>=0&&wy<H && state.labels[wy*W+wx]===regionId) barrier[wy*W+wx]=1;
          }
        } else break;
        x+=dx; y+=dy; steps++;
      }
    }
  }
  extendBarrier(path[0].x, path[0].y);
  extendBarrier(path[path.length-1].x, path[path.length-1].y);

  // 4. flood fill 从 region 内任意一点出发
  let seedX=-1, seedY=-1;
  outer:
  for(let y=0;y<H;y++){
    for(let x=0;x<W;x++){
      if(state.labels[y*W+x]===regionId && !barrier[y*W+x]){
        seedX=x; seedY=y; break outer;
      }
    }
  }
  if(seedX<0) return { ok:false, reason:'线覆盖了整个区域，无法切割' };

  // 5. flood fill
  const visited=new Uint8Array(W*H);
  const q=[[seedX,seedY]];
  visited[seedY*W+seedX]=1;
  while(q.length){
    const [x,y]=q.shift();
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx, ny=y+dy;
      if(nx>=0&&nx<W&&ny>=0&&ny<H && !visited[ny*W+nx] && state.labels[ny*W+nx]===regionId && !barrier[ny*W+nx]){
        visited[ny*W+nx]=1; q.push([nx,ny]);
      }
    }
  }

  // 6. 统计
  let countA=0, total=0;
  for(let i=0;i<W*H;i++){
    if(visited[i]) countA++;
    if(state.labels[i]===regionId) total++;
  }

  // 7. 检查是否真的分成了两块
  if(countA<50) return { ok:false, reason:'线没有切开区域，换个方向试试' };
  if(total-countA<50) return { ok:false, reason:'线没有切开区域，换个方向试试' };

  // 8. 有效切割！
  const newId=state.nextRegionId++;
  const backup = state.labels.slice();
  for(let i=0;i<W*H;i++){
    if(state.labels[i]===regionId && !visited[i]) state.labels[i]=newId;
  }
  return { ok:true, backup, newId, regionId };
}

function undoCut(){
  const last = state.cutHistory.pop();
  if(!last) return;
  state.labels = last.backup.slice();
  state.nextRegionId--;
  computeRegionMeta();
  updateCutGrid();
  renderCut();
}

function updateCutGrid(){
  const nRegions = Object.keys(state.regionMeta).length;
  const filled = nRegions - 1;
  const grid=$('#cut-grid');
  grid.innerHTML='';
  for(let i=0;i<MAX_REGIONS;i++){
    const c=document.createElement('div');
    c.className='cell'+(i<filled?' filled':'');
    grid.appendChild(c);
  }
  $('#cut-remain-num').textContent = MAX_REGIONS - 1 - filled;
  $('#cut-counter').textContent = `${filled} / ${MAX_REGIONS-1}`;
  $('#btn-to-layout').disabled = nRegions < 1;
}

// ============ STEP 4 排版 ============
const layoutCanvas=$('#stage-layout');
const lctx=layoutCanvas.getContext('2d');
layoutCanvas.width=STAGE_W; layoutCanvas.height=STAGE_H;

function renderLayout(){
  lctx.clearRect(0,0,STAGE_W,STAGE_H);
  lctx.fillStyle='#f0e6d6';
  lctx.fillRect(0,0,STAGE_W,STAGE_H);

  const L=layout();

  if(!state.hideBody){
    lctx.fillStyle='rgba(26,26,26,.08)';
    if(L.top){
      const off=document.createElement('canvas');
      off.width=STAGE_W; off.height=STAGE_H;
      const og=off.getContext('2d');
      const im=state.imgCache[state.top.id];
      og.drawImage(im,L.top.x,L.top.y,L.top.w,L.top.h);
      og.globalAlpha=.25;
      lctx.drawImage(off,0,0);
    }
    if(L.pants){
      const off=document.createElement('canvas');
      off.width=STAGE_W; off.height=STAGE_H;
      const og=off.getContext('2d');
      const im=state.imgCache[state.pants.id];
      og.drawImage(im,L.pants.x,L.pants.y,L.pants.w,L.pants.h);
      og.globalAlpha=.25;
      lctx.drawImage(off,0,0);
    }
  }

  const off=document.createElement('canvas');
  off.width=STAGE_W; off.height=STAGE_H;
  const og=off.getContext('2d');
  og.strokeStyle='rgba(26,26,26,.4)';
  og.lineWidth=1;
  og.beginPath();
  for(let y=0;y<STAGE_H;y++){
    for(let x=0;x<STAGE_W;x++){
      const id=state.labels[y*STAGE_W+x];
      if(id<0) continue;
      const r = x+1<STAGE_W ? state.labels[y*STAGE_W+x+1] : -99;
      const d = y+1<STAGE_H ? state.labels[(y+1)*STAGE_W+x] : -99;
      if(r!==id){ og.moveTo(x+1,y); og.lineTo(x+1,y+1); }
      if(d!==id){ og.moveTo(x,y+1); og.lineTo(x+1,y+1); }
    }
  }
  og.stroke();
  lctx.drawImage(off,0,0);

  const ids=Object.keys(state.regionMeta).map(Number).sort((a,b)=>a-b);
  ids.forEach(id=>{
    const asg=state.regionAssigned[id];
    if(!asg) return;
    const m=state.regionMeta[id];
    drawRegionText(m.cx, m.cy, asg.text, asg.fmt, asg.color);
  });
}

function drawRegionText(cx, cy, text, fmt, color){
  const chars = text.split('');
  lctx.fillStyle = color;
  lctx.textAlign='center'; lctx.textBaseline='middle';
  const fs = 22;
  lctx.font = `900 ${fs}px "Impact","PingFang SC","Microsoft YaHei",sans-serif`;

  if(fmt==='v'){
    const step = fs*1.1;
    const startY = cy - step*(chars.length-1)/2;
    chars.forEach((c,i)=> lctx.fillText(c, cx, startY+i*step));
  } else if(fmt==='arc'){
    const R = 120;
    chars.forEach((c,i)=>{
      const t = (i-(chars.length-1)/2) * 0.3;
      const x = cx + Math.sin(t)*R;
      const y = cy - Math.cos(t)*R + R*0.3;
      lctx.save();
      lctx.translate(x,y);
      lctx.rotate(t);
      lctx.fillText(c,0,0);
      lctx.restore();
    });
  } else {
    const step = fs*1.05;
    const startX = cx - step*(chars.length-1)/2;
    chars.forEach((c,i)=> lctx.fillText(c, startX+i*step, cy));
  }
}

layoutCanvas.addEventListener('pointerdown',(e)=>{
  if(!$('#screen-layout').classList.contains('active')) return;
  if(!state.activeTag) return;
  const rect=layoutCanvas.getBoundingClientRect();
  const x=(e.clientX-rect.left)*(STAGE_W/rect.width);
  const y=(e.clientY-rect.top)*(STAGE_H/rect.height);
  const idx=Math.floor(y)*STAGE_W+Math.floor(x);
  const id=state.labels[idx];
  if(id===undefined||id<0) return;
  state.regionAssigned[id] = {
    text: state.activeTag.text,
    fmt: state.activeTag.fmt || 'auto',
    color: state.activeTag.color || '#1a1a1a',
  };
  state.activeTag.used = true;
  state.activeTag = null;
  renderLayoutTagLists();
  renderLayout();
});

function renderLayoutTagLists(){
  const used = new Set(Object.values(state.regionAssigned).map(a=>a.text));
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
        state.activeTag = p;
      };
      row.appendChild(el);
    });
    section.appendChild(row);
    box.appendChild(section);
  });
  $('#layout-tag-count').textContent = `${used.size}/20`;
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
  state.brushMode = !state.brushMode;
  $('#btn-brush').classList.toggle('active', state.brushMode);
  $('#btn-brush').lastChild.textContent = state.brushMode
    ? '✎ 画笔模式：开（点击拖动画线）'
    : '✎ 画笔模式：关（只点选区域）';
  canvas.classList.toggle('brush-mode', state.brushMode);
};
$('#btn-random-20').onclick=randomPick20;
$('#btn-clear-tags').onclick=()=>{ initPool(); renderTagPool(); };
$('#btn-hide-body').onclick=()=>{
  state.hideBody=!state.hideBody;
  $('#hide-body-state').textContent = state.hideBody?'已开启':'已关闭';
  renderLayout();
};
$('#btn-export-layout').onclick=()=>{
  const link=document.createElement('a');
  link.download='label-atelier.png';
  link.href=layoutCanvas.toDataURL('image/png');
  link.click();
};

// ============ Toast 提示 ============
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
  toastTimer=setTimeout(()=>{ el.style.opacity='0'; }, 2000);
}

// ============ 启动 ============
renderPickGrids();
initPool();
renderTagPool();
