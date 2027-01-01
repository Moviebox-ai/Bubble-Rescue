import type { BossPersonalityId } from './boss-roster';
import type { BossPhase } from './boss-system';
import type { BubbleColor, FlyingProjectile, SpecialBubbleType } from './types';

export type BossDefenseKind =
  | 'deflect_dome'
  | 'lava_burn'
  | 'magnet_repel'
  | 'slime_bounce'
  | 'ice_mirror'
  | 'void_blink'
  | 'tentacle_parry'
  | 'gravity_bend'
  | 'plasma_absorb'
  | 'prism_reflect';

export interface BossDefenseProfile {
  personality: BossPersonalityId;
  kind: BossDefenseKind;
  name: string;
  labelOnTrigger: string;
  color: string;
  accentColor: string;
  /** Seconds before defense can trigger again (scaled down gently in higher phases). */
  baseCooldown: number;
  /** Activation distance ahead of the boss center (logical px). */
  triggerDistance: number;
  /** True when the defense continuously curves incoming shots mid-flight. */
  isContinuousField: boolean;
}

export interface ActiveBossDefenseVfx {
  id: number;
  kind: BossDefenseKind;
  bossX: number;
  bossY: number;
  impactX: number;
  impactY: number;
  color: string;
  accentColor: string;
  age: number;
  duration: number;
  side: -1 | 1;
}

export interface DefenseResolution {
  triggered: boolean;
  /** What happened to the projectile. */
  outcome: 'none' | 'deflected' | 'burned' | 'blunk' | 'absorbed' | 'pierced';
  popupText: string;
  popupColor: string;
  /** Optional new projectile velocity for deflection / mirror / slime bounce / parry. */
  newVx?: number;
  newVy?: number;
  /** Optional new boss X target for Voidmancer blink warp. */
  blinkTargetX?: number;
  /** Cooldown to assign after triggering. */
  nextCooldown: number;
  /** VFX duration for the triggered barrier animation. */
  vfxDuration: number;
}

export const BOSS_DEFENSE_PROFILES: Record<BossPersonalityId, BossDefenseProfile> = {
  bubble_king: {
    personality: 'bubble_king',
    kind: 'deflect_dome',
    name: 'Crown Dome',
    labelOnTrigger: 'DEFLECTED!',
    color: '#FDE047',
    accentColor: '#C084FC',
    baseCooldown: 3.85,
    triggerDistance: 136,
    isContinuousField: false,
  },
  emberjaw: {
    personality: 'emberjaw',
    kind: 'lava_burn',
    name: 'Lava Barrier',
    labelOnTrigger: 'BURNED!',
    color: '#F97316',
    accentColor: '#FEF08A',
    baseCooldown: 3.95,
    triggerDistance: 140,
    isContinuousField: false,
  },
  voltix: {
    personality: 'voltix',
    kind: 'magnet_repel',
    name: 'Repulsor Field',
    labelOnTrigger: 'REPELLED!',
    color: '#22D3EE',
    accentColor: '#E0F2FE',
    baseCooldown: 3.6,
    triggerDistance: 224,
    isContinuousField: true,
  },
  glopzilla: {
    personality: 'glopzilla',
    kind: 'slime_bounce',
    name: 'Slime Bounce',
    labelOnTrigger: 'BOING!',
    color: '#A3E635',
    accentColor: '#E9D5FF',
    baseCooldown: 3.7,
    triggerDistance: 138,
    isContinuousField: false,
  },
  cryonix: {
    personality: 'cryonix',
    kind: 'ice_mirror',
    name: 'Ice Mirror',
    labelOnTrigger: 'MIRRORED!',
    color: '#7DD3FC',
    accentColor: '#FFFFFF',
    baseCooldown: 3.85,
    triggerDistance: 142,
    isContinuousField: false,
  },
  voidmancer: {
    personality: 'voidmancer',
    kind: 'void_blink',
    name: 'Shadow Blink',
    labelOnTrigger: 'BLINK!',
    color: '#E879F9',
    accentColor: '#581C87',
    baseCooldown: 3.45,
    triggerDistance: 192,
    isContinuousField: false,
  },
  tentaclaw: {
    personality: 'tentaclaw',
    kind: 'tentacle_parry',
    name: 'Tentacle Parry',
    labelOnTrigger: 'SLAPPED!',
    color: '#06B6D4',
    accentColor: '#C084FC',
    baseCooldown: 3.5,
    triggerDistance: 152,
    isContinuousField: false,
  },
  gravok: {
    personality: 'gravok',
    kind: 'gravity_bend',
    name: 'Gravity Well',
    labelOnTrigger: 'PULLED!',
    color: '#F59E0B',
    accentColor: '#FDE68A',
    baseCooldown: 3.65,
    triggerDistance: 244,
    isContinuousField: true,
  },
  pyrocore: {
    personality: 'pyrocore',
    kind: 'plasma_absorb',
    name: 'Heat Shield',
    labelOnTrigger: 'BLOCKED!',
    color: '#EF4444',
    accentColor: '#FCD34D',
    baseCooldown: 3.75,
    triggerDistance: 132,
    isContinuousField: false,
  },
  nebulord: {
    personality: 'nebulord',
    kind: 'prism_reflect',
    name: 'Prism Mirror',
    labelOnTrigger: 'PRISM DEFLECT!',
    color: '#E879F9',
    accentColor: '#7DD3FC',
    baseCooldown: 3.35,
    triggerDistance: 142,
    isContinuousField: false,
  },
};

