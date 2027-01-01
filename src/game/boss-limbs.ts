import type { BossAnimationSnapshot, BossPersonality } from './boss-animation';

export interface BossCombatPose {
  /** 0..1 ramps up as an incoming projectile flies closer to the boss. */
  threat: number;
  /** 0..1 brief defensive brace pulse on shield block / break / dodge. */
  guardPulse: number;
  /** -1..1 smooth lean direction when boss sidesteps a shot. */
  dodgeDir: number;
  /** Normalized gaze direction pointing at the incoming bubble or player's aim. */
  aimX: number;
  aimY: number;
  /** 0..1 ramps up while boss charges its signature counterattack ability. */
  chargeProgress?: number;
}

/**
 * Draw the boss's 3D sculpted portrait as 12 smoothly overlapping articulated slices
 * (crown/head, face, chest, belly, base) so the entire character bends, twists,
 * leans into dodges, lunges on attacks, and ripples on impact instead of moving like a flat image.
 */
export function drawArticulatedBossPortrait(
  ctx: CanvasRenderingContext2D,
  portrait: HTMLCanvasElement,
  renderSize: number,
  time: number,
  snap: BossAnimationSnapshot | undefined,
  pose: BossCombatPose
): void {
  const slices = 12;
  const srcW = portrait.width;
  const srcH = portrait.height;
  const sliceSrcH = srcH / slices;
  const sliceDstH = renderSize / slices;
  const half = renderSize / 2;

  const isHit = snap
    ? snap.state === 'HIT' || snap.state === 'HEAVY_HIT' || snap.state === 'CRITICAL_HIT'
    : false;
  const isAttack = snap ? snap.state === 'ATTACK' : false;
  const isSpecial = snap ? snap.state === 'SPECIAL_ATTACK' : false;
  const stateTime = snap?.stateTime ?? 0;
  const blend = snap?.transitionBlend ?? 0;
  const breath = Math.sin((snap?.idleTime ?? time) * 2.8);
  const hpStress = snap?.chargeIntensity ?? 0;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  for (let i = 0; i < slices; i++) {
    // v = 0 at top of head, v = 1 at bottom base
    const v = (i + 0.5) / slices;
    const headWeight = Math.max(0, 1 - v * 1.15); // Strongest at head/shoulders
    const chestWeight = Math.sin(v * Math.PI); // Strongest at torso/belly

    // Independent head/torso sway + dodge lean + tracking toward player's shot/aim
    const idleTwist = Math.sin(time * (2.6 + hpStress * 1.6) - v * 2.2) * (4.2 + hpStress * 3.0) * (1 - v * 0.45);
    const dodgeShear = pose.dodgeDir * headWeight * 22;
    const aimLean = pose.aimX * headWeight * (6 + pose.threat * 10);
    const braceCrouch = (pose.threat * 0.08 + pose.guardPulse * 0.14) * headWeight * renderSize * 0.18;

    // Dramatic impact ripple sweeping upward through body slices when struck
    const impactWave = isHit
      ? Math.sin(stateTime * 34 - v * 7.5) * (14 * blend) * (snap?.state === 'CRITICAL_HIT' ? 1.5 : 1)
      : 0;
    const attackLungeY = isAttack
      ? Math.sin(Math.min(1, stateTime / 0.78) * Math.PI) * headWeight * 16
      : isSpecial
      ? Math.sin(time * 24) * 3.5
      : 0;

    // Horizontal width flex per slice (chest expands on inhale, belly puffs on roar)
    const sliceScaleX =
      1 +
      chestWeight * (breath * 0.048 + pose.threat * 0.04 + (isSpecial ? 0.09 : 0)) +
      (isHit ? Math.sin(stateTime * 28 - v * 4) * 0.08 * blend : 0);

    const drawW = renderSize * sliceScaleX;
    // Slight 1.6px vertical overlap eliminates hairline seams between slices at all zoom scales
    const drawH = sliceDstH + 1.8;
    const dx = -drawW / 2 + idleTwist + dodgeShear + aimLean + impactWave;
    const dy = -half - 6 + i * sliceDstH + braceCrouch + attackLungeY;

    ctx.drawImage(
      portrait,
      0,
      Math.max(0, i * sliceSrcH - 0.5),
      srcW,
      Math.min(srcH, sliceSrcH + 1),
      dx,
      dy,
      drawW,
      drawH
    );
  }
}

