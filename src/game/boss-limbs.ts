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
        // Royal billowing purple-gold cape & fluttering collar frills
        for (const side of [-1, 1]) {
          const wave = Math.sin(time * 3.2 * speed + side * 0.9) * (10 + guard * 8);
          ctx.save();
          ctx.fillStyle = side === -1 ? 'rgba(126, 34, 206, 0.72)' : 'rgba(147, 51, 234, 0.72)';
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(side * r * 0.25, -r * 0.22);
          ctx.quadraticCurveTo(side * (r * 0.98 + wave * 0.4), -r * 0.08, side * (r * 0.92 + wave), r * 0.56);
          ctx.quadraticCurveTo(side * r * 0.55, r * 0.72 + Math.abs(wave) * 0.3, side * r * 0.14, r * 0.48);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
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

  // ===== FRONT ARTICULATED ARMS / CLAWS / FISTS / GAUNTLETS =====
  // Every boss raises & pulls hands inward when threatened/guarding, winds up high while charging,
  // punches down on attack, and flinches wide on hit!
  const chargeWindup = Math.max(0, Math.min(1, pose.chargeProgress ?? 0));
  for (const side of [-1, 1]) {
    const wave = Math.sin(time * 3.8 * speed + side * 1.15);
    const baseShoulderX = side * r * 0.62;
    const baseShoulderY = r * 0.06;

    // Reactive target position for each hand/claw
    const handX =
      baseShoulderX +
      side * (r * (0.28 + hitJolt * 0.32 - chargeWindup * 0.36) - guard * r * 0.48) +
      pose.aimX * 14 +
      wave * 6;
    const handY =
      baseShoulderY +
      r * (0.12 - guard * 0.18 - chargeWindup * 0.46 + atkPulse * 0.48 - hitJolt * 0.26) +
      Math.cos(time * 3.4 * speed + side) * 9;

    const handRot =
      side * (0.25 - guard * 0.72 - chargeWindup * 0.58 + atkPulse * 0.55 + hitJolt * 0.65) +
      wave * 0.12;

    ctx.save();
    // Draw connecting articulated arm/tendril segment only for connected bosses
    if (personality === 'glopzilla') {
      ctx.strokeStyle = '#65A30D';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseShoulderX * 0.78, baseShoulderY - 6);
      ctx.quadraticCurveTo(
        (baseShoulderX + handX) * 0.5 + side * 16,
        (baseShoulderY + handY) * 0.5 + wave * 12,
        handX,
        handY
      );
      ctx.stroke();
    } else if (personality === 'tentaclaw' || personality === 'kraken') {
      ctx.strokeStyle = '#06B6D4';
      ctx.lineWidth = 15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseShoulderX * 0.74, baseShoulderY + 12);
      ctx.quadraticCurveTo(
        (baseShoulderX + handX) * 0.5 + side * 20,
        (baseShoulderY + handY) * 0.5 + 16 + wave * 10,
        handX,
        handY
      );
      ctx.stroke();
    }

    ctx.translate(handX, handY);
    ctx.rotate(handRot);
    const scaleBoost = 1 + guard * 0.12 + chargeWindup * 0.18 + atkPulse * 0.2;
    ctx.scale(scaleBoost, scaleBoost);
    // Grounded soft contact shadow separates floating 3D hands from the sculpted torso
    ctx.shadowColor = chargeWindup > 0.15 ? `${accentHex}CC` : 'rgba(10, 6, 22, 0.52)';
    ctx.shadowBlur = chargeWindup > 0.15 ? 18 : 12;
    ctx.shadowOffsetY = chargeWindup > 0.15 ? 0 : 6;

    // Custom sculpted hand / weapon silhouette per boss
    if (personality === 'bubble_king') {
      // Glossy royal jelly bubble-gloved hand with gold cuff
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.roundRect(-12, -14, 24, 10, 5);
      ctx.fill();
      const hg = ctx.createRadialGradient(-5, 0, 2, 0, 4, 18);
      hg.addColorStop(0, '#F5D0FE');
      hg.addColorStop(0.55, '#A855F7');
      hg.addColorStop(1, '#581C87');
      ctx.fillStyle = hg;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 4, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(-5, -2, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (personality === 'emberjaw' || personality === 'pyrocore') {
      // Heavy snapping molten magma claw / cannon-fist
      const cg = ctx.createRadialGradient(-4, -4, 3, 0, 2, 22);
      cg.addColorStop(0, '#FEF08A');
      cg.addColorStop(0.45, personality === 'pyrocore' ? '#EF4444' : '#F97316');
      cg.addColorStop(1, '#1C1917');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Snapping pincer spikes
      ctx.fillStyle = '#292524';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 9, 8);
        ctx.lineTo(s * 14, 24 - guard * 4);
        ctx.lineTo(s * 2, 14);
        ctx.closePath();
        ctx.fill();
      }
    } else if (personality === 'voltix') {
      // Hovering magnetic cyan servo-claw with crackling center core
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-14, -10);
      ctx.lineTo(14, -10);
      ctx.lineTo(18, 12);
      ctx.lineTo(0, 20);
      ctx.lineTo(-18, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isHit ? '#FFFFFF' : '#67E8F9';
      ctx.beginPath();
      ctx.arc(0, 2, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (personality === 'glopzilla') {
      // Bouncy dripping toxic slime fist
      const sg = ctx.createRadialGradient(-4, -4, 2, 0, 2, 19);
      sg.addColorStop(0, '#ECFCCB');
      sg.addColorStop(0.55, '#84CC16');
      sg.addColorStop(1, '#365314');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#D9F99D';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (personality === 'cryonix' || personality === 'colossus') {
      // Faceted hexagonal ice-crystal gauntlet
      const ig = ctx.createLinearGradient(-16, -16, 16, 16);
      ig.addColorStop(0, '#FFFFFF');
      ig.addColorStop(0.5, '#7DD3FC');
      ig.addColorStop(1, '#0369A1');
      ctx.fillStyle = ig;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI * 2) / 6;
        const px = Math.cos(a) * 19;
        const py = Math.sin(a) * 19;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (personality === 'voidmancer') {
      // Levitating spectral hand clutching a glowing magenta void orb
      const og = ctx.createRadialGradient(0, 0, 2, 0, 0, 19);
      og.addColorStop(0, '#FFFFFF');
      og.addColorStop(0.35, '#F0ABFC');
      og.addColorStop(0.8, '#9333EA');
      og.addColorStop(1, 'rgba(88,28,135,0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(0, 0, 19 + guard * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E879F9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, time * 5, time * 5 + Math.PI * 1.4);
      ctx.stroke();
    } else if (personality === 'tentaclaw' || personality === 'kraken') {
      // Snapping aqua crab-like tentacle pincer
      ctx.fillStyle = '#0E7490';
      ctx.strokeStyle = '#A5F3FC';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C084FC';
      ctx.beginPath();
      ctx.arc(-6, 4, 4, 0, Math.PI * 2);
      ctx.arc(6, 4, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (personality === 'gravok') {
      // Massive heavy carved stone boulder fist with amber gravity core
      ctx.fillStyle = '#57534E';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-21, -18, 42, 36, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isHit ? '#FFFFFF' : '#FBBF24';
      ctx.beginPath();
      ctx.arc(0, 0, 7.5 + guard * 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Nebulord / Sentinel: prismatic star-gauntlet with orbiting mini-ring
      const ng = ctx.createRadialGradient(-4, -4, 2, 0, 0, 18);
      ng.addColorStop(0, '#FFFFFF');
      ng.addColorStop(0.45, '#E879F9');
      ng.addColorStop(1, '#312E81');
      ctx.fillStyle = ng;
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 8, time * 3 * side, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle defensive energy ripple across hands when bracing against an incoming shot!
    if (guard > 0.28 || atkPulse > 0.2) {
      ctx.strokeStyle = guard > atkPulse ? `${accentHex}DD` : '#FEF08AEE';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + guard * 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.restore();
}