export function getBossDefenseProfile(personality?: BossPersonalityId | string): BossDefenseProfile {
  if (personality && personality in BOSS_DEFENSE_PROFILES) {
    return BOSS_DEFENSE_PROFILES[personality as BossPersonalityId];
  }
  return BOSS_DEFENSE_PROFILES.bubble_king;
}

/** Scale cooldown slightly faster in higher boss phases while staying fair and readable. */
export function getBossDefenseCooldown(profile: BossDefenseProfile, phase: BossPhase): number {
  const phaseMult = phase === 3 ? 0.72 : phase === 2 ? 0.86 : 1.0;
  return Math.max(2.6, Number((profile.baseCooldown * phaseMult).toFixed(2)));
}

/**
 * Pure resolution for a boss's reactive defensive power against an approaching projectile.
 * - Special power-ups always pierce through with GUARD BREAK!
 * - Matching weak-color orbs pierce through non-blink barriers with PIERCE!
 * - Normal shots trigger the boss's signature defensive maneuver when off cooldown.
 */
export function evaluateBossDefense(params: {
  profile: BossDefenseProfile;
  phase: BossPhase;
  bossX: number;
  bossY: number;
  boardLeft: number;
  boardRight: number;
  bossHitRadius: number;
  projectile: Pick<FlyingProjectile, 'x' | 'y' | 'vx' | 'vy' | 'color' | 'special'>;
  weakColor: BubbleColor;
  cooldownRemaining: number;
}): DefenseResolution {
  const {
    profile,
    phase,
    bossX,
    bossY,
    boardLeft,
    boardRight,
    bossHitRadius,
    projectile,
    weakColor,
    cooldownRemaining,
  } = params;

  const noOp: DefenseResolution = {
    triggered: false,
    outcome: 'none',
    popupText: '',
    popupColor: profile.color,
    nextCooldown: cooldownRemaining,
    vfxDuration: 0,
  };

  if (cooldownRemaining > 0) return noOp;
  if (projectile.vy >= -40) return noOp; // Ignore shots already deflected away / downward

  const dist = Math.hypot(projectile.x - bossX, projectile.y - bossY);
  if (dist > profile.triggerDistance || projectile.y < bossY - 10) return noOp;

  // Ensure projectile is actually heading near the boss (not way off in a corner)
  const timeToBoss = (projectile.y - bossY) / -projectile.vy;
  const predictedX = projectile.x + projectile.vx * Math.max(0, timeToBoss);
  if (Math.abs(predictedX - bossX) > bossHitRadius + 34) return noOp;

  const nextCd = getBossDefenseCooldown(profile, phase);
  const isSpecial = Boolean(projectile.special);
  const isWeakMatch = projectile.color === weakColor;

  if (isSpecial) {
    return {
      triggered: true,
      outcome: 'pierced',
      popupText: 'GUARD BREAK!',
      popupColor: '#FFE66D',
      nextCooldown: nextCd + 1.1,
      vfxDuration: 0.45,
    };
  }

  if (isWeakMatch) {
    return {
      triggered: true,
      outcome: 'pierced',
      popupText: 'PIERCE!',
      popupColor: '#8AFFB8',
      nextCooldown: nextCd * 0.85,
      vfxDuration: 0.36,
    };
  }

  const speed = Math.max(680, Math.hypot(projectile.vx, projectile.vy));
  const awaySign = projectile.x >= bossX ? 1 : -1;

  switch (profile.kind) {
    case 'deflect_dome': {
      // Ricochets bubble diagonally sideways-down off the golden crown dome
      const angle = awaySign > 0 ? 0.34 : Math.PI - 0.34;
      return {
        triggered: true,
        outcome: 'deflected',
        popupText: profile.labelOnTrigger,
        popupColor: profile.color,
        newVx: Math.cos(angle) * speed * 1.05,
        newVy: Math.sin(angle) * speed * 0.82,
        nextCooldown: nextCd,
        vfxDuration: 0.56,
      };
    }
    case 'lava_burn':
      return {
        triggered: true,
        outcome: 'burned',
        popupText: profile.labelOnTrigger,
        popupColor: profile.color,
        nextCooldown: nextCd,
        vfxDuration: 0.58,
      };
    case 'slime_bounce': {
      // Bounces the bubble dramatically backward/down-angle with elastic slime wobble
      const angle = Math.PI / 2 + awaySign * 0.58;
      return {
        triggered: true,
        outcome: 'deflected',
        popupText: profile.labelOnTrigger,
        popupColor: profile.color,
        newVx: Math.cos(angle) * speed * 0.88,
        newVy: Math.sin(angle) * speed * 0.72,
        nextCooldown: nextCd,
        vfxDuration: 0.56,
      };
    }
    case 'ice_mirror': {
      // Clean mirror reflection sending the bubble diagonally downward
      const mirrorVx = -projectile.vx * 0.9 + awaySign * 420;
      const mirrorVy = Math.abs(projectile.vy) * 0.62;
      const norm = Math.max(1, Math.hypot(mirrorVx, mirrorVy));
      return {
        triggered: true,
        outcome: 'deflected',
        popupText: profile.labelOnTrigger,
        popupColor: profile.color,
        newVx: (mirrorVx / norm) * speed * 0.92,
        newVy: (mirrorVy / norm) * speed * 0.92,
        nextCooldown: nextCd,
        vfxDuration: 0.6,
      };
    }
    case 'void_blink': {
      // Teleports cleanly toward the opposite side of the arena inside safe bounds
      const minX = boardLeft + bossHitRadius;
      const maxX = boardRight - bossHitRadius;
      const center = (minX + maxX) / 2;
      const blinkTargetX =
        bossX >= center
          ? Math.max(minX, bossX - 110)
          : Math.min(maxX, bossX + 110);
      return {
        triggered: true,
        outcome: 'blunk',
        popupText: profile.labelOnTrigger,
        popupColor: profile.color,
        blinkTargetX,
        nextCooldown: nextCd,
        vfxDuration: 0.58,
      };
    }
    case 'tentacle_parry': {
      // Slaps the incoming bubble sharply sideways-down out of the arena
      const angle = awaySign > 0 ? 0.38 : Math.PI - 0.38;
      return {
        triggered: true,
        outcome: 'deflected',
        popupText: profile.labelOnTrigger,
        popupColor: profile.color,
        newVx: Math.cos(angle) * speed * 1.08,
        newVy: Math.sin(angle) * speed * 0.82,
        nextCooldown: nextCd,
        vfxDuration: 0.54,
      };
    }
    case 'plasma_absorb':
      return {
        triggered: true,
        outcome: 'absorbed',
        popupText: profile.labelOnTrigger,
        popupColor: profile.color,
        nextCooldown: nextCd,
        vfxDuration: 0.55,
      };
    case 'prism_reflect': {
      // Splits/reflects sharply toward a high corner with rainbow sparkle burst
      const angle = awaySign > 0 ? Math.PI * 0.22 : Math.PI * 0.78;
      return {
        triggered: true,
        outcome: 'deflected',
        popupText: profile.labelOnTrigger,
        popupColor: profile.color,
        newVx: Math.cos(angle) * speed * 1.04,
        newVy: Math.sin(angle) * speed * 0.86,
        nextCooldown: nextCd,
        vfxDuration: 0.62,
      };
    }
    case 'magnet_repel':
    case 'gravity_bend': {
      // Continuous forcefields bend trajectory sideways smoothly while preserving shot speed
      const rawVx = projectile.vx + awaySign * (profile.kind === 'magnet_repel' ? 540 : 460);
      const rawVy = projectile.vy * 0.82;
      const mag = Math.max(1, Math.hypot(rawVx, rawVy));
      const targetSpeed = speed * 0.98;
      return {
        triggered: true,
        outcome: 'deflected',
        popupText: profile.labelOnTrigger,
        popupColor: profile.color,
        newVx: (rawVx / mag) * targetSpeed,
        newVy: (rawVy / mag) * targetSpeed,
        nextCooldown: nextCd,
        vfxDuration: 0.62,
      };
    }
  }
}

