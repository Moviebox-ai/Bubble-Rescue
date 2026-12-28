import { BOARD_LEFT, BOARD_RIGHT, BOARD_TOP, LAUNCHER_X, LAUNCHER_Y } from './constants';
import type { BossAbilityProfile } from './boss-system';

export type BossAbilityEffect = BossAbilityProfile['effect'];

export interface ActiveBossAbilityVfx {
  id: number;
  effect: BossAbilityEffect;
  title: string;
  bossX: number;
  bossY: number;
  accentHex: string;
  secondaryHex: string;
  age: number;
  duration: number;
  isSpecial: boolean;
  phase: 1 | 2 | 3;
  seed: number;
}

export interface BossAbilityTelegraph {
  effect: BossAbilityEffect;
  bossX: number;
  bossY: number;
  accentHex: string;
  /** 0 = telegraph just began, 1 = attack releasing right now */
  progress: number;
  isSpecial: boolean;
  time: number;
}

const ABILITY_SECONDARY_COLOR: Record<BossAbilityEffect, string> = {
  burst: '#FFE66D',
  fan: '#FDE047',
  chain: '#E0F2FE',
  rain: '#D9F99D',
  freeze: '#FFFFFF',
  portal: '#F0ABFC',
  sweep: '#A5F3FC',
  slam: '#FDE68A',
  pulse: '#FCD34D',
  orbit: '#38BDF8',
};

const ABILITY_DURATION: Record<BossAbilityEffect, number> = {
  burst: 0.95,
  fan: 0.9,
  chain: 0.85,
  rain: 1.05,
  freeze: 0.95,
  portal: 1.05,
  sweep: 0.9,
  slam: 0.92,
  pulse: 0.95,
  orbit: 1.15,
};

/** Create a deterministic, self-contained ability VFX instance for a boss attack cast. */
export function createBossAbilityVfx(params: {
  id: number;
  effect: BossAbilityEffect;
  title: string;
  bossX: number;
  bossY: number;
  accentHex: string;
  isSpecial: boolean;
  phase: 1 | 2 | 3;
  seed?: number;
}): ActiveBossAbilityVfx {
  const baseDuration = ABILITY_DURATION[params.effect] ?? 0.92;
  const duration = params.isSpecial ? baseDuration + 0.18 : baseDuration;
  return {
    id: params.id,
    effect: params.effect,
    title: params.title,
    bossX: params.bossX,
    bossY: params.bossY,
    accentHex: params.accentHex || '#FFE66D',
    secondaryHex: ABILITY_SECONDARY_COLOR[params.effect] ?? '#FFFFFF',
    age: 0,
    duration,
    isSpecial: params.isSpecial,
    phase: params.phase,
    seed: params.seed ?? params.id * 17.31,
  };
}

/** Deterministic pseudo-random helper in [0, 1). */
function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Draw anticipation / charge-up telegraph effects BEFORE a boss unleashes its signature ability.
 * Gives players clear, exciting visual feedback that a real attack is building up.
 */