/**
 * Draw custom articulated moving limbs, wings, claws, tentacles, cannons & energy shields
 * uniquely tailored to every single boss in both 'back' and 'front' depth layers.
 */
export function drawArticulatedBossLimbs(
  ctx: CanvasRenderingContext2D,
  personality: BossPersonality,
  pass: 'back' | 'front',
  size: number,
  time: number,
  snap: BossAnimationSnapshot | undefined,
  pose: BossCombatPose,
  accentHex: string
): void {
  if (snap?.state === 'DEATH' && snap.deathProgress > 0.72) return;

  const isHit = snap
    ? snap.state === 'HIT' || snap.state === 'HEAVY_HIT' || snap.state === 'CRITICAL_HIT'
    : false;
  const isAttack = snap?.state === 'ATTACK';
  const isSpecial = snap?.state === 'SPECIAL_ATTACK';
  const charge = snap?.chargeIntensity ?? 0;
  const guard = Math.max(pose.threat * 0.72, pose.guardPulse);
  const hitJolt = isHit ? (snap?.transitionBlend ?? 0) : 0;
  const atkPulse = isAttack ? Math.sin(Math.min(1, (snap?.stateTime ?? 0) / 0.78) * Math.PI) : 0;
  const specPulse = isSpecial ? 0.5 + 0.5 * Math.sin(time * 14) : 0;

  // Shared energetic speed factor ramps up as HP drops or threat rises
  const speed = 1 + charge * 0.75 + pose.threat * 0.9 + (isSpecial ? 0.9 : 0);
  const r = size * 0.44;
  const alpha = snap?.alpha ?? 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  // Subtle whole-rig lean toward dodge direction so limbs chase body momentum
  ctx.rotate(pose.dodgeDir * 0.14);

  if (pass === 'back') {
    switch (personality) {
      case 'bubble_king': {
        // Luminous royal-violet & gold energy mantle aura framing Bubble King's 3D red-gold cape
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const side of [-1, 1]) {
          const wave = Math.sin(time * 2.8 * speed + side * 0.9) * (9 + guard * 7);
          const mantle = ctx.createRadialGradient(
            side * r * 0.56,
            r * 0.08,
            6,
            side * r * 0.62,
            r * 0.14,
            r * 0.68
          );
          mantle.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
          mantle.addColorStop(0.5, 'rgba(168, 85, 247, 0.22)');
          mantle.addColorStop(1, 'rgba(126, 34, 206, 0)');
          ctx.fillStyle = mantle;
          ctx.beginPath();
          ctx.moveTo(side * r * 0.22, -r * 0.28);
          ctx.quadraticCurveTo(side * (r * 1.06 + wave * 0.4), -r * 0.06, side * (r * 0.98 + wave), r * 0.6);
          ctx.quadraticCurveTo(side * r * 0.56, r * 0.78, side * r * 0.14, r * 0.5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        break;
      }
      case 'emberjaw':
      case 'pyrocore': {
        // Multi-layered volumetric volcanic flame-wings with flickering incandescent cores
        const isPyro = personality === 'pyrocore';
        for (const side of [-1, 1]) {
          const flap = Math.sin(time * 6.5 * speed + side) * 0.22 + guard * 0.3 + atkPulse * 0.42;
          const flick = Math.sin(time * 17 + side * 2.1) * 7;
          ctx.save();
          ctx.translate(side * r * 0.48, -r * 0.14);
          ctx.rotate(side * (-0.34 - flap + hitJolt * 0.36));

          // Soft back glow behind wing plume
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const halo = ctx.createRadialGradient(side * r * 0.34, -r * 0.08, 4, side * r * 0.34, -r * 0.08, r * 0.56);
          halo.addColorStop(0, isPyro ? 'rgba(255, 86, 86, 0.45)' : 'rgba(251, 146, 60, 0.42)');
          halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(side * r * 0.34, -r * 0.08, r * 0.56, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Outer dark-crimson / charred obsidian flame tongues
          const outer = ctx.createLinearGradient(0, r * 0.18, side * r * 0.78, -r * 0.48);
          outer.addColorStop(0, '#1C1917');
          outer.addColorStop(0.32, isPyro ? '#7F1D1D' : '#9A3412');
          outer.addColorStop(0.75, isPyro ? '#DC2626' : '#EA580C');
          outer.addColorStop(1, '#F97316');
          ctx.fillStyle = outer;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.08);
          ctx.quadraticCurveTo(side * r * 0.34, -r * 0.58 + flick, side * r * 0.76, -r * 0.34 - flick * 0.6);
          ctx.quadraticCurveTo(side * r * 0.52, -r * 0.06, side * r * 0.72, r * 0.08 + flick * 0.5);
          ctx.quadraticCurveTo(side * r * 0.44, r * 0.16, side * r * 0.56, r * 0.3);
          ctx.quadraticCurveTo(side * r * 0.22, r * 0.26, 0, r * 0.24);
          ctx.closePath();
          ctx.fill();

          // Inner molten orange-gold flame layer
          const mid = ctx.createLinearGradient(0, r * 0.1, side * r * 0.56, -r * 0.34);
          mid.addColorStop(0, isPyro ? '#EF4444' : '#F97316');
          mid.addColorStop(0.65, '#FACC15');
          mid.addColorStop(1, 'rgba(254, 240, 138, 0.25)');
          ctx.fillStyle = mid;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.04);
          ctx.quadraticCurveTo(side * r * 0.28, -r * 0.4 + flick * 0.6, side * r * 0.56, -r * 0.22 - flick * 0.4);
          ctx.quadraticCurveTo(side * r * 0.38, r * 0.02, side * r * 0.46, r * 0.14);
          ctx.quadraticCurveTo(side * r * 0.18, r * 0.18, 0, r * 0.18);
          ctx.closePath();
          ctx.fill();

          // Bright white-hot plasma root near shoulder socket
          const core = ctx.createRadialGradient(side * r * 0.1, r * 0.04, 2, side * r * 0.16, 0, r * 0.28);
          core.addColorStop(0, 'rgba(255, 255, 240, 0.92)');
          core.addColorStop(0.55, 'rgba(253, 224, 71, 0.52)');
          core.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(side * r * 0.14, r * 0.02, r * 0.28, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
        break;
      }
      case 'voltix': {
        // Twin hovering electric shoulder dynamo pylons spinning sparks
        for (const side of [-1, 1]) {
          const bob = Math.sin(time * 4.5 * speed + side * 1.4) * 8;
          ctx.save();
          ctx.translate(side * r * 0.82, -r * 0.28 + bob);
          ctx.rotate(side * (0.28 + guard * 0.3 + Math.sin(time * 12) * 0.06));
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = '#22D3EE';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-10, -28, 20, 56, 8);
          ctx.fill();
          ctx.stroke();
          // Glowing cyan coil rings
          for (const cy of [-14, 0, 14]) {
            ctx.fillStyle = isHit ? '#FFFFFF' : '#67E8F9';
            ctx.fillRect(-13, cy - 3, 26, 6);
          }
          ctx.restore();
        }
        break;
      }
      case 'glopzilla': {
        // Bouncy toxic slime back-bubbles & wobbling crest sacs
        for (let i = 0; i < 4; i++) {
          const side = i < 2 ? -1 : 1;
          const idx = i % 2;
          const wob = Math.sin(time * 4.8 * speed + i * 1.3) * 9;
          const bx = side * (r * (0.58 + idx * 0.24)) + wob * 0.4;
          const by = -r * (0.42 - idx * 0.34) + Math.cos(time * 5.2 + i) * 7;
          const br = (16 - idx * 3) + Math.sin(time * 6 + i) * 2.5 + hitJolt * 5;
          const g = ctx.createRadialGradient(bx - 4, by - 4, 2, bx, by, br);
          g.addColorStop(0, '#ECFCCB');
          g.addColorStop(0.55, '#84CC16');
          g.addColorStop(1, '#3F6212');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'cryonix':
      case 'colossus': {
        // Sharp floating crystalline frost wing-blades
        for (const side of [-1, 1]) {
          const spread = 0.18 + Math.sin(time * 2.4 * speed + side) * 0.12 + guard * 0.36;
          for (let j = 0; j < 2; j++) {
            ctx.save();
            ctx.translate(side * r * 0.48, -r * (0.28 - j * 0.24));
            ctx.rotate(side * (spread + j * 0.36 + atkPulse * 0.28));
            const grad = ctx.createLinearGradient(0, 0, side * r * 0.56, 0);
            grad.addColorStop(0, '#E0F2FE');
            grad.addColorStop(0.6, '#38BDF8');
            grad.addColorStop(1, '#0284C7');
            ctx.fillStyle = grad;
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(side * (r * (0.56 - j * 0.1)), 0);
            ctx.lineTo(side * r * 0.18, 12);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
        break;
      }
      case 'voidmancer': {
        // Swirling spectral shadow-cloak tendrils
        for (let i = 0; i < 4; i++) {
          const side = i < 2 ? -1 : 1;
          const phase = time * 3.8 * speed + i * 1.4;
          ctx.save();
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(168, 85, 247, 0.72)' : 'rgba(232, 121, 249, 0.72)';
          ctx.lineWidth = 11 - (i % 2) * 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(side * r * 0.32, -r * 0.08 + (i % 2) * 18);
          ctx.bezierCurveTo(
            side * r * 0.78,
            -r * 0.3 + Math.sin(phase) * 24,
            side * r * 0.96,
            r * 0.18 + Math.cos(phase) * 24,
            side * (r * 0.74 + Math.sin(phase * 1.2) * 16),
            r * 0.62
          );
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case 'tentaclaw':
      case 'kraken': {
        // 4 massive undulating kraken tentacles behind the body with bright suckers
        for (let i = 0; i < 4; i++) {
          const side = i < 2 ? -1 : 1;
          const upper = i % 2 === 0;
          const wave = Math.sin(time * 3.4 * speed + i * 1.25) * (18 + hitJolt * 18);
          const x0 = side * r * 0.38;
          const y0 = upper ? r * 0.04 : r * 0.28;
          const cx1 = side * (r * (upper ? 0.92 : 0.74) + wave * 0.4);
          const cy1 = y0 - (upper ? 38 : -16) + Math.cos(time * 2.8 + i) * 14;
          const tx = side * (r * (upper ? 0.98 : 0.88) + wave);
          const ty = upper ? -r * 0.46 + Math.sin(time * 4 + i) * 18 : r * 0.62 + Math.cos(time * 3.5 + i) * 14;

          ctx.save();
          ctx.strokeStyle = upper ? '#0891B2' : '#7E22CE';
          ctx.lineWidth = upper ? 18 : 15;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(cx1, cy1, tx, ty);
          ctx.stroke();

          ctx.strokeStyle = upper ? '#67E8F9' : '#D8B4FE';
          ctx.lineWidth = 4;
          ctx.setLineDash([4, 12]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        break;
      }
      case 'gravok': {
        // Orbiting jagged monolith rock shards around shoulders
        for (let i = 0; i < 4; i++) {
          const ang = time * 0.9 * speed + (i * Math.PI) / 2;
          const px = Math.cos(ang) * r * 0.88;
          const py = Math.sin(ang) * r * 0.46 - r * 0.14;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang + time * 0.8);
          ctx.fillStyle = '#57534E';
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-12, -4);
          ctx.lineTo(0, -14);
          ctx.lineTo(13, -3);
          ctx.lineTo(8, 12);
          ctx.lineTo(-9, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case 'nebulord':
      case 'sentinel': {
        // 4 sweeping cosmic prismatic wing-vanes flapping behind the overlord
        for (const side of [-1, 1]) {
          for (let j = 0; j < 2; j++) {
            const flap = Math.sin(time * 3.1 * speed + j * 0.65) * 0.22 + specPulse * 0.28 + guard * 0.25;
            ctx.save();
            ctx.translate(side * r * 0.44, -r * (0.18 - j * 0.22));
            ctx.rotate(side * (-0.32 + j * 0.48 - flap));
            const wg = ctx.createLinearGradient(0, 0, side * r * 0.78, 0);
            wg.addColorStop(0, '#4F46E5');
            wg.addColorStop(0.5, j === 0 ? '#E879F9' : '#38BDF8');
            wg.addColorStop(1, '#FDE047');
            ctx.fillStyle = wg;
            ctx.globalAlpha = 0.82 * alpha;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(side * r * 0.48, -r * 0.28, side * r * (0.78 - j * 0.14), -r * 0.05);
            ctx.quadraticCurveTo(side * r * 0.44, r * 0.24, 0, r * 0.14);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
        break;
      }
    }
    ctx.restore();
    return;
  }

  // ===== FRONT ELEMENTAL ENERGY AURA GAUNTLETS & CHARGE RINGS =====
  // Flank each boss's sculpted 3D hands with luminous elemental power cores & reactive rings
  // so 100% of the high-detail 3D artwork stays crisp while still telegraphing guards, dodges & attacks!
  const chargeWindup = Math.max(0, Math.min(1, pose.chargeProgress ?? 0));
  const powerColor =
    personality === 'emberjaw'
      ? '#FB923C'
      : personality === 'pyrocore'
      ? '#F87171'
      : personality === 'voltix'
      ? '#22D3EE'
      : personality === 'glopzilla'
      ? '#A3E635'
      : personality === 'cryonix' || personality === 'colossus'
      ? '#7DD3FC'
      : personality === 'voidmancer'
      ? '#E879F9'
      : personality === 'tentaclaw' || personality === 'kraken'
      ? '#38BDF8'
      : personality === 'gravok'
      ? '#FBBF24'
      : personality === 'nebulord' || personality === 'sentinel'
      ? '#F0ABFC'
      : '#FDE047';

  for (const side of [-1, 1]) {
    const wave = Math.sin(time * 3.6 * speed + side * 1.15);
    const baseShoulderX = side * r * 0.72;
    const baseShoulderY = r * 0.08;

    const handX =
      baseShoulderX +
      side * (r * (0.28 + hitJolt * 0.24 - chargeWindup * 0.28) - guard * r * 0.34) +
      pose.aimX * 10 +
      wave * 5;
    const handY =
      baseShoulderY +
      r * (0.14 - guard * 0.16 - chargeWindup * 0.36 + atkPulse * 0.38 - hitJolt * 0.18) +
      Math.cos(time * 3.2 * speed + side) * 7;

    const intensity = Math.min(1, 0.36 + guard * 0.42 + chargeWindup * 0.56 + atkPulse * 0.48 + specPulse * 0.35);
    const orbR = (15 + guard * 5 + chargeWindup * 8 + atkPulse * 6 + specPulse * 4) * (1 + Math.sin(time * 6 + side) * 0.08);

    ctx.save();
    ctx.translate(handX, handY);
    ctx.globalCompositeOperation = 'lighter';

    // Soft elemental bloom behind the energy core
    const bloom = ctx.createRadialGradient(0, 0, 1.5, 0, 0, orbR * 1.9);
    bloom.addColorStop(0, `rgba(255, 255, 255, ${0.58 * intensity})`);
    bloom.addColorStop(0.32, `${powerColor}${Math.round(intensity * 195).toString(16).padStart(2, '0')}`);
    bloom.addColorStop(0.68, `${accentHex}${Math.round(intensity * 90).toString(16).padStart(2, '0')}`);
    bloom.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(0, 0, orbR * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Tilted counter-rotating arcane/elemental energy ring
    ctx.save();
    ctx.rotate(time * (2.2 + charge * 1.4) * side);
    ctx.strokeStyle = chargeWindup > 0.2 ? '#FEF08A' : powerColor;
    ctx.globalAlpha = (0.42 + intensity * 0.48) * alpha;
    ctx.lineWidth = 1.6 + chargeWindup * 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, orbR * 1.32, orbR * 0.46, 0.35 * side, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting spark mote riding the ring
    const spAng = time * 4.8 * side + side * 1.1;
    const sx = Math.cos(spAng) * orbR * 1.32;
    const sy = Math.sin(spAng) * orbR * 0.46;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2 + chargeWindup * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp luminous core diamond/star
    const coreS = 4.6 + intensity * 3.8;
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = (0.55 + intensity * 0.42) * alpha;
    ctx.beginPath();
    ctx.moveTo(0, -coreS);
    ctx.lineTo(coreS * 0.42, -coreS * 0.42);
    ctx.lineTo(coreS, 0);
    ctx.lineTo(coreS * 0.42, coreS * 0.42);
    ctx.lineTo(0, coreS);
    ctx.lineTo(-coreS * 0.42, coreS * 0.42);
    ctx.lineTo(-coreS, 0);
    ctx.lineTo(-coreS * 0.42, -coreS * 0.42);
    ctx.closePath();
    ctx.fill();

    // Expanding guard/attack shock ring when reacting to player shot
    if (guard > 0.28 || atkPulse > 0.2 || chargeWindup > 0.25) {
      ctx.strokeStyle = guard > atkPulse ? `${powerColor}` : '#FEF08A';
      ctx.globalAlpha = Math.max(guard * 0.65, atkPulse * 0.8, chargeWindup * 0.72) * alpha;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, orbR * (1.28 + guard * 0.35 + atkPulse * 0.45), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.restore();
}
