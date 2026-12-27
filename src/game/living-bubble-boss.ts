import type { BossPersonality } from './boss-animation';
import type { BossAnimationSnapshot } from './boss-animation';

type Palette = readonly [string, string, string];
const palettes: Record<BossPersonality, Palette> = {
  bubble_king: ['#E9B5FF', '#A33BFA', '#4C168E'],
  emberjaw: ['#FFE2A1', '#F65A30', '#8C1838'],
  voltix: ['#D5FFFF', '#20C8F5', '#1454A0'],
  glopzilla: ['#E6FF9C', '#7DDA38', '#236849'],
  cryonix: ['#F0FDFF', '#75D9FF', '#3862B0'],
  voidmancer: ['#F9B9FF', '#C14BE9', '#572083'],
  tentaclaw: ['#C0FFF3', '#23C5BD', '#21669B'],
  gravok: ['#FFF0B0', '#E5A238', '#865335'],
  pyrocore: ['#FFD08C', '#F13D54', '#781E51'],
  nebulord: ['#E7C5FF', '#7859FF', '#272A86'],
  kraken: ['#C0FFF3', '#23C5BD', '#21669B'],
  colossus: ['#F0FDFF', '#75D9FF', '#3862B0'],
  gummy: ['#FFC9ED', '#F76DB5', '#A33285'],
  sentinel: ['#E7C5FF', '#7859FF', '#272A86'],
};