/** True when a shot is safe to count as a deflected miss (exiting side or below launcher). */
export function isSpecialProjectile(special?: SpecialBubbleType): boolean {
  return Boolean(special);
}

/**
 * Render each boss's reactive defensive power barrier / slap / mirror / warp right on canvas.
 */
export function drawBossDefenseVfx(
  ctx: CanvasRenderingContext2D,
  vfx: ActiveBossDefenseVfx
): void {
  const t = Math.max(0, Math.min(1, vfx.age / Math.max(0.01, vfx.duration)));
  const fade = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.86);
  const { bossX, bossY, impactX, impactY, color, accentColor, side } = vfx;

  ctx.save();

  switch (vfx.kind) {
    case 'deflect_dome': {
      // Curved golden royal energy dome beneath Bubble King
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = color;
      ctx.globalAlpha = fade * 0.92;
      ctx.lineWidth = 7 * fade + 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(bossX, bossY + 12, 118 + t * 14, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();

      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3 * fade + 1;
      ctx.beginPath();
      ctx.arc(bossX, bossY + 12, 108 + t * 14, Math.PI * 0.22, Math.PI * 0.78);
      ctx.stroke();
      break;
    }

    case 'lava_burn': {
      // Horizontal scorching molten flame wall intercepting the bubble
      ctx.globalCompositeOperation = 'lighter';
      const w = 152 + t * 44;
      const g = ctx.createLinearGradient(impactX - w / 2, impactY, impactX + w / 2, impactY);
      g.addColorStop(0, 'rgba(249, 115, 22, 0)');
      g.addColorStop(0.5, `rgba(254, 240, 138, ${fade * 0.95})`);
      g.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(impactX - w / 2, impactY - 12, w, 24);
      // Burning impact flare ring
      ctx.strokeStyle = '#F97316';
      ctx.globalAlpha = fade * 0.9;
      ctx.lineWidth = 4 * fade + 1;
      ctx.beginPath();
      ctx.arc(impactX, impactY, 14 + t * 48, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'magnet_repel': {
      // Curved cyan electromagnetic forcefield pulse waves pushing outward
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const lt = Math.max(0, Math.min(1, t * 1.25 - i * 0.16));
        ctx.strokeStyle = i === 0 ? accentColor : color;
        ctx.globalAlpha = (1 - lt) * 0.88;
        ctx.lineWidth = 4 * (1 - lt) + 1.5;
        ctx.beginPath();
        ctx.arc(bossX, bossY + 18, 96 + lt * 72, Math.PI * 0.12, Math.PI * 0.88);
        ctx.stroke();
      }
      // Jagged arc snapping from boss toward impact point
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = fade;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(bossX, bossY + 18);
      ctx.lineTo((bossX + impactX) * 0.5 + side * 14, (bossY + impactY) * 0.5);
      ctx.lineTo(impactX, impactY);
      ctx.stroke();
      break;
    }

    case 'slime_bounce': {
      // Stretchy green elastic slime web catching and snapping the bubble away
      const stretch = Math.sin(t * Math.PI) * 28;
      ctx.strokeStyle = color;
      ctx.globalAlpha = fade * 0.92;
      ctx.lineWidth = 10 * fade + 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bossX - 86, bossY + 72);
      ctx.quadraticCurveTo(impactX, impactY + stretch, bossX + 86, bossY + 72);
      ctx.stroke();

      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }

    case 'ice_mirror': {
      // Crisp faceted hexagonal crystalline mirror slab reflecting the shot
      ctx.save();
      ctx.translate(impactX, impactY);
      ctx.rotate(-0.18 * side);
      const w = 96;
      const h = 22;
      const mg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      mg.addColorStop(0, '#FFFFFF');
      mg.addColorStop(0.45, color);
      mg.addColorStop(1, '#0284C7');
      ctx.globalAlpha = fade * 0.9;
      ctx.fillStyle = mg;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(-w / 3, -h / 2);
      ctx.lineTo(w / 3, -h / 2);
      ctx.lineTo(w / 2, 0);
      ctx.lineTo(w / 3, h / 2);
      ctx.lineTo(-w / 3, h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mirror crack line on deflection
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -h / 2);
      ctx.lineTo(2, 0);
      ctx.lineTo(-8, h / 2);
      ctx.moveTo(2, 0);
      ctx.lineTo(18, -h / 3);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'void_blink': {
      // Swirling twin magenta teleport portals connecting old spot and new spot
      for (const [px, py, sc] of [
        [impactX, impactY, 1 - t * 0.3],
        [bossX, bossY, 0.7 + t * 0.35],
      ] as Array<[number, number, number]>) {
        ctx.save();
        ctx.translate(px, py);
        ctx.globalAlpha = fade * 0.9;
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -vfx.age * 160;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56 * sc, 74 * sc, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      break;
    }

    case 'tentacle_parry': {
      // Dynamic whipping aqua tentacle arcing sharply across to slap the incoming bubble
      const sweep = Math.sin(t * Math.PI);
      ctx.strokeStyle = '#0891B2';
      ctx.globalAlpha = fade;
      ctx.lineWidth = 18 * fade + 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bossX + side * 74, bossY + 18);
      ctx.quadraticCurveTo(
        bossX + side * 46,
        impactY + 12,
        impactX - side * (16 - sweep * 26),
        impactY
      );
      ctx.stroke();

      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 4;
      ctx.setLineDash([5, 11]);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'gravity_bend': {
      // Amber swirling gravity well positioned beside the boss pulling the shot off-course
      const wx = bossX + side * 124;
      const wy = (bossY + impactY) * 0.52;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(vfx.age * 8 * side);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 0 ? accentColor : color;
        ctx.globalAlpha = fade * (0.9 - i * 0.2);
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 18 + i * 16 + t * 8, i * 1.1, i * 1.1 + Math.PI * 1.3);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'plasma_absorb': {
      // Blazing crimson-gold overdrive shield shell absorbing the shot
      ctx.globalCompositeOperation = 'lighter';
      const r = 104 + t * 24;
      const pg = ctx.createRadialGradient(bossX, bossY + 6, r * 0.55, bossX, bossY + 6, r);
      pg.addColorStop(0, 'rgba(239, 68, 68, 0)');
      pg.addColorStop(0.75, `rgba(239, 68, 68, ${fade * 0.58})`);
      pg.addColorStop(1, `rgba(252, 211, 77, ${fade * 0.92})`);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(bossX, bossY + 6, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 4 * fade + 1;
      ctx.stroke();
      break;
    }

    case 'prism_reflect': {
      // Rainbow hexagonal prism barrier reflecting the shot cleanly away
      const rainbow = ['#38BDF8', '#E879F9', '#FACC15', '#34D399'];
      ctx.save();
      ctx.translate(impactX, impactY);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        const rad = 36 + i * 14 + t * 18;
        ctx.strokeStyle = rainbow[(i * 2 + Math.floor(vfx.age * 10)) % rainbow.length];
        ctx.globalAlpha = fade * (0.95 - i * 0.25);
        ctx.lineWidth = 4 - i;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 + t * 1.1;
          const vx = Math.cos(a) * rad;
          const vy = Math.sin(a) * rad * 0.56;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
  }

  ctx.restore();
}
