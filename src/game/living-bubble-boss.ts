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

// Distinct silhouettes and signature appendages for each boss family.
const silhouettes: Record<BossPersonality, readonly [number, number, number]> = {
  bubble_king: [1,1,0], emberjaw: [1.12,.83,1], voltix: [.83,1.08,2],
  glopzilla: [1.15,.88,3], cryonix: [.9,1.06,4], voidmancer: [.82,1.12,5],
  tentaclaw: [1.04,.85,6], gravok: [1.12,.96,7], pyrocore: [.92,1.06,8],
  nebulord: [.88,1.1,9], kraken: [1.04,.85,6], colossus: [1.12,.96,7],
  gummy: [1.15,.88,3], sentinel: [.95,1.05,7],
};

function signature(ctx: CanvasRenderingContext2D, kind: number, t: number, p: Palette): void {
  ctx.save();
  if (kind === 2 || kind === 8) {
    for (const side of [-1,1]) {
      ctx.save(); ctx.scale(side,1);
      ctx.fillStyle=p[0]; ctx.beginPath(); ctx.moveTo(68,-35);
      ctx.lineTo(110,-72); ctx.lineTo(96,-28); ctx.lineTo(123,-35);
      ctx.lineTo(79,2); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  } else if (kind === 5 || kind === 9) {
    ctx.strokeStyle=p[0]; ctx.lineWidth=4;
    ctx.beginPath(); ctx.ellipse(0,0,111,46,-.28,0,Math.PI*2); ctx.stroke();
    orb(ctx,105,-32,12,p);
  } else if (kind === 6) {
    for (let i=-2;i<=2;i++) {
      const x=i*31, y=106+Math.sin(t*4+i)*9;
      ctx.strokeStyle=p[1]; ctx.lineWidth=17; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(x*.8,60); ctx.quadraticCurveTo(x+18,y,x,y); ctx.stroke();
      orb(ctx,x,y,10,p);
    }
  } else if (kind === 7) {
    for (const side of [-1,1]) {
      ctx.save(); ctx.scale(side,1); ctx.fillStyle=p[2]; ctx.strokeStyle=p[0]; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(58,-54); ctx.lineTo(95,-48); ctx.lineTo(105,-12);
      ctx.lineTo(75,0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  } else if (kind === 3) {
    for (let i=-2;i<=2;i++) orb(ctx,i*30,69+Math.sin(t*3+i)*7,22,p);
  } else if (kind === 1 || kind === 4) {
    for (const side of [-1,1]) {
      ctx.save(); ctx.scale(side,1); ctx.fillStyle=p[0];
      ctx.beginPath(); ctx.moveTo(67,-45); ctx.lineTo(99,-83); ctx.lineTo(91,-35);
      ctx.lineTo(108,-51); ctx.lineTo(83,-15); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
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
  const [wide, tall, kind] = silhouettes[id];
  const wave = Math.sin(t*(kind === 2 ? 6 : kind === 7 ? 1.8 : 3.4));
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
    const handX=99+Math.sin(t*(kind === 2 ? 6 : 3)+side)*5-lift*9+(kind === 7 ? 8 : 0);
    const handY=34+Math.sin(t*3.8+side)*10-lift*80;
    orb(ctx,78,18-lift*24,28,p);
    orb(ctx,handX,handY,kind === 7 ? 39 : kind === 2 ? 23 : 32,p);
    for(let j=0;j<3;j++) orb(ctx,handX-13+j*13,handY-14,9,p);
    ctx.restore();
  }
  ctx.save(); ctx.scale(wide*(1+wave*.025),tall*(1-wave*.025));
  signature(ctx,kind,t,p);
  orb(ctx,0,0,88,p);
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