function orb(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, p: Palette): void {
  const g = ctx.createRadialGradient(x-r*.38, y-r*.42, r*.03, x+r*.15, y+r*.2, r*1.15);
  g.addColorStop(0, '#FFFFFF'); g.addColorStop(.2, p[0]); g.addColorStop(.53, p[1]); g.addColorStop(1, p[2]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = p[0]; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.beginPath();
  ctx.ellipse(x-r*.34,y-r*.48,r*.27,r*.13,-.55,0,Math.PI*2); ctx.fill();
}

function crest(ctx: CanvasRenderingContext2D, id: BossPersonality, p: Palette): void {
  const crown = id === 'bubble_king' || id === 'gummy';
  const ice = id === 'cryonix' || id === 'colossus';
  const tentacles = id === 'tentaclaw' || id === 'kraken';
  const horns = id === 'emberjaw' || id === 'pyrocore' || id === 'gravok';
  if (crown) {
    ctx.fillStyle = '#FFC94C'; ctx.strokeStyle = '#A45A17'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-34,-78); ctx.lineTo(-41,-104); ctx.lineTo(-18,-93);
    ctx.lineTo(0,-114); ctx.lineTo(18,-93); ctx.lineTo(41,-104); ctx.lineTo(34,-78); ctx.closePath(); ctx.fill(); ctx.stroke();
    orb(ctx,0,-91,8,['#FFDFEC','#F43F76','#A31146']);
  } else if (ice) {
    for (let i=-1;i<=1;i++) {
      const x=i*24; ctx.fillStyle=p[0]; ctx.beginPath(); ctx.moveTo(x-13,-72);
      ctx.lineTo(x,-111+Math.abs(i)*10); ctx.lineTo(x+13,-72); ctx.closePath(); ctx.fill();
    }
  } else if (tentacles) {
    for (let i=-1;i<=1;i++) orb(ctx,i*23,-82+Math.abs(i)*7,14,p);
  } else if (horns) {
    for (const side of [-1,1]) {
      ctx.save(); ctx.scale(side,1); ctx.fillStyle=p[0]; ctx.beginPath();
      ctx.moveTo(38,-70); ctx.quadraticCurveTo(68,-84,55,-109);
      ctx.quadraticCurveTo(91,-89,64,-56); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  } else {
    for (let i=-1;i<=1;i++) orb(ctx,i*23,-81+Math.abs(i)*5,15,p);
  }
}


function drawUniqueBody(ctx: CanvasRenderingContext2D, id: BossPersonality, p: Palette, t: number): void {
  const path = (fill: string, points: Array<[number, number]>) => {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (let i=1;i<points.length;i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath(); ctx.fill();
  };
  switch (id) {
    case 'bubble_king':
      // Broad royal jelly silhouette with a lower mantle and crystal shoulder beads.
      orb(ctx, 0, 3, 83, p); orb(ctx, 0, 54, 61, p);
      for (const side of [-1,1]) { orb(ctx, side*68, -30, 25, p); orb(ctx, side*55, 63, 13, ['#FFF0A6','#F7AD31','#A45A17']); }
      break;
    case 'emberjaw':
      // Angular obsidian plates and a furnace jaw.
      path('#301C27',[[-73,-38],[-45,-78],[-10,-66],[22,-88],[69,-42],[80,38],[45,77],[0,86],[-54,69],[-82,18]]);
      orb(ctx,0,-2,69,['#FFE2A1','#F65A30','#8C1838']);
      for(const side of [-1,1]) path('#211923',[[side*42,-49],[side*76,-92],[side*67,-30]]);
      ctx.fillStyle='#FFB52E'; ctx.beginPath(); ctx.ellipse(0,43,42,19,0,0,Math.PI*2); ctx.fill();
      break;
    case 'voltix':
      // Rectangular reactor chassis with shoulder coils.
      ctx.fillStyle='#244C78'; ctx.strokeStyle='#7DEBFF'; ctx.lineWidth=5;
      ctx.beginPath(); ctx.roundRect(-70,-66,140,135,24); ctx.fill(); ctx.stroke();
      orb(ctx,0,4,47,['#E8FFFF','#20C8F5','#1454A0']);
      for(const side of [-1,1]) { ctx.strokeStyle='#A5F3FC'; ctx.lineWidth=7; ctx.beginPath(); ctx.ellipse(side*78,-5,17,43,side*.2,0,Math.PI*2); ctx.stroke(); }
      break;
    case 'glopzilla':
      // Uneven goo silhouette with drips and soft lobes.
      orb(ctx,-24,8,66,p); orb(ctx,35,13,57,p); orb(ctx,0,-42,48,p);
      for(let i=0;i<5;i++){ const x=-48+i*24; ctx.fillStyle=p[1]; ctx.beginPath(); ctx.moveTo(x-8,48); ctx.quadraticCurveTo(x,82+Math.sin(t*3+i)*5,x+8,48); ctx.fill(); }
      break;
    case 'cryonix':
      // Faceted ice prism with sharp shoulders.
      path('#BDEFFF',[[-76,-24],[-48,-70],[-18,-55],[0,-91],[23,-53],[54,-73],[78,-19],[60,57],[0,84],[-62,54]]);
      path('#5BBDEB',[[-48,-22],[0,-70],[52,-22],[28,52],[-28,52]]);
      path('#E8FCFF',[[-8,-50],[0,-79],[12,-48],[0,25]]);
      break;
    case 'voidmancer':
      // Tapered floating cloak around a dark orb core.
      ctx.fillStyle='#32104F'; ctx.beginPath(); ctx.moveTo(0,-82); ctx.bezierCurveTo(83,-56,74,45,38,72); ctx.lineTo(0,55); ctx.lineTo(-38,72); ctx.bezierCurveTo(-74,45,-83,-56,0,-82); ctx.fill();
      orb(ctx,0,-3,53,['#F9B9FF','#C14BE9','#29103F']);
      ctx.strokeStyle='#F0ABFC'; ctx.lineWidth=5; ctx.beginPath(); ctx.ellipse(0,0,75,32,t*.3,0,Math.PI*2); ctx.stroke();
      break;
    case 'tentaclaw':
      // Distinct central mantle with six independently waving tentacles.
      for(let i=0;i<6;i++){ const a=i*Math.PI/3+t*.18; const x=Math.cos(a)*78,y=Math.sin(a)*68; ctx.strokeStyle=p[1]; ctx.lineWidth=17; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(Math.cos(a)*35,Math.sin(a)*30); ctx.quadraticCurveTo(x+Math.sin(t+i)*13,y-20,x,y); ctx.stroke(); }
      orb(ctx,0,-3,59,p); orb(ctx,0,43,31,['#C0FFF3','#23C5BD','#21669B']);
      break;
    case 'gravok':
      // Segmented monolith made of floating rock plates.
      path('#625047',[[-65,-55],[-23,-75],[20,-68],[67,-35],[75,34],[32,77],[-38,69],[-76,20]]);
      for(const [x,y,r] of [[-47,-40,24],[43,-35,26],[-48,39,22],[48,40,24]] as number[][]) orb(ctx,x,y,r,['#FFF0B0','#E5A238','#865335']);
      orb(ctx,0,0,31,['#FFF8D0','#F59E0B','#7C2D12']);
      break;
    case 'pyrocore':
      // Obsidian shell with a visible molten reactor.
      path('#211B2B',[[-70,-45],[-35,-82],[0,-60],[36,-83],[73,-38],[62,48],[24,80],[-34,78],[-72,35]]);
      orb(ctx,0,4,51,['#FFF0A0','#F13D54','#781E51']);
      for(let i=0;i<8;i++){ const a=i*Math.PI/4; orb(ctx,Math.cos(a)*78,Math.sin(a)*67,8,['#FFE5A5','#F97316','#991B1B']); }
      break;
    case 'nebulord':
      // Cosmic orb surrounded by three tilted orbital rings.
      orb(ctx,0,0,68,['#E7C5FF','#7859FF','#272A86']);
      for(let i=0;i<3;i++){ ctx.save(); ctx.rotate(t*.22+i*Math.PI/3); ctx.strokeStyle=['#F0ABFC','#38BDF8','#FDE68A'][i]; ctx.lineWidth=5; ctx.beginPath(); ctx.ellipse(0,0,99,34,0,0,Math.PI*2); ctx.stroke(); ctx.restore(); }
      break;
    default: orb(ctx,0,0,82,p);
  }
}

/** Procedural, articulated bubble creature. Coordinates are normalized to a 286px sprite. */
export function drawLivingBubbleBoss(
  ctx: CanvasRenderingContext2D, id: BossPersonality, size: number,
  time: number, snap?: BossAnimationSnapshot, gaze?: { x: number; y: number }
): void {
  const p = palettes[id];
  const t = snap?.idleTime ?? time;
  const state = snap?.state ?? 'IDLE';
  const attack = state === 'ATTACK' || state === 'SPECIAL_ATTACK';
  const hit = state === 'HIT' || state === 'HEAVY_HIT' || state === 'CRITICAL_HIT';
  const dead = state === 'DEATH';
  const wave = Math.sin(t*3.4);
  const lift = attack ? Math.sin(Math.min(1,(snap?.stateTime ?? 0)*2)*Math.PI*.5) : 0;
  ctx.save(); ctx.scale(size/286,size/286);
  // Small satellite bubbles, independently orbiting the jelly body.
  for (let i=0;i<6;i++) {
    const a=t*.8+i*Math.PI/3;
    orb(ctx,Math.cos(a)*116,Math.sin(a)*91,7+(i%3)*2,p);
  }
  // Feet and articulated arms are drawn behind the body.
  for (const side of [-1,1]) {
    ctx.save(); ctx.scale(side,1);
    orb(ctx,42,89+Math.sin(t*4+side)*3,24,p);
    const handX=99+Math.sin(t*3+side)*5-lift*9;
    const handY=34+Math.sin(t*3.8+side)*10-lift*80;
    orb(ctx,78,18-lift*24,28,p);
    orb(ctx,handX,handY,32,p);
    for(let j=0;j<3;j++) orb(ctx,handX-13+j*13,handY-14,9,p);
    ctx.restore();
  }
  ctx.save(); ctx.scale(1+wave*.025,1-wave*.025);
  drawUniqueBody(ctx,id,p,t);
  // Translucent-looking inner bubbles and rim reflections.
  for(let i=0;i<5;i++) {
    const a=i*2.4+t*.55;
    const x=Math.cos(a)*(22+i*5), y=35+Math.sin(a)*15;
    ctx.save(); ctx.globalAlpha*=.65;
    orb(ctx,x,y,9+(i%3)*3, i%2 ? ['#FFF0A6','#F7AD31','#B75131'] : ['#C9FFFF','#40D8F3','#2472B9']);
    ctx.restore();
  }
  crest(ctx,id,p);
  const gx=gaze ? Math.max(-6,Math.min(6,gaze.x*6)) : 0;
  const gy=gaze ? Math.max(-4,Math.min(4,gaze.y*4)) : 0;
  const blink = !attack && !hit && (t%3.6)>3.48;
  for (const side of [-1,1]) {
    ctx.save(); ctx.translate(side*32,-22);
    ctx.scale(side,blink?.12:1);
    ctx.fillStyle='#FFF5DA'; ctx.beginPath(); ctx.ellipse(0,0,24,27,-.16,0,Math.PI*2); ctx.fill();
    orb(ctx,gx*side,gy+2,15,['#FFF7C5','#FF7039','#9B183E']);
    ctx.fillStyle='#2B1639'; ctx.beginPath(); ctx.ellipse(gx*side,gy+3,6,10,0,0,Math.PI*2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle=p[2]; ctx.lineWidth=9; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(side*12,-44); ctx.lineTo(side*53,-56); ctx.stroke();
  }
  ctx.fillStyle='#351330'; ctx.beginPath(); ctx.moveTo(-40,13);
  ctx.quadraticCurveTo(0,attack?72:48,40,13); ctx.quadraticCurveTo(0,30,-40,13); ctx.fill();
  ctx.fillStyle='#FFF6D8';
  for(const x of [-28,0,28]) { ctx.beginPath(); ctx.moveTo(x-8,20); ctx.lineTo(x+8,20); ctx.lineTo(x,34); ctx.closePath(); ctx.fill(); }
  if(hit) { ctx.strokeStyle='#FF6680'; ctx.lineWidth=5; ctx.beginPath(); ctx.arc(0,0,89,0,Math.PI*2); ctx.stroke(); }
  if(attack && !dead) orb(ctx,0,74,19+Math.sin(t*16)*4,['#FCE7FF','#D946EF','#7130AE']);
  ctx.restore(); ctx.restore();
}