export function drawBossAbilityTelegraph(
  ctx: CanvasRenderingContext2D,
  telegraph: BossAbilityTelegraph
): void {
  const p = Math.max(0, Math.min(1, telegraph.progress));
  const ease = p * p;
  const { bossX, bossY, accentHex, effect, isSpecial, time } = telegraph;
  const secondary = ABILITY_SECONDARY_COLOR[effect] ?? '#FFFFFF';

  ctx.save();

  // 1. Directional danger corridor / landing zone preview tailored to each ability
  ctx.save();
  if (effect === 'fan') {
    const spread = 128 + (isSpecial ? 42 : 0);
    const coneGrad = ctx.createLinearGradient(bossX, bossY, bossX, LAUNCHER_Y - 12);
    coneGrad.addColorStop(0, `rgba(249, 115, 22, ${0.14 + ease * 0.24})`);
    coneGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(bossX - 28, bossY + 18);
    ctx.lineTo(bossX + 28, bossY + 18);
    ctx.lineTo(bossX + spread, LAUNCHER_Y - 12);
    ctx.lineTo(bossX - spread, LAUNCHER_Y - 12);
    ctx.closePath();
    ctx.fill();
  } else if (effect === 'freeze' || effect === 'slam') {
    const laneW = effect === 'slam' ? 150 : 76;
    const laneGrad = ctx.createLinearGradient(bossX, bossY, bossX, LAUNCHER_Y);
    laneGrad.addColorStop(0, effect === 'freeze' ? `rgba(125,211,252,${0.18 + ease * 0.22})` : `rgba(245,158,11,${0.18 + ease * 0.22})`);
    laneGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = laneGrad;
    ctx.fillRect(bossX - laneW / 2, bossY + 10, laneW, LAUNCHER_Y - bossY);
  } else if (effect === 'chain') {
    ctx.strokeStyle = secondary;
    ctx.globalAlpha = 0.35 + ease * 0.5;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -time * 90;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(bossX + side * 66, bossY - 14);
      ctx.lineTo(bossX + side * 120, LAUNCHER_Y - 90);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  } else if (effect === 'sweep') {
    ctx.strokeStyle = secondary;
    ctx.globalAlpha = 0.25 + ease * 0.45;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -time * 70;
    ctx.beginPath();
    ctx.arc(bossX, bossY + 60, 155 + Math.sin(time * 12) * 5, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // 2. Converging energy core ring shrinking inward toward boss center
  const ringR = 138 * (1 - ease * 0.78) + 22;
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = isSpecial ? '#FFE66D' : accentHex;
  ctx.globalAlpha = 0.35 + ease * 0.55;
  ctx.lineWidth = 3 + ease * 4;
  ctx.beginPath();
  ctx.arc(bossX, bossY + 8, ringR, 0, Math.PI * 2);
  ctx.stroke();

  // 3. Inward-pulling energy motes streaming into the boss core
  const moteCount = isSpecial ? 10 : 7;
  for (let i = 0; i < moteCount; i++) {
    const a = (i / moteCount) * Math.PI * 2 + time * 3.8;
    const dist = ringR * (0.45 + 0.65 * ((1 - p + i * 0.17) % 1));
    const mx = bossX + Math.cos(a) * dist;
    const my = bossY + 8 + Math.sin(a) * dist;
    const g = ctx.createRadialGradient(mx, my, 1, mx, my, 9 + ease * 4);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.5, secondary);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, 9 + ease * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Blazing central charge orb right at the boss hands / chest
  const coreR = 12 + ease * (isSpecial ? 32 : 24) + Math.sin(time * 28) * 3.5;
  const coreGrad = ctx.createRadialGradient(bossX, bossY + 14, 2, bossX, bossY + 14, coreR);
  coreGrad.addColorStop(0, '#FFFFFF');
  coreGrad.addColorStop(0.45, secondary);
  coreGrad.addColorStop(0.8, accentHex);
  coreGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = coreGrad;
  ctx.globalAlpha = 0.55 + ease * 0.45;
  ctx.beginPath();
  ctx.arc(bossX, bossY + 14, coreR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw each boss's signature multi-layered real attack VFX right on top of the arena.
 */
export function drawBossAbilityVfx(
  ctx: CanvasRenderingContext2D,
  vfx: ActiveBossAbilityVfx
): void {
  const t = Math.max(0, Math.min(1, vfx.age / Math.max(0.01, vfx.duration)));
  const fade = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.86);
  const { bossX, bossY, accentHex, secondaryHex, isSpecial, seed } = vfx;

  ctx.save();

  switch (vfx.effect) {
    case 'burst': {
      // Bubble King: Concentric iridescent rainbow shockwaves + sparkling crown rays
      const rainbow = ['#FF4D79', '#FFBE0B', '#38BDF8', '#A855F7', '#26CE67'];
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const localT = Math.max(0, Math.min(1, t * 1.25 - i * 0.12));
        if (localT <= 0) continue;
        const r = 28 + localT * (isSpecial ? 270 : 225);
        ctx.strokeStyle = rainbow[i % rainbow.length];
        ctx.globalAlpha = (1 - localT) * 0.88;
        ctx.lineWidth = Math.max(2, (1 - localT) * 14);
        ctx.beginPath();
        ctx.arc(bossX, bossY, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      const rayCount = isSpecial ? 12 : 8;
      for (let i = 0; i < rayCount; i++) {
        const ang = (i / rayCount) * Math.PI * 2 + t * 0.9;
        const r1 = 36 + t * 90;
        const r2 = r1 + 52 + (isSpecial ? 24 : 0);
        ctx.strokeStyle = rainbow[i % rainbow.length];
        ctx.globalAlpha = fade * 0.8;
        ctx.lineWidth = 4 * fade + 1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bossX + Math.cos(ang) * r1, bossY + Math.sin(ang) * r1);
        ctx.lineTo(bossX + Math.cos(ang) * r2, bossY + Math.sin(ang) * r2);
        ctx.stroke();
      }
      break;
    }

    case 'fan': {
      // Emberjaw: 5-stream roaring molten flame cone shooting toward the launcher
      const streams = isSpecial ? 7 : 5;
      const reach = (LAUNCHER_Y - bossY - 6) * Math.min(1, t * 2.1);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < streams; i++) {
        const frac = streams > 1 ? i / (streams - 1) - 0.5 : 0;
        const baseAng = Math.PI / 2 + frac * (isSpecial ? 1.15 : 0.88);
        const sway = Math.sin(vfx.age * 26 + i * 1.9 + seed) * 14;
        const endX = bossX + Math.cos(baseAng) * reach + sway * t;
        const endY = bossY + 20 + Math.sin(baseAng) * reach;

        const g = ctx.createLinearGradient(bossX, bossY + 14, endX, endY);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.25, '#FEF08A');
        g.addColorStop(0.65, '#F97316');
        g.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.strokeStyle = g;
        ctx.lineCap = 'round';
        ctx.globalAlpha = fade * 0.92;
        ctx.lineWidth = (isSpecial ? 28 : 22) * (1 - t * 0.55);
        ctx.beginPath();
        ctx.moveTo(bossX, bossY + 16);
        ctx.quadraticCurveTo(
          (bossX + endX) * 0.5 - sway * 0.6,
          (bossY + endY) * 0.5,
          endX,
          endY
        );
        ctx.stroke();

        // Bright incandescent inner core jet
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 7 * fade + 1.5;
        ctx.stroke();
      }
      break;
    }

    case 'chain': {
      // Voltix: Jagged multi-branch electric arcs firing from both shoulder pylons
      ctx.globalCompositeOperation = 'lighter';
      const bolts = isSpecial ? 4 : 2;
      for (let b = 0; b < bolts; b++) {
        const side = b % 2 === 0 ? -1 : 1;
        const startX = bossX + side * 66;
        const startY = bossY - 12;
        const targetX =
          b < 2
            ? bossX + side * (86 + (b === 0 ? 18 : 28))
            : bossX + (b === 2 ? -24 : 28);
        const targetY = Math.min(LAUNCHER_Y - 24, bossY + 305 + (b % 2) * 32);

        const segs = 10;
        const buildPath = () => {
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          for (let s = 1; s < segs; s++) {
            const frac = s / segs;
            const jitter =
              (hash01(seed + b * 41 + s * 7 + Math.floor(vfx.age * 36)) - 0.5) * 46;
            const px = startX + (targetX - startX) * frac + jitter * Math.sin(frac * Math.PI);
            const py = startY + (targetY - startY) * frac;
            ctx.lineTo(px, py);
          }
          ctx.lineTo(targetX, targetY);
        };

        // Outer electric cyan glow
        ctx.strokeStyle = '#22D3EE';
        ctx.globalAlpha = fade * 0.72;
        ctx.lineWidth = 11 * fade + 2;
        ctx.lineJoin = 'round';
        buildPath();
        ctx.stroke();

        // Crisp white-hot core bolt
        ctx.strokeStyle = '#FFFFFF';
        ctx.globalAlpha = fade;
        ctx.lineWidth = 3.6 * fade + 1;
        buildPath();
        ctx.stroke();

        // Ground strike flare ring
        const flareR = 16 + t * 52;
        ctx.strokeStyle = '#67E8F9';
        ctx.globalAlpha = (1 - t) * 0.85;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(targetX, targetY, flareR, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'rain': {
      // Glopzilla: Lobbed toxic neon-green & purple slime globs splattering downward
      const drops = isSpecial ? 8 : 6;
      for (let i = 0; i < drops; i++) {
        const delay = i * 0.065;
        const lt = Math.max(0, Math.min(1, (t - delay) / 0.65));
        if (lt <= 0) continue;
        const targetX =
          BOARD_LEFT + 44 + ((BOARD_RIGHT - BOARD_LEFT - 88) * (i + 0.5)) / drops +
          Math.sin(seed + i * 3.1) * 18;
        const targetY = Math.min(LAUNCHER_Y - 10, bossY + 195 + hash01(seed + i * 11) * 110);
        const cx = bossX + (targetX - bossX) * lt;
        const arcLift = Math.sin(lt * Math.PI) * -68;
        const cy = bossY + 18 + (targetY - bossY - 18) * (lt * lt) + arcLift;
        const isPurple = i % 3 === 0;
        const colMain = isPurple ? '#A855F7' : '#84CC16';
        const colHi = isPurple ? '#E9D5FF' : '#ECFCCB';

        if (lt < 0.92) {
          // Motion-stretched slime glob in flight
          ctx.save();
          ctx.globalAlpha = 0.92;
          ctx.translate(cx, cy);
          const ang = Math.atan2(targetY - bossY, targetX - bossX);
          ctx.rotate(ang);
          ctx.fillStyle = colMain;
          ctx.strokeStyle = colHi;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          // Splattering puddle ring on impact
          const sp = (lt - 0.92) / 0.08;
          ctx.save();
          ctx.globalAlpha = (1 - sp * 0.4) * fade;
          ctx.fillStyle = colMain;
          ctx.strokeStyle = colHi;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(targetX, targetY, 22 + sp * 28, 9 + sp * 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'freeze': {
      // Cryonix: Piercing crystalline glacial ice lance & expanding frost nova rings
      const lanceLen = (LAUNCHER_Y - bossY) * Math.min(1, t * 2.6);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beamGrad = ctx.createLinearGradient(bossX - 42, 0, bossX + 42, 0);
      beamGrad.addColorStop(0, 'rgba(125,211,252,0)');
      beamGrad.addColorStop(0.5, `rgba(224,242,254,${fade * 0.9})`);
      beamGrad.addColorStop(1, 'rgba(125,211,252,0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(bossX - 42, bossY + 12, 84, lanceLen);

      // Sharp faceted central ice spear
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = fade * 0.95;
      ctx.beginPath();
      ctx.moveTo(bossX, bossY + 14 + lanceLen);
      ctx.lineTo(bossX - 18, bossY + 18 + lanceLen * 0.72);
      ctx.lineTo(bossX - 9, bossY + 12);
      ctx.lineTo(bossX + 9, bossY + 12);
      ctx.lineTo(bossX + 18, bossY + 18 + lanceLen * 0.72);
      ctx.closePath();
      ctx.fill();

      // Fanning crystal ice shards on both sides
      const shards = isSpecial ? 8 : 6;
      for (let i = 0; i < shards; i++) {
        const ang = Math.PI * 0.12 + (i / (shards - 1)) * Math.PI * 0.76;
        const dist = 30 + t * 210;
        const sx = bossX + Math.cos(ang) * dist;
        const sy = bossY + 16 + Math.sin(ang) * dist * 0.95;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang);
        ctx.fillStyle = '#BAE6FD';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = fade * 0.9;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(0, 7);
        ctx.lineTo(-10, 0);
        ctx.lineTo(0, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    case 'portal': {
      // Voidmancer: Swirling dark-violet dimensional rift tearing open in front of the boss
      const ry = bossY + 46;
      const openScale = t < 0.25 ? t / 0.25 : t > 0.78 ? (1 - t) / 0.22 : 1;
      const rx = (isSpecial ? 148 : 118) * openScale;
      const ryRad = (isSpecial ? 62 : 48) * openScale;

      ctx.save();
      ctx.translate(bossX, ry);
      // Dark singularity core
      const hole = ctx.createRadialGradient(0, 0, 6, 0, 0, rx);
      hole.addColorStop(0, `rgba(12, 4, 28, ${fade * 0.95})`);
      hole.addColorStop(0.55, `rgba(126, 34, 206, ${fade * 0.72})`);
      hole.addColorStop(0.85, `rgba(232, 121, 249, ${fade * 0.85})`);
      hole.addColorStop(1, 'rgba(232, 121, 249, 0)');
      ctx.fillStyle = hole;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.15, ryRad * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Counter-rotating rune vortex arcs
      for (let ring = 0; ring < 3; ring++) {
        ctx.strokeStyle = ring === 1 ? '#F0ABFC' : '#C084FC';
        ctx.lineWidth = 3.5 - ring * 0.6;
        ctx.globalAlpha = fade * (0.9 - ring * 0.2);
        ctx.setLineDash([18, 12]);
        ctx.lineDashOffset = (ring % 2 === 0 ? 1 : -1) * vfx.age * 160;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * (0.45 + ring * 0.28), ryRad * (0.45 + ring * 0.28), ring * 0.14, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
      break;
    }

    case 'sweep': {
      // Tentaclaw: Sweeping crescent aqua tidal slash across the arena
      const sweepAng = Math.PI * 0.95 - t * Math.PI * 0.9;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let w = 0; w < 3; w++) {
        const rad = 118 + w * 28 + t * 88;
        ctx.strokeStyle = w === 0 ? '#E0F2FE' : w === 1 ? '#22D3EE' : '#8B5CF6';
        ctx.globalAlpha = fade * (0.92 - w * 0.22);
        ctx.lineWidth = Math.max(3, (16 - w * 3) * fade);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(bossX, bossY + 34, rad, Math.max(0.1, sweepAng - 0.85), Math.min(Math.PI - 0.1, sweepAng + 0.85));
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'slam': {
      // Gravok: Seismic amber gravity pillar slam + horizontal shockwave bands + stone shards
      const dropY = bossY + 12 + Math.min(1, t * 2.2) * (LAUNCHER_Y - bossY - 26);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pillarGrad = ctx.createLinearGradient(bossX - 78, 0, bossX + 78, 0);
      pillarGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
      pillarGrad.addColorStop(0.5, `rgba(253, 224, 71, ${fade * 0.55})`);
      pillarGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = pillarGrad;
      ctx.fillRect(bossX - 78, BOARD_TOP + 20, 156, dropY - BOARD_TOP);

      // Wide elliptical seismic ground wave expanding horizontally
      const shockW = 48 + t * 240;
      const shockH = 14 + t * 42;
      ctx.strokeStyle = '#F59E0B';
      ctx.globalAlpha = (1 - t) * 0.95;
      ctx.lineWidth = Math.max(3, (1 - t) * 18);
      ctx.beginPath();
      ctx.ellipse(bossX, dropY, shockW, shockH, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = Math.max(2, (1 - t) * 6);
      ctx.beginPath();
      ctx.ellipse(bossX, dropY, shockW * 0.72, shockH * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Chunky tumbling rock fragments bursting sideways
      for (let i = 0; i < 6; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        const rx = bossX + dir * (28 + t * (120 + i * 18));
        const ry = dropY - Math.sin(t * Math.PI) * (58 + i * 10);
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(t * 7 * dir + i);
        ctx.globalAlpha = fade;
        ctx.fillStyle = '#57534E';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.fillRect(-7, -7, 14, 14);
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.restore();
      }
      break;
    }

    case 'pulse': {
      // Pyrocore: Triple crimson-gold supernova waves + blazing 8-point reactor cross flare
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let ring = 0; ring < 3; ring++) {
        const lt = Math.max(0, Math.min(1, t * 1.2 - ring * 0.14));
        if (lt <= 0) continue;
        const rad = 24 + lt * (isSpecial ? 290 : 235);
        ctx.strokeStyle = ring === 0 ? '#FEF08A' : ring === 1 ? '#EF4444' : '#F97316';
        ctx.globalAlpha = (1 - lt) * 0.92;
        ctx.lineWidth = Math.max(2.5, (1 - lt) * 16);
        ctx.beginPath();
        ctx.arc(bossX, bossY + 6, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      const spikes = 8;
      ctx.translate(bossX, bossY + 6);
      ctx.rotate(t * 0.9);
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        const len = 54 + t * (isSpecial ? 190 : 145);
        const sg = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
        sg.addColorStop(0, '#FFFFFF');
        sg.addColorStop(0.45, '#FCD34D');
        sg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.strokeStyle = sg;
        ctx.globalAlpha = fade * 0.85;
        ctx.lineWidth = 8 * fade + 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'orbit': {
      // Nebulord: Spiraling galactic rainbow comet ribbons sweeping the arena
      const colors = ['#38BDF8', '#E879F9', '#FACC15', '#34D399', '#818CF8'];
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < colors.length; i++) {
        const startA = (i / colors.length) * Math.PI * 2 + t * 5.2;
        const rad = 42 + t * (isSpecial ? 245 : 205);
        ctx.strokeStyle = colors[i];
        ctx.globalAlpha = fade * 0.9;
        ctx.lineWidth = (isSpecial ? 10 : 7) * fade + 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(bossX, bossY + 6, rad, startA, startA + 1.15);
        ctx.stroke();

        // Bright comet head star
        const hx = bossX + Math.cos(startA + 1.15) * rad;
        const hy = bossY + 6 + Math.sin(startA + 1.15) * rad;
        const hg = ctx.createRadialGradient(hx, hy, 1, hx, hy, 18);
        hg.addColorStop(0, '#FFFFFF');
        hg.addColorStop(0.5, colors[i]);
        hg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, hy, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }
  }

  // Soft accent flash halo centered on boss during the first beat of every cast
  if (t < 0.32) {
    const f = 1 - t / 0.32;
    ctx.globalCompositeOperation = 'lighter';
    const flash = ctx.createRadialGradient(bossX, bossY + 8, 8, bossX, bossY + 8, 175);
    flash.addColorStop(0, `rgba(255, 255, 255, ${f * 0.72})`);
    flash.addColorStop(0.45, accentHex);
    flash.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = f * 0.55;
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.arc(bossX, bossY + 8, 175, 0, Math.PI * 2);
    ctx.fill();
  }

  // Keep secondary color used cleanly for custom subtle ring glint
  ctx.strokeStyle = secondaryHex;
  ctx.globalAlpha = fade * 0.25;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(bossX, bossY + 8, 48 + t * 90, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}
