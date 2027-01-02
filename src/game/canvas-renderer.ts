import { drawAnimal } from './animal-renderer';
import { drawLivingBubbleBoss } from './living-bubble-boss';
import { AimPoint, gridToPixel } from './collision';
import {
  BOARD_LEFT,
  BOARD_RIGHT,
  BOARD_TOP,
  BOARD_WIDTH,
  BUBBLE_PALETTE,
  BUBBLE_RADIUS,
  CANVAS_LOGICAL_HEIGHT,
  CANVAS_LOGICAL_WIDTH,
  DANGER_LINE_Y,
  LAUNCHER_X,
  LAUNCHER_Y,
  spriteAssetUrl,
} from './constants';
import {
  BubbleCell,
  BubbleColor,
  BubbleSkinId,
  FallingBubble,
  FloatingPopup,
  FlyingProjectile,
  RescuedAnimalAnim,
  SpecialBubbleType,
  WorldDef,
  WorldId,
} from './types';
import {
  ActiveBossAbilityVfx,
  BossAbilityTelegraph,
  drawBossAbilityTelegraph,
  drawBossAbilityVfx,
} from './boss-abilities';
import { ActiveBossDefenseVfx, drawBossDefenseVfx } from './boss-defense';
import {
  BOSS_SHIELD_RING_RADIUS,
  BossPhase,
  BossShieldBubble,
  BossShieldProfile,
  getBossShieldBubblePos,
  isBossShieldBubblePhased,
} from './boss-system';
import {
  BOSS_PERSONALITIES,
  BossAnimationSnapshot,
  BossFlashColor,
  BossPersonality,
} from './boss-animation';
import {
  BossCombatPose,
  drawArticulatedBossLimbs,
  drawArticulatedBossPortrait,
} from './boss-limbs';
import {
  BUBBLE_KING_SHEETS,
  BubbleKingAnimationId,
  getBubbleKingFrameRect,
} from './bubble-king-atlas';

export interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
  shape: 'circle' | 'star' | 'ring' | 'spark';
  gravity: number;
}

export interface ShockwaveRing {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface LightningBeam {
  active: boolean;
  x: number;
  life: number;
  maxLife: number;
}

export interface BubblePopAnimation {
  x: number;
  y: number;
  color: BubbleColor;
  age: number;
}

export interface RenderSceneState {
  world: WorldDef;
  skin: BubbleSkinId;
  showSymbols: boolean;
  time: number;
  grid: Map<string, BubbleCell>;
  projectile: FlyingProjectile | null;
  fallingBubbles: FallingBubble[];
  popAnimations: BubblePopAnimation[];
  rescuedAnims: RescuedAnimalAnim[];
  popups: FloatingPopup[];
  particles: PooledParticle[];
  shockwaves: ShockwaveRing[];
  lightningBeam: LightningBeam;
  aimAngle: number;
  trajectory: AimPoint[];
  snapPreview: { x: number; y: number } | null;
  swapAnim?: number;
  currentColor: BubbleColor;
  nextColor: BubbleColor;
  activeSpecial: SpecialBubbleType | null;
  aimBoosterActive: boolean;
  canShoot: boolean;
  launcherRecoil: number;
  shakeX: number;
  shakeY: number;
  dangerActive: boolean;
  feverCharge?: number;
  feverSpecialReady?: SpecialBubbleType | null;
  hintTarget?: { x: number; y: number } | null;
  levelElapsed?: number;
  blastFlash?: number;
  blastColor?: string;
  bossAbilityTelegraph?: BossAbilityTelegraph | null;
  bossAbilityVfx?: ActiveBossAbilityVfx[];
  bossDefenseVfx?: ActiveBossDefenseVfx[];
  bossDefenseReady?: boolean;
  boss: {
    worldId: WorldId;
    name: string;
    icon: string;
    portraitUrl: string;
    portraitFilter?: string;
    ornament?: 'none' | 'halo' | 'horns' | 'eclipse' | 'crown' | 'spires' | 'petals' | 'prism';
    accentHex: string;
    weakColor: BubbleColor;
    x: number;
    y: number;
    drawSize: number;
    hitRadius: number;
    phase: BossPhase;
    healthRatio: number;
    defeated: boolean;
    animState: BubbleKingAnimationId;
    animTime: number;
    animSnapshot?: BossAnimationSnapshot;
    gaze?: { x: number; y: number };
    shieldBubbles?: BossShieldBubble[];
    shieldRotation?: number;
    shieldProfile?: BossShieldProfile;
    shieldTime?: number;
    combatPose?: BossCombatPose;
  } | null;
  ambientOnly?: boolean; // For decorative floating title background if needed
}

export class CanvasRenderer {
  private bgImages = new Map<string, HTMLImageElement>();
  private bossSheets = new Map<BubbleKingAnimationId, HTMLImageElement>();
  private bossFrameCache = new Map<string, HTMLCanvasElement>();
  private bossPortraits = new Map<string, HTMLImageElement>();
  private bossPortraitCache = new Map<string, HTMLCanvasElement>();
  private bossTintCanvas: HTMLCanvasElement | null = null;
  private bossTintCtx: CanvasRenderingContext2D | null = null;
  private bossAmbientMotes: Array<{
    angle: number;
    radius: number;
    speed: number;
    bobSpeed: number;
    bobAmp: number;
    size: number;
    phase: number;
    alt: boolean;
  }> = [];
  private bgCacheCanvas: HTMLCanvasElement | null = null;
  private bgCacheKey = '';
  private frameCacheCanvas: HTMLCanvasElement | null = null;
  private frameCacheKey = '';
  private barrelCacheCanvas: HTMLCanvasElement | null = null;
  private barrelCacheKey = '';
  private pedestalCacheCanvas: HTMLCanvasElement | null = null;
  private pedestalCacheKey = '';
  private bubbleSpriteCache = new Map<string, HTMLCanvasElement>();
  private rescueHaloCache = new Map<number, HTMLCanvasElement>();
  private shieldSortScratch: BossShieldBubble[] = [];
  private ambientMotes: Array<{
    x: number;
    y: number;
    r: number;
    speedY: number;
    speedX: number;
    phase: number;
    alpha: number;
  }> = [];

  constructor() {
    for (let i = 0; i < 18; i++) {
      this.ambientMotes.push({
        x: Math.random(),
        y: Math.random(),
        r: 2.2 + Math.random() * 3.8,
        speedY: 0.012 + Math.random() * 0.02,
        speedX: (Math.random() - 0.5) * 0.012,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.38 + Math.random() * 0.45,
      });
    }
    // Pre-allocated pool for boss magical aura motes (zero GC during gameplay)
    for (let i = 0; i < 14; i++) {
      this.bossAmbientMotes.push({
        angle: (i / 14) * Math.PI * 2,
        radius: 82 + (i % 4) * 18,
        speed: (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 3) * 0.16),
        bobSpeed: 2.0 + (i % 5) * 0.35,
        bobAmp: 8 + (i % 3) * 5,
        size: 3.2 + (i % 4) * 1.6,
        phase: i * 1.13,
        alt: i % 2 === 1,
      });
    }
  }

  public preloadBossAssets(portraitUrl?: string | null, personality?: string | null): void {
    if (typeof Image === 'undefined') return;
    if (personality === 'bubble_king') {
      for (const sheet of BUBBLE_KING_SHEETS) {
        if (this.bossSheets.has(sheet.id)) continue;
        const img = new Image();
        img.src = sheet.fileUrl;
        this.bossSheets.set(sheet.id, img);
      }
    }
    if (portraitUrl && !this.bossPortraits.has(portraitUrl)) {
      const img = new Image();
      img.src = portraitUrl;
      this.bossPortraits.set(portraitUrl, img);
    }
  }

  public preloadWorldBackground(url: string): void {
    if (typeof Image === 'undefined' || this.bgImages.has(url)) return;
    const img = new Image();
    img.onload = () => {
      // Invalidate background cache so newly loaded world art appears immediately
      this.bgCacheKey = '';
    };
    img.src = url;
    this.bgImages.set(url, img);
  }

  public render(
    ctx: CanvasRenderingContext2D,
    viewWidth: number,
    viewHeight: number,
    state: RenderSceneState,
    insets?: { top: number; bottom: number }
  ): { scale: number; offsetX: number; offsetY: number } {
    ctx.save();

    // 1. Full-bleed background world art (cached offscreen for fast blitting)
    this.drawBackgroundCover(ctx, viewWidth, viewHeight, state.world);

    // 1b. Living world-matched ambient motes (fireflies, snowflakes, sparkles, sprinkles, stars)
    this.drawAmbientMotes(ctx, viewWidth, viewHeight, state.world, state.time);

    // 2. Fit logical 488x640 game board neatly centered inside the HUD safe insets
    const padX = 12;
    const topInset = insets?.top ?? 6;
    const bottomInset = insets?.bottom ?? 6;
    const availH = Math.max(200, viewHeight - topInset - bottomInset);
    const scale = Math.min(
      (viewWidth - padX * 2) / CANVAS_LOGICAL_WIDTH,
      availH / CANVAS_LOGICAL_HEIGHT
    );
    const drawW = CANVAS_LOGICAL_WIDTH * scale;
    const drawH = CANVAS_LOGICAL_HEIGHT * scale;
    const offsetX = (viewWidth - drawW) / 2;
    const offsetY = topInset + (availH - drawH) / 2;

    ctx.translate(offsetX + state.shakeX * scale, offsetY + state.shakeY * scale);
    ctx.scale(scale, scale);

    // 3. Ornate 3D carved wood & gold-trim board frame
    this.drawBoardFrame(ctx, state.world, state.dangerActive, state.time, !state.boss);

    // 3b. A visible, animated boss anchors every finale encounter.
    if (state.boss) {
      if (!state.boss.defeated && state.bossAbilityTelegraph) {
        drawBossAbilityTelegraph(ctx, state.bossAbilityTelegraph);
      }
      if (!state.boss.defeated && state.bossDefenseReady) {
        const readyPulse = 0.34 + (0.5 + 0.5 * Math.sin(state.time * 4.4)) * 0.24;
        const arcR = state.boss.hitRadius + 16;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = state.boss.accentHex;
        ctx.globalAlpha = readyPulse * 0.55;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(state.boss.x, state.boss.y + 10, arcR, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.globalAlpha = readyPulse;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(state.boss.x, state.boss.y + 10, arcR, Math.PI * 0.24, Math.PI * 0.76);
        ctx.stroke();

        // Twin gliding energy nodes signaling the shield is armed
        const span = 0.5 + 0.42 * Math.sin(state.time * 2.2);
        for (const tNode of [0.5 - span * 0.28, 0.5 + span * 0.28]) {
          const ang = Math.PI * (0.2 + 0.6 * tNode);
          const nx = state.boss.x + Math.cos(ang) * arcR;
          const ny = state.boss.y + 10 + Math.sin(ang) * arcR;
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      this.drawBoss(ctx, state.boss, state.time);
      if (!state.boss.defeated && state.boss.shieldBubbles && state.boss.shieldBubbles.length > 0) {
        this.drawBossShieldRing(
          ctx,
          state.boss,
          state.boss.shieldBubbles,
          state.boss.shieldRotation ?? 0,
          state.skin,
          state.showSymbols,
          state.time
        );
      }
      if (state.bossDefenseVfx && state.bossDefenseVfx.length > 0) {
        for (const dvfx of state.bossDefenseVfx) {
          drawBossDefenseVfx(ctx, dvfx);
        }
      }
      if (state.bossAbilityVfx && state.bossAbilityVfx.length > 0) {
        for (const vfx of state.bossAbilityVfx) {
          drawBossAbilityVfx(ctx, vfx);
        }
      }
    }

    // 4. Aiming trajectory preview (no target/match hints so players pick their own target)
    if (state.canShoot && !state.projectile && state.trajectory.length > 1) {
      this.drawTrajectory(
        ctx,
        state.trajectory,
        state.currentColor,
        state.activeSpecial,
        state.aimBoosterActive,
        state.time
      );
    }

    // 5a. Soft unified cluster drop shadow batched into a single path fill
    const shadowR = BUBBLE_RADIUS - 1;
    ctx.fillStyle = 'rgba(18, 22, 26, 0.24)';
    ctx.beginPath();
    for (const cell of state.grid.values()) {
      const { x, y } = this.cellPos(cell.row, cell.col);
      ctx.moveTo(x + 2 + shadowR, y + 5);
      ctx.arc(x + 2, y + 5, shadowR, 0, Math.PI * 2);
    }
    ctx.fill();

    // 5b. Grid bubbles + trapped baby animals with radiant rescue halos
    for (const cell of state.grid.values()) {
      const wobbleY =
        cell.wobble && cell.wobble > 0
          ? Math.sin(cell.wobble * 24) * 3.5 * cell.wobble
          : 0;
      const { x, y } = this.cellPos(cell.row, cell.col);

      if (cell.animal) {
        // Layered, softly animated rescue beacon keeps trapped animals easy to spot.
        this.drawRescueHalo(ctx, x, y + wobbleY, state.time, cell.id, 0.88);
      }

      this.drawGlossyBubble(
        ctx,
        x,
        y + wobbleY,
        BUBBLE_RADIUS - 0.5,
        cell.color,
        state.skin,
        state.showSymbols,
        state.time,
        cell.animal,
        cell.frost,
        cell.special
      );
    }

    // 5c. Short squash-and-burst animation keeps cleared bubbles visible during impact.
    for (const pop of state.popAnimations) {
      const progress = Math.min(1, pop.age / 0.2);
      const fade = 1 - progress;
      const radius = BUBBLE_RADIUS * (0.52 + progress * 0.72);

      ctx.save();
      ctx.globalAlpha = fade * 0.72;
      ctx.strokeStyle = BUBBLE_PALETTE[pop.color].light;
      ctx.lineWidth = 2.5 * fade + 0.5;
      ctx.beginPath();
      ctx.arc(pop.x, pop.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      const squash = Math.max(0.12, 1 - progress * 0.82);
      ctx.translate(pop.x, pop.y);
      ctx.scale(squash, squash);
      ctx.globalAlpha = fade;
      const bubbleGlow = ctx.createRadialGradient(
        -BUBBLE_RADIUS * 0.28,
        -BUBBLE_RADIUS * 0.34,
        2,
        0,
        0,
        BUBBLE_RADIUS
      );
      bubbleGlow.addColorStop(0, BUBBLE_PALETTE[pop.color].light);
      bubbleGlow.addColorStop(1, BUBBLE_PALETTE[pop.color].main);
      ctx.fillStyle = bubbleGlow;
      ctx.beginPath();
      ctx.arc(0, 0, BUBBLE_RADIUS - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 6. Vertical Lightning Beam FX
    if (state.lightningBeam.active) {
      this.drawLightningBeam(ctx, state.lightningBeam, state.time);
    }

    // 7. Shockwave explosion rings
    for (const ring of state.shockwaves) {
      if (!ring.active) continue;
      const p = 1 - ring.life / ring.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = Math.max(2, (1 - p) * 14);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Flying projectile & trail
    if (state.projectile) {
      for (const tr of state.projectile.trail) {
        ctx.save();
        ctx.globalAlpha = tr.alpha * 0.45;
        ctx.fillStyle = state.projectile.special
          ? '#FFFFFF'
          : BUBBLE_PALETTE[state.projectile.color].light;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, state.projectile.radius * 0.45 * tr.alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      this.drawGlossyBubble(
        ctx,
        state.projectile.x,
        state.projectile.y,
        state.projectile.radius,
        state.projectile.color,
        state.skin,
        state.showSymbols,
        state.time,
        undefined,
        false,
        state.projectile.special
      );
    }

    // 9. Falling disconnected bubbles
    for (const fb of state.fallingBubbles) {
      ctx.save();
      ctx.translate(fb.x, fb.y);
      ctx.rotate(fb.rotation);
      ctx.scale(fb.scale, fb.scale);
      this.drawGlossyBubble(
        ctx,
        0,
        0,
        BUBBLE_RADIUS - 1,
        fb.color,
        state.skin,
        state.showSymbols,
        state.time,
        fb.animal,
        false
      );
      ctx.restore();
    }

    // 10. Pooled burst particles
    this.drawParticles(ctx, state.particles);

    // 10b. Early-level 2.6s spotlight pulse on trapped animals so goals are instantly readable
    if ((state.levelElapsed ?? 99) < 2.6 && !state.boss) {
      const introFade = Math.min(1, (2.6 - (state.levelElapsed ?? 0)) / 0.8);
      for (const cell of state.grid.values()) {
        if (!cell.animal) continue;
        const pos = gridToPixel(cell.row, cell.col);
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 7 + cell.id);
        ctx.save();
        ctx.globalAlpha = introFade * (0.45 + pulse * 0.45);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, BUBBLE_RADIUS + 4 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 10c. First-shot onboarding aim hint (Levels 1-2 before shot 1)
    if (state.hintTarget && state.canShoot) {
      const ht = state.hintTarget;
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 6.5);
      ctx.save();
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.65 + pulse * 0.3})`;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -state.time * 36;
      ctx.beginPath();
      ctx.moveTo(LAUNCHER_X, LAUNCHER_Y - 26);
      ctx.lineTo(ht.x, ht.y + 18);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(ht.x, ht.y, BUBBLE_RADIUS + 5 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();

      // Compact floating pill above target
      const labelY = Math.max(46, ht.y - BUBBLE_RADIUS - 22 - pulse * 3);
      ctx.fillStyle = 'rgba(30, 20, 12, 0.86)';
      ctx.beginPath();
      ctx.roundRect(ht.x - 46, labelY - 12, 92, 24, 12);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#FEF9C3';
      ctx.font = '700 12px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TAP & POP!', ht.x, labelY + 0.5);

      // Animated gliding hand pointer showing drag-to-aim -> release motion
      const slideT = (state.time * 0.72) % 1;
      const easedT = slideT < 0.78 ? slideT / 0.78 : 1;
      const smoothT = easedT * easedT * (3 - 2 * easedT);
      const hx = LAUNCHER_X + (ht.x - LAUNCHER_X) * (0.2 + smoothT * 0.52);
      const hy = (LAUNCHER_Y - 12) + (ht.y + 18 - (LAUNCHER_Y - 12)) * (0.2 + smoothT * 0.52);
      const handAlpha = slideT > 0.85 ? (1 - slideT) / 0.15 : 0.96;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.globalAlpha = handAlpha;
      // Touch ripple at fingertip
      if (slideT >= 0.72) {
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + (slideT - 0.72) * 58, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Crisp cute ivory pointer hand with warm dark outline
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = '#3A2111';
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(5, 16);
      ctx.lineTo(12, 13);
      ctx.lineTo(17, 22);
      ctx.lineTo(22, 19);
      ctx.lineTo(17, 10);
      ctx.lineTo(24, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // 11. Launcher cannon & next-bubble preview pedestal
    this.drawLauncher(
      ctx,
      state.world,
      state.skin,
      state.showSymbols,
      state.aimAngle,
      state.currentColor,
      state.nextColor,
      state.activeSpecial,
      state.launcherRecoil,
      state.time,
      !state.projectile && state.canShoot,
      state.swapAnim ?? 0
    );

    // 11b. Combo Fever Charge Bar directly beneath the launcher cannon
    const feverPct = Math.max(0, Math.min(1, (state.feverCharge ?? 0) / 100));
    const feverReady = Boolean(state.feverSpecialReady);
    if (feverPct > 0.01 || feverReady) {
      const barW = 92;
      const barH = 9;
      const bx = LAUNCHER_X - barW / 2;
      const by = LAUNCHER_Y + 46;
      ctx.save();
      ctx.fillStyle = 'rgba(28, 16, 44, 0.78)';
      ctx.beginPath();
      ctx.roundRect(bx - 2, by - 2, barW + 4, barH + 4, 7);
      ctx.fill();
      ctx.strokeStyle = feverReady ? '#FEF08A' : 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = feverReady ? 1.8 : 1.2;
      ctx.stroke();

      const fillGrad = ctx.createLinearGradient(bx, by, bx + barW, by);
      fillGrad.addColorStop(0, '#F59E0B');
      fillGrad.addColorStop(0.5, '#F43F5E');
      fillGrad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = feverReady
        ? (Math.sin(state.time * 12) > 0 ? '#FEF08A' : '#F472B6')
        : fillGrad;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW * (feverReady ? 1 : feverPct), barH, 5);
      ctx.fill();

      ctx.font = '800 8.5px "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 3;
      ctx.fillText(
        feverReady ? 'FEVER 2×!' : `FEVER ${Math.round(feverPct * 100)}%`,
        LAUNCHER_X,
        by + barH * 0.5 + 0.5
      );
      ctx.restore();
    }

    // 12. Happy rescued animal parachute / leap celebration animations
    for (const ra of state.rescuedAnims) {
      if (ra.t < 0) continue;
      const p = Math.min(1, ra.t / ra.duration);
      const glowAlpha = Math.sin(p * Math.PI);
      ctx.save();
      ctx.globalAlpha = glowAlpha;
      this.drawRescueHalo(ctx, ra.x, ra.y, state.time, ra.t * 12, 1.2);
      ctx.restore();

      drawAnimal(ctx, ra.animal, ra.x, ra.y, 26 * ra.scale, state.time, true);
    }

    // 13. Floating score / combo popups
    for (const pop of state.popups) {
      const p = pop.life / pop.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 1.4);
      ctx.translate(pop.x, pop.y);
      ctx.scale(pop.scale, pop.scale);
      ctx.font = '700 22px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(42, 24, 12, 0.85)';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    // 14. Full-viewport dramatic white-gold flash when a boss blasts apart
    if (state.blastFlash && state.blastFlash > 0.01) {
      const f = Math.min(1, state.blastFlash);
      const bx = offsetX + (state.boss?.x ?? 244) * scale;
      const by = offsetY + (state.boss?.y ?? 236) * scale;
      const maxR = Math.max(viewWidth, viewHeight) * 0.9;
      const flashGrad = ctx.createRadialGradient(bx, by, 18 * scale, bx, by, maxR);
      flashGrad.addColorStop(0, `rgba(255, 255, 255, ${f * 0.92})`);
      flashGrad.addColorStop(0.45, state.blastColor ? `${state.blastColor}` : '#FFE66D');
      flashGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.save();
      ctx.globalAlpha = f * 0.78;
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
      ctx.restore();
    }

    // 15. Subtle pulsing screen-edge warning vignette when danger line or low moves triggers
    if (state.dangerActive && state.canShoot) {
      const pulse = 0.09 + (0.5 + 0.5 * Math.sin(state.time * 5.2)) * 0.14;
      ctx.save();
      const grad = ctx.createRadialGradient(
        viewWidth / 2,
        viewHeight / 2,
        Math.min(viewWidth, viewHeight) * 0.36,
        viewWidth / 2,
        viewHeight / 2,
        Math.max(viewWidth, viewHeight) * 0.72
      );
      grad.addColorStop(0, 'rgba(255, 52, 82, 0)');
      grad.addColorStop(1, `rgba(255, 46, 76, ${pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
      ctx.restore();
    } else if (state.feverSpecialReady && state.canShoot) {
      // Golden pulsing arcade Fever 2× aura around screen edges!
      const pulse = 0.1 + (0.5 + 0.5 * Math.sin(state.time * 8.5)) * 0.12;
      ctx.save();
      const grad = ctx.createRadialGradient(
        viewWidth / 2,
        viewHeight / 2,
        Math.min(viewWidth, viewHeight) * 0.32,
        viewWidth / 2,
        viewHeight / 2,
        Math.max(viewWidth, viewHeight) * 0.74
      );
      grad.addColorStop(0, 'rgba(254, 240, 138, 0)');
      grad.addColorStop(1, `rgba(250, 204, 21, ${pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
      ctx.restore();
    }

    return { scale, offsetX, offsetY };
  }

  private getBossTintCanvas(
    source: HTMLCanvasElement,
    flashColor: BossFlashColor
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined' || flashColor === 'none') return null;
    const size = 512;
    if (!this.bossTintCanvas) {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      this.bossTintCanvas = off;
      this.bossTintCtx = off.getContext('2d');
    }
    const offCtx = this.bossTintCtx;
    if (!offCtx || !this.bossTintCanvas) return null;

    offCtx.globalCompositeOperation = 'source-over';
    offCtx.clearRect(0, 0, size, size);
    offCtx.drawImage(source, 0, 0, size, size);
    offCtx.globalCompositeOperation = 'source-in';
    offCtx.fillStyle =
      flashColor === 'red'
        ? '#FF3B5C'
        : flashColor === 'gold'
        ? '#FFE66D'
        : flashColor === 'cyan'
        ? '#67E8F9'
        : '#FFFFFF';
    offCtx.fillRect(0, 0, size, size);
    offCtx.globalCompositeOperation = 'source-over';
    return this.bossTintCanvas;
  }

  private drawBossPersonalityBackFx(
    ctx: CanvasRenderingContext2D,
    personality: BossPersonality,
    hitRadius: number,
    time: number,
    charge: number,
    weakLight: string,
    isSpecial: boolean
  ): void {
    ctx.save();
    if (personality === 'emberjaw') {
      // Molten fire ring with flickering magma arcs
      ctx.rotate(time * (0.42 + charge * 0.65));
      ctx.strokeStyle = isSpecial ? '#FEF08A' : 'rgba(249, 115, 22, 0.72)';
      ctx.lineWidth = isSpecial ? 5.5 : 4;
      ctx.setLineDash([22, 10]);
      ctx.beginPath();
      ctx.arc(0, 4, hitRadius + 24 + Math.sin(time * 5.2) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 4, hitRadius + 34, time * 0.8, time * 0.8 + Math.PI * 1.35);
      ctx.stroke();
    } else if (personality === 'voltix') {
      // Electric cyan magnetic arc ring with jagged segments
      const r = hitRadius + 28;
      ctx.strokeStyle = isSpecial ? '#FFFFFF' : 'rgba(34, 211, 238, 0.78)';
      ctx.lineWidth = isSpecial ? 4.5 : 3;
      ctx.beginPath();
      const segs = 24;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2 + time * (0.9 + charge * 0.7);
        const jitter = Math.sin(a * 8 + time * 14) * (isSpecial ? 9 : 4.5);
        const px = Math.cos(a) * (r + jitter);
        const py = Math.sin(a) * (r + jitter);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.rotate(-time * 0.6);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, hitRadius + 40, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (personality === 'glopzilla') {
      // Bubbly toxic neon-green slime ring
      ctx.rotate(time * (0.35 + charge * 0.4));
      ctx.strokeStyle = isSpecial ? '#D9F99D' : 'rgba(132, 204, 22, 0.7)';
      ctx.lineWidth = isSpecial ? 5 : 3.8;
      ctx.setLineDash([14, 12]);
      ctx.beginPath();
      ctx.arc(0, 6, hitRadius + 24 + Math.sin(time * 4.5) * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + time * 0.7;
        const br = 5 + Math.sin(time * 4 + i * 1.3) * 2.5;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(163, 230, 53, 0.6)' : 'rgba(168, 85, 247, 0.55)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (hitRadius + 30), Math.sin(a) * (hitRadius + 30) + 6, br, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (personality === 'voidmancer') {
      // Swirling dark-violet & magenta void portal rings
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.rotate((i === 0 ? 1 : -1) * time * (0.55 + i * 0.25 + charge * 0.5));
        ctx.strokeStyle = i === 0 ? 'rgba(217, 70, 239, 0.72)' : 'rgba(124, 58, 237, 0.65)';
        ctx.lineWidth = isSpecial ? 5 : 3.2;
        ctx.setLineDash([18, 12]);
        ctx.beginPath();
        ctx.ellipse(0, 2, hitRadius + 24 + i * 14, hitRadius * 0.56 + i * 10, i * 0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    } else if (personality === 'gravok') {
      // Heavy ancient amber gravity monolith ring & floating runes
      ctx.rotate(time * (0.18 + charge * 0.28));
      ctx.strokeStyle = isSpecial ? '#FDE68A' : 'rgba(245, 158, 11, 0.68)';
      ctx.lineWidth = 4;
      const r = hitRadius + 28;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ctx.fillRect(Math.cos(a) * (r + 8) - 4, Math.sin(a) * (r + 8) - 4, 8, 8);
      }
    } else if (personality === 'pyrocore') {
      // Jagged obsidian-crimson supernova corona
      const spikes = 16;
      const baseR = hitRadius + 22;
      ctx.rotate(time * (0.38 + charge * 0.58));
      ctx.strokeStyle = isSpecial ? '#FFE4E6' : 'rgba(225, 29, 72, 0.8)';
      ctx.lineWidth = isSpecial ? 5 : 3.5;
      ctx.beginPath();
      for (let i = 0; i <= spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? baseR + 14 + Math.sin(time * 7 + i) * 5 : baseR - 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (personality === 'tentaclaw' || personality === 'kraken') {
      // Undulating ocean water-current ribbons wrapping behind Tentaclaw
      ctx.strokeStyle = isSpecial ? '#67E8F9' : 'rgba(45, 212, 191, 0.62)';
      ctx.lineWidth = isSpecial ? 5 : 3.2;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.ellipse(
          0,
          12,
          hitRadius + 24 + i * 16 + Math.sin(time * 2.5 + i) * 5,
          36 + i * 10,
          Math.sin(time * 1.4 + i) * 0.25,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    } else if (personality === 'cryonix' || personality === 'colossus') {
      // Spinning hexagonal glacial crystal seal
      ctx.rotate(time * (0.28 + charge * 0.45));
      ctx.strokeStyle = isSpecial ? '#FFFFFF' : 'rgba(186, 230, 253, 0.68)';
      ctx.lineWidth = 3.2;
      const r = hitRadius + 26;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (personality === 'nebulord' || personality === 'sentinel') {
      // Dual counter-rotating rainbow galactic halos for the Level 100 Final Boss!
      const rainbow = ['#38BDF8', '#A855F7', '#EC4899', '#FACC15', '#34D399', '#60A5FA'];
      for (let ring = 0; ring < 2; ring++) {
        ctx.save();
        const dir = ring === 0 ? 1 : -1;
        ctx.rotate((ring === 0 ? -0.26 : 0.28) + Math.sin(time * 1.2 + ring) * 0.08);
        const rx = hitRadius + 30 + ring * 18;
        const ry = 28 + ring * 12;
        const segLen = (Math.PI * 2) / rainbow.length;
        ctx.lineWidth = isSpecial ? 5.5 : ring === 0 ? 4 : 2.8;
        for (let s = 0; s < rainbow.length; s++) {
          const start = s * segLen + dir * time * (0.75 + ring * 0.35 + charge * 0.6);
          ctx.strokeStyle = isSpecial ? '#FEF08A' : rainbow[s];
          ctx.globalAlpha = ring === 0 ? 0.85 : 0.62;
          ctx.beginPath();
          ctx.ellipse(0, 4, rx, ry, 0, start, start + segLen * 0.86);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    } else if (personality === 'gummy') {
      // Bouncy pastel candy starburst halo
      ctx.rotate(time * (0.5 + charge * 0.5));
      ctx.strokeStyle = 'rgba(249, 168, 212, 0.62)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.arc(0, 4, hitRadius + 26 + Math.sin(time * 4.5) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (isSpecial || charge > 0.35) {
      // Bubble King rainbow royal aura ring during special charge / enraged states
      ctx.rotate(time * (0.9 + charge * 0.9));
      ctx.strokeStyle = isSpecial ? '#FFE66D' : weakLight;
      ctx.lineWidth = isSpecial ? 5.5 : 3.5;
      ctx.setLineDash([20, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, hitRadius + 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  private drawBossExpressionOverlay(
    ctx: CanvasRenderingContext2D,
    personality: BossPersonality,
    snap: BossAnimationSnapshot,
    drawSize: number,
    gaze?: { x: number; y: number }
  ): void {
    const isHit =
      snap.state === 'HIT' || snap.state === 'HEAVY_HIT' || snap.state === 'CRITICAL_HIT';
    const eyeY =
      personality === 'tentaclaw' || personality === 'kraken'
        ? -drawSize * 0.14
        : personality === 'cryonix' || personality === 'colossus'
        ? -drawSize * 0.17
        : personality === 'glopzilla' || personality === 'gummy'
        ? -drawSize * 0.19
        : personality === 'emberjaw'
        ? -drawSize * 0.19
        : personality === 'voltix'
        ? -drawSize * 0.21
        : personality === 'voidmancer'
        ? -drawSize * 0.22
        : personality === 'gravok'
        ? -drawSize * 0.18
        : personality === 'pyrocore'
        ? -drawSize * 0.22
        : personality === 'nebulord' || personality === 'sentinel'
        ? -drawSize * 0.12
        : -drawSize * 0.18;
    const eyeSpread =
      personality === 'voidmancer' || personality === 'gravok'
        ? drawSize * 0.044
        : personality === 'voltix'
        ? drawSize * 0.046
        : drawSize * 0.056;

    // Subtle live gaze-tracking specular glint so every boss appears to follow the player's aim/shot
    if (!isHit && snap.state !== 'DEATH' && gaze) {
      const gx = Math.max(-1, Math.min(1, gaze.x)) * drawSize * 0.014;
      const gy = Math.max(-1, Math.min(1, gaze.y)) * drawSize * 0.01;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.58;
      ctx.fillStyle = '#FFFFFF';
      for (const side of [-1, 1]) {
        const ex = side * eyeSpread + gx;
        const ey = eyeY + gy;
        ctx.beginPath();
        ctx.arc(ex, ey, Math.max(2.2, drawSize * 0.011), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle volumetric eye glow flares during enraged / attack / special states (preserves 3D sculpt detail)
    if (
      !isHit &&
      snap.state !== 'DEATH' &&
      (snap.healthStage === 'angry' ||
        snap.healthStage === 'critical' ||
        snap.state === 'ATTACK' ||
        snap.state === 'SPECIAL_ATTACK')
    ) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.6 + 0.4 * Math.sin(snap.idleTime * 11);
      const r = drawSize * (snap.state === 'SPECIAL_ATTACK' ? 0.078 : 0.056) * (0.9 + pulse * 0.22);
      const glowColor =
        snap.healthStage === 'critical'
          ? 'rgba(255, 65, 95, 0.78)'
          : snap.state === 'SPECIAL_ATTACK'
          ? 'rgba(255, 240, 140, 0.82)'
          : personality === 'voltix'
          ? 'rgba(34, 211, 238, 0.66)'
          : personality === 'cryonix' || personality === 'colossus'
          ? 'rgba(186, 230, 253, 0.68)'
          : personality === 'voidmancer'
          ? 'rgba(232, 121, 249, 0.66)'
          : 'rgba(255, 210, 90, 0.58)';
      for (const side of [-1, 1]) {
        const ex = side * eyeSpread;
        const g = ctx.createRadialGradient(ex, eyeY, 1, ex, eyeY, r);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.35, glowColor);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ex, eyeY, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Silhouette-hugging elemental surge arcs at angry/critical HP (preserves crisp 3D chest artwork)
    if (snap.healthStage === 'angry' || snap.healthStage === 'critical' || snap.state === 'DEATH') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.5 + 0.5 * Math.sin(snap.idleTime * (snap.healthStage === 'critical' ? 14 : 6));
      const arcColor =
        snap.state === 'DEATH'
          ? '#FFF59D'
          : personality === 'cryonix' || personality === 'colossus'
          ? '#BAE6FD'
          : personality === 'voltix'
          ? '#22D3EE'
          : personality === 'glopzilla'
          ? '#A3E635'
          : personality === 'voidmancer'
          ? '#E879F9'
          : personality === 'gravok'
          ? '#FBBF24'
          : personality === 'emberjaw' || personality === 'pyrocore'
          ? '#FB923C'
          : '#FF6B85';
      ctx.strokeStyle = arcColor;
      ctx.lineCap = 'round';

      if (snap.state === 'DEATH') {
        ctx.globalAlpha = 0.94;
        ctx.lineWidth = 4;
        const rays = 8;
        const baseR = drawSize * 0.1;
        const tipR = drawSize * (0.44 + (snap.deathProgress ?? 0) * 0.18);
        for (let i = 0; i < rays; i++) {
          const a = (i / rays) * Math.PI * 2 + snap.idleTime * 0.4;
          const mid = (baseR + tipR) * 0.52;
          const bend = (i % 2 === 0 ? 1 : -1) * 10;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * baseR, Math.sin(a) * baseR);
          ctx.quadraticCurveTo(
            Math.cos(a) * mid - Math.sin(a) * bend,
            Math.sin(a) * mid + Math.cos(a) * bend,
            Math.cos(a) * tipR,
            Math.sin(a) * tipR
          );
          ctx.stroke();
        }
      } else {
        const edgeR = drawSize * 0.34;
        ctx.globalAlpha = snap.healthStage === 'critical' ? 0.58 + pulse * 0.32 : 0.3 + pulse * 0.22;
        ctx.lineWidth = snap.healthStage === 'critical' ? 3 : 2;
        for (const side of [-1, 1]) {
          const startA = side > 0 ? -0.55 + pulse * 0.18 : Math.PI - 0.55 + pulse * 0.18;
          ctx.beginPath();
          ctx.arc(0, -drawSize * 0.04, edgeR, startA, startA + 1.05);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  private drawBossAmbientParticles(
    ctx: CanvasRenderingContext2D,
    personality: BossPersonality,
    snap: BossAnimationSnapshot,
    time: number
  ): void {
    const profile = BOSS_PERSONALITIES[personality];
    const count = snap.healthStage === 'critical' ? 14 : snap.healthStage === 'angry' ? 11 : 8;
    const speedBoost = 1 + snap.chargeIntensity * 0.95;

    ctx.save();
    for (let i = 0; i < count; i++) {
      const m = this.bossAmbientMotes[i];
      const ang = m.angle + time * m.speed * speedBoost;
      const rx = m.radius + Math.sin(time * m.bobSpeed + m.phase) * m.bobAmp;
      const ry = m.radius * 0.68 + Math.cos(time * m.bobSpeed * 0.8 + m.phase) * m.bobAmp;
      const px = Math.cos(ang) * rx;
      const py = Math.sin(ang) * ry - 6;
      const twinkle = 0.45 + 0.55 * Math.sin(time * 3.8 + m.phase);
      const r = m.size * (0.78 + twinkle * 0.42);
      ctx.globalAlpha = twinkle * (snap.state === 'SPECIAL_ATTACK' ? 0.98 : 0.78);
      ctx.fillStyle = m.alt ? profile.accentParticleHex : profile.auraParticleHex;

      if ((personality === 'cryonix' || personality === 'colossus') && i % 2 === 0) {
        // Diamond ice crystal mote
        ctx.beginPath();
        ctx.moveTo(px, py - r * 1.3);
        ctx.lineTo(px + r, py);
        ctx.lineTo(px, py + r * 1.3);
        ctx.lineTo(px - r, py);
        ctx.closePath();
        ctx.fill();
      } else if ((personality === 'nebulord' || personality === 'sentinel' || personality === 'voltix') && i % 2 === 0) {
        // Tiny electric / cosmic spark star
        ctx.beginPath();
        ctx.moveTo(px, py - r * 1.4);
        ctx.lineTo(px + r * 0.45, py - r * 0.45);
        ctx.lineTo(px + r * 1.4, py);
        ctx.lineTo(px + r * 0.45, py + r * 0.45);
        ctx.lineTo(px, py + r * 1.4);
        ctx.lineTo(px - r * 0.45, py + r * 0.45);
        ctx.lineTo(px - r * 1.4, py);
        ctx.lineTo(px - r * 0.45, py - r * 0.45);
        ctx.closePath();
        ctx.fill();
      } else if (personality === 'emberjaw' || personality === 'pyrocore') {
        // Rising glowing ember spark
        ctx.beginPath();
        ctx.moveTo(px, py - r * 1.5);
        ctx.lineTo(px + r * 0.72, py);
        ctx.lineTo(px, py + r * 0.9);
        ctx.lineTo(px - r * 0.72, py);
        ctx.closePath();
        ctx.fill();
      } else {
        // Glossy floating bubble / toxic droplet / void orb mote
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        if (
          personality === 'bubble_king' ||
          personality === 'tentaclaw' ||
          personality === 'kraken' ||
          personality === 'glopzilla'
        ) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private drawBoss(
    ctx: CanvasRenderingContext2D,
    boss: NonNullable<RenderSceneState['boss']>,
    time: number
  ): void {
    const snap = boss.animSnapshot;
    const personality = snap?.personality ?? (boss.worldId === 'forest' ? 'bubble_king' : 'kraken');
    const profile = BOSS_PERSONALITIES[personality];
    const healthStage = snap?.healthStage ?? (boss.defeated ? 'defeated' : 'normal');
    const isAttack = snap ? snap.state === 'ATTACK' : boss.animState === 'attack';
    const isSpecial = snap ? snap.state === 'SPECIAL_ATTACK' : boss.animState === 'special';
    const isDeath = snap ? snap.state === 'DEATH' : boss.animState === 'death';
    const isHit = snap
      ? snap.state === 'HIT' || snap.state === 'HEAVY_HIT' || snap.state === 'CRITICAL_HIT'
      : boss.animState === 'damage';
    const weakPalette = BUBBLE_PALETTE[boss.weakColor];
    const charge = snap?.chargeIntensity ?? (boss.phase === 3 ? 1 : boss.phase === 2 ? 0.5 : 0);

    const floatY = isDeath
      ? -(snap?.deathProgress ?? 0) * 28
      : Math.sin((snap?.idleTime ?? time) * 2.4) * profile.floatAmp;

    const jitterMag = (snap?.jitter ?? 0) * 8;
    const jx = jitterMag > 0 ? Math.sin(time * 74) * jitterMag : 0;
    const jy = jitterMag > 0 ? Math.cos(time * 63) * jitterMag * 0.7 : 0;

    // Position the giant boss right inside the center of the board arena (replacing the bubble wall).
    const centerX = boss.x + (snap?.recoilX ?? 0) + jx;
    const centerY = boss.y + floatY + (snap?.recoilY ?? 0) + jy;
    const drawSize = isSpecial ? boss.drawSize * 1.07 : boss.drawSize;

    const stageColor =
      healthStage === 'critical'
        ? '#FF3B5C'
        : healthStage === 'angry'
        ? '#FB7185'
        : healthStage === 'aggressive'
        ? '#FBBF24'
        : boss.accentHex;

    ctx.save();
    ctx.translate(centerX, centerY);

    // Grounded elliptical arcane arena floor pedestal & height-reactive shadow anchoring the giant boss
    if (!boss.defeated) {
      const shadowScale = 1 - Math.max(-10, Math.min(10, floatY)) * 0.012;
      const floorY = boss.hitRadius + 24 - floatY * 0.45;
      const shadowRx = (boss.hitRadius + 28) * shadowScale;
      const shadowRy = 26 * shadowScale;
      const shadow = ctx.createRadialGradient(0, floorY, 12, 0, floorY, shadowRx + 14);
      shadow.addColorStop(0, `rgba(8, 4, 22, ${0.68 * shadowScale})`);
      shadow.addColorStop(0.65, `rgba(12, 6, 30, ${0.28 * shadowScale})`);
      shadow.addColorStop(1, 'rgba(12, 6, 26, 0)');
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.ellipse(0, floorY, shadowRx + 10, shadowRy + 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Perspective arcane floor pedestal with luminous counter-rotating rune rings
      ctx.save();
      ctx.translate(0, floorY);
      ctx.scale(1, 0.34);
      ctx.globalCompositeOperation = 'lighter';

      ctx.strokeStyle = healthStage === 'critical' ? '#FF4D6D' : boss.accentHex;
      ctx.globalAlpha = 0.38 + charge * 0.24;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, shadowRx * 0.94, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.rotate(time * (0.65 + charge * 0.9));
      ctx.strokeStyle = healthStage === 'critical' ? '#FF8FA3' : weakPalette.light;
      ctx.globalAlpha = 0.68;
      ctx.lineWidth = 3.2;
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, shadowRx * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(-time * (0.45 + charge * 0.55));
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 22]);
      ctx.beginPath();
      ctx.arc(0, 0, shadowRx * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    // Pulsing massive aura reacting to health stage, hit flash & special attack charging
    const auraRadius = isSpecial
      ? boss.hitRadius + 72
      : isHit
      ? boss.hitRadius + 56
      : boss.hitRadius + 40 + charge * 18 + Math.sin(time * (3.4 + charge * 3.5)) * 9;
    const aura = ctx.createRadialGradient(0, 4, 24, 0, 4, auraRadius);
    const auraTint = isHit
      ? snap?.flashColor === 'cyan'
        ? 'rgba(103, 232, 249, 0.72)'
        : snap?.flashColor === 'white'
        ? 'rgba(255, 255, 255, 0.68)'
        : 'rgba(255, 72, 96, 0.72)'
      : isSpecial
      ? 'rgba(255, 214, 70, 0.68)'
      : `${stageColor}8A`;
    aura.addColorStop(0, auraTint);
    aura.addColorStop(0.55, `${weakPalette.main}36`);
    aura.addColorStop(1, `${boss.accentHex}00`);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 4, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    // Boss-specific animated ring / halo behind the character
    if (!boss.defeated) {
      this.drawBossPersonalityBackFx(
        ctx,
        personality,
        boss.hitRadius,
        time,
        charge,
        weakPalette.light,
        isSpecial
      );
    }

    // Expanding shockwave ring during Attack / Special / Death / Stage-Transition bursts
    const showStagePulse = (snap?.stageTransitionFlash ?? 0) > 0.05;
    if (isSpecial || isAttack || isDeath || showStagePulse) {
      const tAnim = snap?.stateTime ?? boss.animTime;
      const ringProgress = showStagePulse
        ? 1 - (snap?.stageTransitionFlash ?? 0)
        : Math.min(1, (tAnim * (isDeath ? 0.9 : 1.45)) % 1);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - ringProgress) * 0.9;
      ctx.strokeStyle = isDeath
        ? '#FFE66D'
        : showStagePulse
        ? stageColor
        : isSpecial
        ? '#FFF08A'
        : boss.accentHex;
      ctx.lineWidth = Math.max(3, (1 - ringProgress) * 13);
      ctx.beginPath();
      ctx.arc(0, 0, 56 + ringProgress * (isDeath ? 175 : 132), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ambient floating magical particles behind/around boss
    if (!boss.defeated) {
      this.drawBossAmbientParticles(ctx, personality, snap ?? ({
        state: 'IDLE',
        spriteSheet: 'idle',
        personality,
        healthStage,
        healthRatio: boss.healthRatio,
        stateTime: boss.animTime,
        idleTime: time,
        transitionBlend: 0,
        recoilX: 0,
        recoilY: 0,
        scaleX: 1,
        scaleY: 1,
        tiltRad: 0,
        flashIntensity: 0,
        flashColor: 'none',
        blinkFactor: 0,
        expression: 'neutral',
        chargeIntensity: charge,
        deathProgress: 0,
        hitCount: 0,
        stageTransitionFlash: 0,
        alpha: 1,
        lastImpactDirX: 0,
        lastImpactDirY: -1,
        jitter: 0,
      }), time);
    }

    // Draw orbiting weak-color orbs cleanly around the floor pedestal BELOW the boss silhouette
    const drawWeakOrbitOrbs = (frontPass: boolean) => {
      if (boss.defeated) return;
      const orbitCount = 3;
      const orbitRx = boss.hitRadius + 46;
      const orbitRy = 16;
      const orbitCenterY = boss.hitRadius + 24;
      const orbitSpeed = 1.45 + charge * 0.75;
      for (let i = 0; i < orbitCount; i++) {
        const ang = time * orbitSpeed + (i * Math.PI * 2) / orbitCount;
        const depthSin = Math.sin(ang);
        const isFront = depthSin >= 0;
        if (isFront !== frontPass) continue;
        const depthScale = 0.8 + (depthSin + 1) * 0.16;
        const bx = Math.cos(ang) * orbitRx;
        const by = depthSin * orbitRy + orbitCenterY;
        const br = (9.6 + Math.sin(time * 5 + i) * 1.0) * depthScale;

        // Luminous fading comet trail behind each weak-color orb
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (let seg = 1; seg <= 3; seg++) {
          const prevA = ang - seg * 0.16;
          const nextA = ang - (seg - 1) * 0.16;
          ctx.strokeStyle = weakPalette.light;
          ctx.globalAlpha = (isFront ? 0.36 : 0.18) * (1 - seg * 0.25);
          ctx.lineWidth = Math.max(1.5, br * (0.52 - seg * 0.12));
          ctx.beginPath();
          ctx.moveTo(Math.cos(prevA) * orbitRx, Math.sin(prevA) * orbitRy + orbitCenterY);
          ctx.lineTo(Math.cos(nextA) * orbitRx, Math.sin(nextA) * orbitRy + orbitCenterY);
          ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = isFront ? 1 : 0.78;
        ctx.shadowColor = weakPalette.main;
        ctx.shadowBlur = isFront ? 12 : 5;
        const orbGrad = ctx.createRadialGradient(bx - br * 0.36, by - br * 0.36, 1.5, bx, by, br);
        orbGrad.addColorStop(0, '#FFFFFF');
        orbGrad.addColorStop(0.32, weakPalette.light);
        orbGrad.addColorStop(0.78, weakPalette.main);
        orbGrad.addColorStop(1, weakPalette.dark);
        ctx.fillStyle = orbGrad;
        ctx.strokeStyle = isFront ? '#FFF9C4' : `${weakPalette.light}CC`;
        ctx.lineWidth = isFront ? 2 : 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.ellipse(bx - br * 0.32, by - br * 0.38, br * 0.28, br * 0.14, -0.5, 0, Math.PI * 2);
        ctx.fill();

        // Pulsing cross-star glint on foreground orbs signaling 2x weak color
        if (isFront) {
          const gs = 3.6 + Math.sin(time * 7 + i * 2) * 1.1;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(bx, by - gs);
          ctx.lineTo(bx + gs * 0.28, by - gs * 0.28);
          ctx.lineTo(bx + gs, by);
          ctx.lineTo(bx + gs * 0.28, by + gs * 0.28);
          ctx.lineTo(bx, by + gs);
          ctx.lineTo(bx - gs * 0.28, by + gs * 0.28);
          ctx.lineTo(bx - gs, by);
          ctx.lineTo(bx - gs * 0.28, by - gs * 0.28);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    };

    const pose: BossCombatPose = boss.combatPose ?? {
      threat: 0,
      guardPulse: 0,
      dodgeDir: 0,
      aimX: boss.gaze?.x ?? 0,
      aimY: boss.gaze?.y ?? 1,
    };

    // Draw unique silhouette ornament (halo, horns, eclipse, crown, spires, petals, prism) behind extended bosses
    if (!boss.defeated && boss.ornament && boss.ornament !== 'none') {
      this.drawBossOrnament(ctx, boss.ornament, boss.hitRadius, time, boss.accentHex);
    }

    // Draw articulated wings / tentacles / cape / pylons / rock shards behind the boss body
    drawArticulatedBossLimbs(ctx, personality, 'back', drawSize, time, snap, pose, boss.accentHex);

    drawWeakOrbitOrbs(false);

    // Draw the high-resolution 3D sculpted boss render using articulated body slices + moving limbs
    const scaleX = snap?.scaleX ?? 1;
    const scaleY = snap?.scaleY ?? 1;
    const tiltRad = snap?.tiltRad ?? 0;
    const alpha = snap?.alpha ?? 1;
    const portraitCanvas = boss.portraitUrl
      ? this.getBossPortraitCanvas(boss.portraitUrl, boss.portraitFilter)
      : null;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.rotate(tiltRad);
    ctx.scale(scaleX, scaleY);

    if (portraitCanvas) {
      const renderSize = drawSize * 1.06;
      const half = renderSize / 2;

      // Grounded 3D rim light & ambient occlusion shadow behind the articulated silhouette
      ctx.save();
      ctx.shadowColor = isHit
        ? snap?.flashColor === 'cyan'
          ? 'rgba(103, 232, 249, 0.95)'
          : snap?.flashColor === 'gold'
          ? 'rgba(255, 224, 102, 0.95)'
          : 'rgba(255, 59, 92, 0.95)'
        : isSpecial
        ? 'rgba(255, 230, 109, 0.92)'
        : pose.threat > 0.35
        ? 'rgba(255, 240, 130, 0.85)'
        : `${stageColor}B8`;
      ctx.shadowBlur = isSpecial ? 32 : isHit || pose.guardPulse > 0.25 ? 28 : 20;
      ctx.shadowOffsetY = 8;
      drawArticulatedBossPortrait(ctx, portraitCanvas, renderSize, time, snap, pose);
      ctx.restore();

      // Silhouette flash overlay for crisp impact feedback on every 3D boss
      const flashStrength = snap?.flashIntensity ?? 0;
      if (flashStrength > 0.04 && snap && snap.flashColor !== 'none') {
        const tintCanvas = this.getBossTintCanvas(portraitCanvas, snap.flashColor);
        if (tintCanvas) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.85, flashStrength * 0.72) * alpha;
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(tintCanvas, -half, -half - 6, renderSize, renderSize);
          ctx.restore();
        }
      }

      // Subtle volumetric rim-sheen + warm bottom bounce light makes the 3D sculpt pop realistically
      if (!boss.defeated) {
        const rimGrad = ctx.createRadialGradient(
          -renderSize * 0.2,
          -renderSize * 0.24,
          6,
          0,
          0,
          renderSize * 0.44
        );
        rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
        rimGrad.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
        rimGrad.addColorStop(1, `${boss.accentHex}1F`);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.arc(0, -renderSize * 0.02, renderSize * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const bellyGlowR = renderSize * (0.2 + Math.sin(time * 3.2) * 0.015 + charge * 0.03 + pose.threat * 0.03);
        const bellyGrad = ctx.createRadialGradient(0, renderSize * 0.08, 4, 0, renderSize * 0.08, bellyGlowR);
        bellyGrad.addColorStop(0, `${weakPalette.light}78`);
        bellyGrad.addColorStop(0.5, `${boss.accentHex}30`);
        bellyGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = bellyGrad;
        ctx.beginPath();
        ctx.arc(0, renderSize * 0.08, bellyGlowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Reactive defensive energy brace arc curving in front of boss when shot is approaching
      if (!boss.defeated && (pose.threat > 0.25 || pose.guardPulse > 0.2)) {
        const braceAlpha = Math.min(0.85, Math.max(pose.threat * 0.65, pose.guardPulse * 0.9));
        ctx.save();
        ctx.strokeStyle = pose.guardPulse > 0.25 ? '#FFF59D' : `${boss.accentHex}`;
        ctx.globalAlpha = braceAlpha * alpha;
        ctx.lineWidth = 4 + pose.guardPulse * 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 12, boss.hitRadius + 10, Math.PI * 0.18, Math.PI * 0.82);
        ctx.stroke();
        ctx.restore();
      }

      if (snap) {
        this.drawBossExpressionOverlay(ctx, personality, snap, renderSize, boss.gaze);
      }
    } else {
      // Seamless loading fallback while the 3D PNG sprite decodes
      drawLivingBubbleBoss(ctx, personality, drawSize, time, snap, boss.gaze);
    }

    // Draw articulated moving front arms / claws / fists / gauntlets reacting to every shot & hit
    drawArticulatedBossLimbs(ctx, personality, 'front', drawSize, time, snap, pose, boss.accentHex);

    ctx.restore();

    // Draw the front half of orbiting weak-color orbs passing in front of the 3D boss
    drawWeakOrbitOrbs(true);

    ctx.restore();
  }

  private drawBossShieldRing(
    ctx: CanvasRenderingContext2D,
    boss: NonNullable<RenderSceneState['boss']>,
    shieldBubbles: BossShieldBubble[],
    ringRotation: number,
    skin: BubbleSkinId,
    showSymbols: boolean,
    time: number
  ): void {
    const profile = boss.shieldProfile;
    const shieldTime = boss.shieldTime ?? time;
    const formation = profile?.formation ?? 'orbit_ring';
    const trackColor = profile?.trackColor ?? boss.accentHex;
    const rx = profile?.ringRadiusX ?? BOSS_SHIELD_RING_RADIUS;
    const ry = profile?.ringRadiusY ?? BOSS_SHIELD_RING_RADIUS * 0.9;

    const effectiveTrackColor = boss.accentHex || trackColor;

    // 1. Unique energy track & structural barrier behind each boss's protective bubbles
    ctx.save();
    if (formation === 'orbit_ring') {
      // Bubble King: solid royal gilded crown-band halo with diamond node studs
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.36)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `${effectiveTrackColor}88`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 14]);
      ctx.lineDashOffset = -time * 16;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, rx + 7, ry + 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (formation === 'front_arc') {
      // Emberjaw: curved molten firewall gate directly beneath the boss with flickering flame tongues
      const sway = profile ? Math.sin(shieldTime * profile.swaySpeed) * profile.swayAmp : 0;
      const startA = Math.PI / 2 - Math.PI * 0.38 + sway;
      const endA = Math.PI / 2 + Math.PI * 0.38 + sway;
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.52)';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, rx, ry, 0, startA, endA);
      ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -time * 48;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, rx, ry, 0, startA, endA);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (formation === 'dual_rings' && profile) {
      // Voltix: twin counter-rotating magnetic dynamo tracks
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.58)';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = time * 30;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, profile.ringRadiusX, profile.ringRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 10]);
      ctx.lineDashOffset = -time * 44;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, profile.innerRadiusX, profile.innerRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (formation === 'breathing_lobes') {
      // Glopzilla: pulsing organic scalloped toxic-slime membrane ring
      ctx.strokeStyle = 'rgba(132, 204, 22, 0.52)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      const segs = 72;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const wobble = Math.sin(a * 7 + time * 3.4) * 7;
        const px = boss.x + Math.cos(a) * (rx + wobble);
        const py = boss.y + Math.sin(a) * (ry + wobble * 0.85);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = '#ECFCCB';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (formation === 'hex_prism') {
      // Cryonix: crisp faceted hexagonal ice fortress wall connecting all 6 crystal vertices
      const sorted = this.shieldSortScratch;
      sorted.length = 0;
      for (let i = 0; i < shieldBubbles.length; i++) sorted.push(shieldBubbles[i]);
      sorted.sort((a, b) => a.slot - b.slot);
      if (sorted.length >= 2) {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.68)';
        ctx.lineWidth = 7;
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        sorted.forEach((b, idx) => {
          const p = getBossShieldBubblePos(boss.x, boss.y, b, ringRotation, profile, shieldTime);
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else if (formation === 'phase_ring') {
      // Voidmancer: double counter-rotating portal rune circles (no shared solid ring with Bubble King)
      ctx.strokeStyle = 'rgba(217, 70, 239, 0.45)';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([6, 14]);
      ctx.lineDashOffset = -time * 38;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, rx + 4, ry + 3, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(240, 171, 252, 0.62)';
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 20]);
      ctx.lineDashOffset = time * 26;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, rx - 4, ry - 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (formation === 'heavy_plates') {
      // Gravok: angular forged-stone & amber runic bastion track
      const sorted = this.shieldSortScratch;
      sorted.length = 0;
      for (let i = 0; i < shieldBubbles.length; i++) sorted.push(shieldBubbles[i]);
      sorted.sort((a, b) => a.slot - b.slot);
      if (sorted.length >= 2) {
        ctx.strokeStyle = 'rgba(87, 83, 78, 0.85)';
        ctx.lineWidth = 10;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        sorted.forEach((b, idx) => {
          const p = getBossShieldBubblePos(boss.x, boss.y, b, ringRotation, profile, shieldTime);
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -time * 22;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (formation === 'figure_eight' && profile) {
      // Pyrocore: glowing crimson-gold infinity ribbon (∞) sweeping cleanly beneath the boss
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * Math.PI * 2;
        const px = boss.x + Math.cos(t) * profile.ringRadiusX;
        const py = boss.y + Math.sin(t) * Math.cos(t) * 2 * profile.ringRadiusY + 132;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -time * 54;
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (formation === 'spiral_arms') {
      // Tentaclaw: two thick turquoise-purple curved tentacle vines holding the bubble arms
      for (const arm of [0, 1]) {
        const armBubbles = shieldBubbles
          .filter((b) => b.groupIndex === arm)
          .sort((a, b) => a.slot - b.slot);
        if (armBubbles.length === 0) continue;
        const baseX = boss.x + (arm === 0 ? -52 : 52);
        const baseY = boss.y + 18;
        ctx.strokeStyle = arm === 0 ? 'rgba(6, 182, 212, 0.78)' : 'rgba(139, 92, 246, 0.78)';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        for (const b of armBubbles) {
          const p = getBossShieldBubblePos(boss.x, boss.y, b, ringRotation, profile, shieldTime);
          ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([4, 12]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (formation === 'galactic_layers' && profile) {
      // Nebulord: rainbow outer halo + tilted golden Saturn ring + inner star ring
      const prismGrad = ctx.createLinearGradient(
        boss.x - profile.ringRadiusX,
        boss.y,
        boss.x + profile.ringRadiusX,
        boss.y
      );
      prismGrad.addColorStop(0, 'rgba(99, 102, 241, 0.78)');
      prismGrad.addColorStop(0.35, 'rgba(232, 121, 249, 0.82)');
      prismGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.82)');
      prismGrad.addColorStop(1, 'rgba(253, 224, 71, 0.82)');
      ctx.strokeStyle = prismGrad;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, profile.ringRadiusX, profile.ringRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.56)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, profile.ringRadiusX + 12, profile.ringRadiusY * 0.44, -0.28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = time * 30;
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y, profile.innerRadiusX, profile.innerRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. Connector effects between shield bubbles (unique per boss!)
    if (formation === 'dual_rings' || formation === 'galactic_layers') {
      ctx.strokeStyle = formation === 'dual_rings' ? 'rgba(125, 211, 252, 0.82)' : 'rgba(253, 224, 71, 0.48)';
      ctx.lineWidth = formation === 'dual_rings' ? 2.6 : 1.8;
      for (const outer of shieldBubbles) {
        if (outer.ringLayer !== 'outer') continue;
        const inner = shieldBubbles.find((b) => b.ringLayer === 'inner' && b.groupIndex === outer.groupIndex);
        if (!inner) continue;
        const p1 = getBossShieldBubblePos(boss.x, boss.y, outer, ringRotation, profile, shieldTime);
        const p2 = getBossShieldBubblePos(boss.x, boss.y, inner, ringRotation, profile, shieldTime);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        if (formation === 'dual_rings') {
          const mx = (p1.x + p2.x) * 0.5 + Math.sin(time * 32 + outer.id) * 8;
          const my = (p1.y + p2.y) * 0.5 + Math.cos(time * 28 + outer.id) * 8;
          ctx.lineTo(mx, my);
        }
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    } else if (formation === 'breathing_lobes') {
      // Glopzilla: thick stretchy neon-green slime bridges curving between neighbors
      const sorted = this.shieldSortScratch;
      sorted.length = 0;
      for (let i = 0; i < shieldBubbles.length; i++) sorted.push(shieldBubbles[i]);
      sorted.sort((a, b) => a.slot - b.slot);
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.58)';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < sorted.length; i++) {
        const a = sorted[i];
        const b = sorted[(i + 1) % sorted.length];
        const pa = getBossShieldBubblePos(boss.x, boss.y, a, ringRotation, profile, shieldTime);
        const pb = getBossShieldBubblePos(boss.x, boss.y, b, ringRotation, profile, shieldTime);
        if (Math.hypot(pb.x - pa.x, pb.y - pa.y) <= rx * 1.45) {
          const mx = (pa.x + pb.x) * 0.5;
          const my = (pa.y + pb.y) * 0.5 + Math.sin(time * 4 + i) * 6;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.quadraticCurveTo(mx, my, pb.x, pb.y);
          ctx.stroke();
        }
      }
    } else if (formation === 'phase_ring') {
      // Voidmancer: arcane glowing link only between currently SOLID phased-in bubbles
      const sorted = this.shieldSortScratch;
      sorted.length = 0;
      for (let i = 0; i < shieldBubbles.length; i++) sorted.push(shieldBubbles[i]);
      sorted.sort((a, b) => a.angle - b.angle);
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 7]);
      ctx.lineDashOffset = -time * 36;
      for (let i = 0; i < sorted.length; i++) {
        const a = sorted[i];
        const b = sorted[(i + 2) % sorted.length];
        if (
          isBossShieldBubblePhased(a, profile, shieldTime) ||
          isBossShieldBubblePhased(b, profile, shieldTime)
        ) {
          continue;
        }
        const pa = getBossShieldBubblePos(boss.x, boss.y, a, ringRotation, profile, shieldTime);
        const pb = getBossShieldBubblePos(boss.x, boss.y, b, ringRotation, profile, shieldTime);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    ctx.restore();

    // 3. Render each protective bubble with formation-specific armor shell, phasing, wobble, & themed HP pips
    for (const bubble of shieldBubbles) {
      const pos = getBossShieldBubblePos(boss.x, boss.y, bubble, ringRotation, profile, shieldTime);
      const phased = isBossShieldBubblePhased(bubble, profile, shieldTime);
      const wobblePhase = bubble.wobble > 0 ? Math.sin(time * 38 + bubble.id) * bubble.wobble : 0;
      const sx = 1 + wobblePhase * 0.16;
      const sy = 1 - wobblePhase * 0.14;
      const r = bubble.radius;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.scale(sx, sy);
      if (phased) {
        ctx.globalAlpha = 0.28;
      }

      // Soft drop shadow so each shield bubble floats clearly outside the boss
      ctx.fillStyle = 'rgba(12, 10, 28, 0.34)';
      ctx.beginPath();
      ctx.arc(2, 5, r + 1, 0, Math.PI * 2);
      ctx.fill();

      // Formation-tinted protective aura halo
      const shieldRim = ctx.createRadialGradient(0, 0, r * 0.68, 0, 0, r + 7);
      shieldRim.addColorStop(0, 'rgba(255, 255, 255, 0)');
      shieldRim.addColorStop(
        0.72,
        bubble.cracked ? 'rgba(255, 190, 120, 0.62)' : `${effectiveTrackColor}99`
      );
      shieldRim.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = shieldRim;
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.fill();

      // ---- UNIQUE BACK ARMOR SHELLS ----
      if (formation === 'heavy_plates') {
        // Gravok: chunky carved octagonal stone monolith slab (fixes 4-HP slab color!)
        ctx.save();
        ctx.fillStyle =
          bubble.hp >= 4
            ? '#44403C'
            : bubble.hp === 3
            ? '#57534E'
            : bubble.hp === 2
            ? '#78716C'
            : '#92400E';
        ctx.strokeStyle = bubble.hp === 1 ? '#FEF08A' : '#F59E0B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI * 2) / 8 + Math.PI / 8;
          const vx = Math.cos(a) * (r + 4.5);
          const vy = Math.sin(a) * (r + 4.5);
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (formation === 'front_arc') {
        // Emberjaw: flickering molten flame collar & upward licks
        const f = Math.sin(time * 14 + bubble.id) * 2.5;
        ctx.fillStyle = 'rgba(249, 115, 22, 0.82)';
        ctx.beginPath();
        ctx.moveTo(-r * 0.68, -r * 0.35);
        ctx.lineTo(-r * 0.38, -r - 7 - f);
        ctx.lineTo(0, -r * 0.65);
        ctx.lineTo(r * 0.38, -r - 8 + f);
        ctx.lineTo(r * 0.68, -r * 0.35);
        ctx.closePath();
        ctx.fill();
      } else if (formation === 'breathing_lobes') {
        // Glopzilla: dripping slime droplet dangling underneath each bubble
        const dripLen = 5 + Math.sin(time * 5 + bubble.id * 1.4) * 3;
        ctx.fillStyle = '#84CC16';
        ctx.beginPath();
        ctx.moveTo(-5, r * 0.65);
        ctx.quadraticCurveTo(0, r + dripLen + 6, 5, r * 0.65);
        ctx.closePath();
        ctx.fill();
      } else if (formation === 'phase_ring') {
        // Voidmancer: swirling magenta portal halo behind every bubble
        ctx.save();
        ctx.rotate(time * (phased ? 1.5 : 3.4) + bubble.id);
        ctx.strokeStyle = phased ? 'rgba(245, 208, 254, 0.7)' : '#E879F9';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r + 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Reuse the game's high-gloss 3D bubble renderer at exact shield radius
      this.drawGlossyBubble(ctx, 0, 0, r, bubble.color, skin, showSymbols, time, undefined, bubble.cracked);

      // ---- UNIQUE FRONT ARMOR OVERLAYS ----
      if (formation === 'orbit_ring') {
        // Bubble King: tiny gilded royal 3-point crown perched atop each shield bubble
        const cy = -r - 1;
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#713F12';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-7, cy + 2);
        ctx.lineTo(-8, cy - 5);
        ctx.lineTo(-3, cy - 1);
        ctx.lineTo(0, cy - 7);
        ctx.lineTo(3, cy - 1);
        ctx.lineTo(8, cy - 5);
        ctx.lineTo(7, cy + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (formation === 'hex_prism') {
        // Cryonix: faceted icy snowflake crystal armor rim with 6 tiny spikes
        ctx.strokeStyle = bubble.cracked ? 'rgba(255, 244, 214, 0.92)' : 'rgba(224, 242, 254, 0.95)';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI * 2) / 6 + Math.PI / 6;
          const vx = Math.cos(a) * (r + 3.2);
          const vy = Math.sin(a) * (r + 3.2);
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI * 2) / 6 + Math.PI / 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (r + 2.5), Math.sin(a) * (r + 2.5));
          ctx.lineTo(Math.cos(a) * (r + 7.5), Math.sin(a) * (r + 7.5));
          ctx.stroke();
        }
      } else if (formation === 'dual_rings') {
        // Voltix: twin spinning electric coil brackets framing every bubble
        ctx.save();
        ctx.rotate(time * 3.2 + bubble.id);
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 4.5, -0.55, 0.55);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r + 4.5, Math.PI - 0.55, Math.PI + 0.55);
        ctx.stroke();
        ctx.restore();
      } else if (formation === 'spiral_arms') {
        // Tentaclaw: subtle swirling aqua whirlpool arc wrapping each pearl shield bubble
        ctx.save();
        ctx.rotate(-time * 2.8 + bubble.id);
        ctx.strokeStyle = 'rgba(165, 243, 252, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 1.15);
        ctx.stroke();
        ctx.restore();
      } else if (formation === 'figure_eight') {
        // Pyrocore: counter-spinning crimson-gold containment reticle
        ctx.save();
        ctx.rotate(time * 4.2 + bubble.id);
        ctx.strokeStyle = '#FCD34D';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, r + 5, r * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (formation === 'galactic_layers') {
        // Nebulord: tilted golden Saturn ring + mini star glint around every cosmic bubble
        ctx.save();
        ctx.rotate(-0.45 + Math.sin(time * 1.5 + bubble.id) * 0.15);
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, r + 6.5, r * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Clear fracture lines when damaged/cracked (heavier cracks for 1-HP Gravok plates)
      if (bubble.cracked) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 252, 235, 0.96)';
        ctx.lineWidth = bubble.hp === 1 && bubble.maxHp >= 3 ? 2.5 : 1.9;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, -r * 0.25);
        ctx.lineTo(-r * 0.12, r * 0.05);
        ctx.lineTo(r * 0.18, -r * 0.18);
        ctx.lineTo(r * 0.52, r * 0.22);
        if (bubble.hp === 1) {
          ctx.moveTo(-r * 0.12, r * 0.05);
          ctx.lineTo(-r * 0.28, r * 0.52);
          ctx.moveTo(r * 0.18, -r * 0.18);
          ctx.lineTo(r * 0.05, -r * 0.58);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Outer protective rim (dashed when Voidmancer bubble is phased out & pass-through!)
      ctx.strokeStyle = phased
        ? 'rgba(245, 208, 254, 0.95)'
        : bubble.cracked
        ? 'rgba(255, 240, 180, 0.92)'
        : `${effectiveTrackColor}DD`;
      ctx.lineWidth = phased ? 2.2 : bubble.cracked ? 2.1 : 1.8;
      if (phased) ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 1.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Themed durability HP pips below every 3+ HP shield bubble
      if (bubble.maxHp >= 3 && !phased) {
        const pipGap = 6.5;
        const startX = -((bubble.maxHp - 1) * pipGap) / 2;
        for (let h = 0; h < bubble.maxHp; h++) {
          ctx.fillStyle = h < bubble.hp ? effectiveTrackColor : 'rgba(15, 23, 42, 0.7)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(startX + h * pipGap, r - 2.5, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.restore();
    }
  }

  private drawBossPlaceholder(ctx: CanvasRenderingContext2D, accentHex: string): void {
    const body = ctx.createRadialGradient(-10, -14, 4, 0, 0, 44);
    body.addColorStop(0, '#FFFFFF');
    body.addColorStop(0.45, accentHex);
    body.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  private getBossPortraitCanvas(url: string, filterCss?: string): HTMLCanvasElement | null {
    const key = filterCss ? `${url}|${filterCss}` : url;
    const existing = this.bossPortraitCache.get(key);
    if (existing) return existing;
    if (typeof document === 'undefined' || typeof Image === 'undefined') return null;

    let img = this.bossPortraits.get(url);
    if (!img) {
      img = new Image();
      img.src = url;
      this.bossPortraits.set(url, img);
    }
    if (!img.complete || img.naturalWidth <= 0) return null;

    // Keep the filtered portrait cache bounded so memory stays tiny across long sessions.
    if (this.bossPortraitCache.size >= 16) {
      const oldestKey = this.bossPortraitCache.keys().next().value;
      if (oldestKey) this.bossPortraitCache.delete(oldestKey);
    }

    const size = 512;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const offCtx = off.getContext('2d');
    if (!offCtx) return null;
    offCtx.imageSmoothingEnabled = true;
    offCtx.imageSmoothingQuality = 'high';
    if (filterCss && 'filter' in offCtx) {
      offCtx.filter = filterCss;
    }
    offCtx.drawImage(img, 0, 0, size, size);
    if ('filter' in offCtx) offCtx.filter = 'none';
    this.bossPortraitCache.set(key, off);
    return off;
  }

  private drawBossOrnament(
    ctx: CanvasRenderingContext2D,
    ornament: NonNullable<NonNullable<RenderSceneState['boss']>['ornament']>,
    hitRadius: number,
    time: number,
    accentHex: string
  ): void {
    ctx.save();
    const r = hitRadius + 18;
    if (ornament === 'halo') {
      // Luminous layered sunburst halo with soft additive bloom & diamond points
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(time * 0.36);
      ctx.globalCompositeOperation = 'lighter';

      const hg = ctx.createRadialGradient(0, 0, r * 0.82, 0, 0, r + 24);
      hg.addColorStop(0, 'rgba(254, 240, 138, 0)');
      hg.addColorStop(0.55, 'rgba(254, 240, 138, 0.36)');
      hg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, r + 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.52;
      ctx.beginPath();
      ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        const len = i % 2 === 0 ? 18 : 10;
        const w = i % 2 === 0 ? 4.2 : 2.6;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#FEF9C3' : '#FDE047';
        ctx.globalAlpha = i % 2 === 0 ? 0.88 : 0.62;
        ctx.beginPath();
        ctx.moveTo(r + 1, -w * 0.5);
        ctx.lineTo(r + len, 0);
        ctx.lineTo(r + 1, w * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    } else if (ornament === 'horns') {
      // Shaded sculpted elemental demon/dragon silhouette horns with golden inner rim
      for (const side of [-1, 1]) {
        const sway = Math.sin(time * 2.5 + side) * 4;
        const grad = ctx.createLinearGradient(side * 44, -56, side * 114, -128);
        grad.addColorStop(0, '#1E1B4B');
        grad.addColorStop(0.55, accentHex);
        grad.addColorStop(1, '#FEF08A');
        ctx.fillStyle = grad;
        ctx.strokeStyle = 'rgba(255, 250, 220, 0.88)';
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.moveTo(side * 44, -62);
        ctx.quadraticCurveTo(side * 96, -86, side * 112, -126 + sway);
        ctx.quadraticCurveTo(side * 76, -104, side * 62, -52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crisp glowing ridge line
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#FEF9C3';
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(side * 56, -60);
        ctx.quadraticCurveTo(side * 86, -86, side * 106, -118 + sway);
        ctx.stroke();
        ctx.restore();
      }
    } else if (ornament === 'eclipse') {
      // Dark-cored solar eclipse ring with radiant corona flares
      const pulse = 1 + Math.sin(time * 2.8) * 0.04;
      ctx.translate(0, -10);
      ctx.scale(pulse, pulse);
      const eg = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r + 32);
      eg.addColorStop(0, 'rgba(8, 4, 20, 0.78)');
      eg.addColorStop(0.6, accentHex);
      eg.addColorStop(0.76, 'rgba(255, 244, 214, 0.65)');
      eg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(0, 0, r + 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.rotate(time * 0.28);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#FEF08A';
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 0.75);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, Math.PI, Math.PI * 1.75);
      ctx.stroke();
      ctx.restore();
    } else if (ornament === 'crown') {
      // Floating gilded imperial astral crown with metallic sheen & glowing central gem
      const cy = -hitRadius - 24 + Math.sin(time * 3.0) * 4;
      const cg = ctx.createLinearGradient(0, cy - 22, 0, cy + 16);
      cg.addColorStop(0, '#FEF9C3');
      cg.addColorStop(0.45, '#FACC15');
      cg.addColorStop(1, '#B45309');
      ctx.save();
      ctx.shadowColor = '#FACC15';
      ctx.shadowBlur = 14;
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#FFFDF0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-34, cy + 15);
      ctx.lineTo(-40, cy - 7);
      ctx.lineTo(-17, cy + 4);
      ctx.lineTo(0, cy - 19);
      ctx.lineTo(17, cy + 4);
      ctx.lineTo(40, cy - 7);
      ctx.lineTo(34, cy + 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Glowing centerpiece gem
      const gem = ctx.createRadialGradient(-1, cy + 4, 0.5, 0, cy + 5, 6);
      gem.addColorStop(0, '#FFFFFF');
      gem.addColorStop(0.45, accentHex);
      gem.addColorStop(1, '#312E81');
      ctx.fillStyle = gem;
      ctx.beginPath();
      ctx.arc(0, cy + 5, 5.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (ornament === 'spires') {
      // Faceted crystalline floating spires framing both shoulders with inner specular plane
      for (const side of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          const sx = side * (hitRadius + 8 + k * 19);
          const sy = -42 + k * 24 + Math.sin(time * 2.8 + k + side) * 6;
          const sg = ctx.createLinearGradient(sx - 9, sy - 22, sx + 9, sy + 18);
          sg.addColorStop(0, '#FFFFFF');
          sg.addColorStop(0.45, accentHex);
          sg.addColorStop(1, '#1E1B4B');
          ctx.fillStyle = sg;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 22);
          ctx.lineTo(sx + 8.5, sy);
          ctx.lineTo(sx, sy + 18);
          ctx.lineTo(sx - 8.5, sy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Bright facet split highlight
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath();
          ctx.moveTo(sx, sy - 22);
          ctx.lineTo(sx, sy + 18);
          ctx.lineTo(sx - 8.5, sy);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (ornament === 'petals') {
      // Luminous gradient blossom petal ring drifting around the boss
      for (let i = 0; i < 8; i++) {
        const a = time * 0.55 + (i * Math.PI * 2) / 8;
        const px = Math.cos(a) * (r + 12);
        const py = Math.sin(a) * (r * 0.78) - 10;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a + Math.PI / 4);
        const pg = ctx.createRadialGradient(-2, -1, 1, 0, 0, 11);
        pg.addColorStop(0, '#FFFFFF');
        pg.addColorStop(0.45, i % 2 === 0 ? '#FBCFE8' : accentHex);
        pg.addColorStop(1, 'rgba(244, 114, 182, 0.2)');
        ctx.fillStyle = pg;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 5.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (ornament === 'prism') {
      // Luminous counter-rotating octagonal prism mirror frame with corner gem nodes
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.rotate(-time * 0.32);
      const pr = r + 10;
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4.6;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI * 2) / 8;
        const px = Math.cos(a) * pr;
        const py = Math.sin(a) * pr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = 0.86;
      ctx.stroke();

      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI * 2) / 8;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * pr, Math.sin(a) * pr, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private getBossFrameCanvas(
    animState: BubbleKingAnimationId,
    frameIndex: number
  ): HTMLCanvasElement | null {
    const key = `${animState}:${frameIndex}`;
    const existing = this.bossFrameCache.get(key);
    if (existing) return existing;

    const sheetImg = this.bossSheets.get(animState);
    if (!sheetImg || !sheetImg.complete || sheetImg.naturalWidth <= 0) return null;
    if (typeof document === 'undefined') return null;

    const rect = getBubbleKingFrameRect(animState, frameIndex);
    const size = 256;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const offCtx = off.getContext('2d');
    if (!offCtx) return null;
    offCtx.imageSmoothingEnabled = true;
    offCtx.imageSmoothingQuality = 'high';
    offCtx.drawImage(sheetImg, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, size, size);
    this.bossFrameCache.set(key, off);
    return off;
  }

  private cellPos(row: number, col: number): { x: number; y: number } {
    const isOdd = row % 2 === 1;
    const x = BOARD_LEFT + BUBBLE_RADIUS + (isOdd ? BUBBLE_RADIUS : 0) + col * BUBBLE_RADIUS * 2;
    const y = BOARD_TOP + BUBBLE_RADIUS + row * BUBBLE_RADIUS * Math.sqrt(3);
    return { x, y };
  }

  private getRescueHaloSprite(scale: number): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;

    const cached = this.rescueHaloCache.get(scale);
    if (cached) return cached;

    // Render this static glow once at 2x resolution; only its pulse scale changes per frame.
    const radius = 32 * scale;
    const pixelRatio = 2;
    const size = Math.max(1, Math.ceil(radius * 2 * pixelRatio));
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const spriteCtx = sprite.getContext('2d');
    if (!spriteCtx) return null;

    const center = size / 2;
    const spriteRadius = radius * pixelRatio;
    const gradient = spriteCtx.createRadialGradient(
      center,
      center,
      spriteRadius * 0.08,
      center,
      center,
      spriteRadius
    );
    gradient.addColorStop(0, 'rgba(255, 255, 220, 0.62)');
    gradient.addColorStop(0.42, 'rgba(255, 225, 105, 0.26)');
    gradient.addColorStop(1, 'rgba(255, 210, 80, 0)');
    spriteCtx.fillStyle = gradient;
    spriteCtx.beginPath();
    spriteCtx.arc(center, center, spriteRadius, 0, Math.PI * 2);
    spriteCtx.fill();

    this.rescueHaloCache.set(scale, sprite);
    return sprite;
  }

  private drawRescueHalo(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    phase: number,
    scale: number
  ): void {
    const pulse = 0.94 + Math.sin(time * 4.4 + phase) * 0.06;
    const radius = 32 * scale * pulse;
    const sprite = this.getRescueHaloSprite(scale);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (sprite) {
      ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    } else {
      // Keep a rendering fallback for non-DOM canvas environments.
      const gradient = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
      gradient.addColorStop(0, 'rgba(255, 255, 220, 0.62)');
      gradient.addColorStop(0.42, 'rgba(255, 225, 105, 0.26)');
      gradient.addColorStop(1, 'rgba(255, 210, 80, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 0.48 + Math.sin(time * 5.2 + phase) * 0.12;
    ctx.strokeStyle = '#FFF2A6';
    ctx.lineWidth = Math.max(1.2, 2.2 * scale);
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.78, time * 0.42 + phase, time * 0.42 + phase + Math.PI * 1.45);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const angle = time * 0.9 + phase + (i * Math.PI * 2) / 3;
      const orbit = radius * (0.76 + (i % 2) * 0.12);
      const dotX = x + Math.cos(angle) * orbit;
      const dotY = y + Math.sin(angle) * orbit;
      const dotRadius = (2.1 + Math.sin(time * 6 + i + phase) * 0.65) * scale;
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = i === 1 ? '#FFFFFF' : '#FFE58A';
      ctx.beginPath();
      ctx.arc(dotX, dotY, dotRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBackgroundCover(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    world: WorldDef
  ): void {
    const iw = Math.max(1, Math.round(w));
    const ih = Math.max(1, Math.round(h));
    const dpr = Math.min(2, Math.max(1, ctx.getTransform().a || 1));
    const pw = Math.max(1, Math.round(iw * dpr));
    const ph = Math.max(1, Math.round(ih * dpr));
    const key = `${world.mapKey ?? world.id}:${pw}x${ph}`;

    if (this.bgCacheCanvas && this.bgCacheKey === key) {
      ctx.drawImage(this.bgCacheCanvas, 0, 0, iw, ih);
      return;
    }

    if (typeof document !== 'undefined') {
      if (!this.bgCacheCanvas) {
        this.bgCacheCanvas = document.createElement('canvas');
      }
      this.bgCacheCanvas.width = pw;
      this.bgCacheCanvas.height = ph;
      const bctx = this.bgCacheCanvas.getContext('2d');
      if (bctx) {
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const grad = bctx.createLinearGradient(0, 0, 0, ih);
        grad.addColorStop(0, world.secondaryHex);
        grad.addColorStop(1, world.accentHex);
        bctx.fillStyle = grad;
        bctx.fillRect(0, 0, iw, ih);

        const img = this.bgImages.get(world.backgroundUrl);
        if (img && img.complete && img.naturalWidth > 0) {
          const imgAspect = img.naturalWidth / img.naturalHeight;
          const viewAspect = iw / ih;
          let dw = iw;
          let dh = ih;
          let dx = 0;
          let dy = 0;
          if (viewAspect > imgAspect) {
            dh = iw / imgAspect;
            dy = (ih - dh) / 2;
          } else {
            dw = ih * imgAspect;
            dx = (iw - dw) / 2;
          }
          if (world.bgFilter && 'filter' in bctx) {
            bctx.filter = world.bgFilter;
          }
          bctx.drawImage(img, dx, dy, dw, dh);
          if ('filter' in bctx) {
            bctx.filter = 'none';
          }
        }

        bctx.fillStyle = world.tintOverlay;
        bctx.fillRect(0, 0, iw, ih);
        this.bgCacheKey = key;
        ctx.drawImage(this.bgCacheCanvas, 0, 0, iw, ih);
        return;
      }
    }

    // Fallback when document unavailable
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, world.secondaryHex);
    grad.addColorStop(1, world.accentHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  private drawAmbientMotes(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    world: WorldDef,
    time: number
  ): void {
    const moteColor =
      world.ambientParticle === 'pollen'
        ? '#FFF4A3'
        : world.ambientParticle === 'snow'
        ? '#FFFFFF'
        : world.ambientParticle === 'sparkle'
        ? '#C2F7FF'
        : world.ambientParticle === 'sprinkle'
        ? '#FFE0F2'
        : '#FFEBA6';

    ctx.save();
    for (let i = 0; i < this.ambientMotes.length; i++) {
      const m = this.ambientMotes[i];
      const dir = world.ambientParticle === 'snow' ? 1 : -1;
      let py = (m.y + dir * time * m.speedY) % 1;
      if (py < 0) py += 1;
      let px = (m.x + time * m.speedX + Math.sin(time * 0.9 + m.phase) * 0.018) % 1;
      if (px < 0) px += 1;

      const x = px * w;
      const y = py * h;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 2.8 + m.phase);
      ctx.globalAlpha = m.alpha * twinkle * 0.72;
      ctx.fillStyle = moteColor;

      if (world.ambientParticle === 'star' || world.ambientParticle === 'sparkle') {
        const s = m.r * 1.15;
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.lineTo(x + s * 0.3, y - s * 0.3);
        ctx.lineTo(x + s, y);
        ctx.lineTo(x + s * 0.3, y + s * 0.3);
        ctx.lineTo(x, y + s);
        ctx.lineTo(x - s * 0.3, y + s * 0.3);
        ctx.lineTo(x - s, y);
        ctx.lineTo(x - s * 0.3, y - s * 0.3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private getBoardFrameCache(world: WorldDef): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const key = `${world.mapKey ?? world.id}:${world.frameColor}:${world.accentHex}`;
    if (this.frameCacheCanvas && this.frameCacheKey === key) {
      return this.frameCacheCanvas;
    }

    const scale = 2;
    const off = this.frameCacheCanvas ?? document.createElement('canvas');
    off.width = CANVAS_LOGICAL_WIDTH * scale;
    off.height = CANVAS_LOGICAL_HEIGHT * scale;
    const fctx = off.getContext('2d');
    if (!fctx) return null;
    fctx.setTransform(scale, 0, 0, scale, 0, 0);
    fctx.clearRect(0, 0, CANVAS_LOGICAL_WIDTH, CANVAS_LOGICAL_HEIGHT);

    const rx = BOARD_LEFT - 16;
    const ry = BOARD_TOP - 16;
    const rw = BOARD_WIDTH + 32;
    const rh = CANVAS_LOGICAL_HEIGHT - ry - 6;

    // Soft outer ambient drop shadow behind the entire game board window
    fctx.fillStyle = 'rgba(12, 18, 20, 0.28)';
    this.roundRect(fctx, rx + 2, ry + 8, rw - 4, rh - 2, 26);
    fctx.fill();

    // Subtle frosted tinted glass backing so glossy bubbles pop vividly over bright worlds
    const glassGrad = fctx.createLinearGradient(0, BOARD_TOP, 0, CANVAS_LOGICAL_HEIGHT);
    glassGrad.addColorStop(0, 'rgba(18, 30, 38, 0.36)');
    glassGrad.addColorStop(0.55, 'rgba(18, 30, 38, 0.2)');
    glassGrad.addColorStop(1, 'rgba(18, 30, 38, 0.34)');
    fctx.fillStyle = glassGrad;
    this.roundRect(fctx, BOARD_LEFT, BOARD_TOP, BOARD_WIDTH, rh - 20, 18);
    fctx.fill();

    // Subtle vertical light guide rails along inner walls for bank-shot readability
    fctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    fctx.lineWidth = 2;
    fctx.beginPath();
    fctx.moveTo(BOARD_LEFT + 1, BOARD_TOP + 18);
    fctx.lineTo(BOARD_LEFT + 1, LAUNCHER_Y - 12);
    fctx.moveTo(BOARD_RIGHT - 1, BOARD_TOP + 18);
    fctx.lineTo(BOARD_RIGHT - 1, LAUNCHER_Y - 12);
    fctx.stroke();

    // Thick 3D carved wood & gold-inlay storybook border frame (kept strictly outside BOARD_LEFT/BOARD_RIGHT)
    fctx.strokeStyle = 'rgba(28, 16, 8, 0.65)';
    fctx.lineWidth = 12;
    this.roundRect(fctx, rx + 8, ry + 8, rw - 16, rh - 16, 24);
    fctx.stroke();

    fctx.strokeStyle = world.frameColor;
    fctx.lineWidth = 8.5;
    this.roundRect(fctx, rx + 8, ry + 8, rw - 16, rh - 16, 24);
    fctx.stroke();

    fctx.strokeStyle = '#F7E0A3';
    fctx.lineWidth = 2.4;
    this.roundRect(fctx, rx + 8, ry + 8, rw - 16, rh - 16, 24);
    fctx.stroke();

    // Ornate carved ceiling anchor canopy bar (drawn before rivets so all 4 corners remain symmetrical)
    const railGrad = fctx.createLinearGradient(0, BOARD_TOP - 13, 0, BOARD_TOP + 6);
    railGrad.addColorStop(0, '#FFF8E0');
    railGrad.addColorStop(0.5, world.accentHex);
    railGrad.addColorStop(1, world.frameColor);
    fctx.fillStyle = railGrad;
    fctx.strokeStyle = '#4A2E14';
    fctx.lineWidth = 2;
    this.roundRect(fctx, BOARD_LEFT - 4, BOARD_TOP - 11, BOARD_WIDTH + 8, 13, 6.5);
    fctx.fill();
    fctx.stroke();

    // Decorative brass corner rivets / enchanted gems
    const corners: Array<[number, number]> = [
      [rx + 12, ry + 12],
      [rx + rw - 12, ry + 12],
      [rx + 12, ry + rh - 12],
      [rx + rw - 12, ry + rh - 12],
    ];
    for (const [cx, cy] of corners) {
      fctx.fillStyle = '#FFE484';
      fctx.strokeStyle = '#5B3A14';
      fctx.lineWidth = 2;
      fctx.beginPath();
      fctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
      fctx.fill();
      fctx.stroke();
      fctx.fillStyle = '#FFFFFF';
      fctx.beginPath();
      fctx.arc(cx - 1.4, cy - 1.4, 1.7, 0, Math.PI * 2);
      fctx.fill();
    }

    this.frameCacheCanvas = off;
    this.frameCacheKey = key;
    return off;
  }

  private drawBoardFrame(
    ctx: CanvasRenderingContext2D,
    world: WorldDef,
    dangerActive: boolean,
    time: number,
    showDangerLine: boolean
  ): void {
    const cached = this.getBoardFrameCache(world);
    if (cached) {
      ctx.drawImage(cached, 0, 0, CANVAS_LOGICAL_WIDTH, CANVAS_LOGICAL_HEIGHT);
    }

    if (!showDangerLine) return;

    // Dashed warning line near launcher with clear warning glow when close
    ctx.save();
    const pulse = dangerActive ? 0.65 + Math.sin(time * 9) * 0.35 : 0.32;
    ctx.strokeStyle = dangerActive ? `rgba(255, 76, 92, ${pulse})` : `rgba(255, 250, 224, ${pulse})`;
    ctx.lineWidth = dangerActive ? 3.5 : 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(BOARD_LEFT + 10, DANGER_LINE_Y);
    ctx.lineTo(BOARD_RIGHT - 10, DANGER_LINE_Y);
    ctx.stroke();
    ctx.restore();
  }

  private drawTrajectory(
    ctx: CanvasRenderingContext2D,
    points: AimPoint[],
    color: BubbleColor,
    special: SpecialBubbleType | null,
    boosted: boolean,
    time: number
  ): void {
    const dotColor = special
      ? special === 'lightning'
        ? '#8CE8FF'
        : special === 'fire'
        ? '#FFA447'
        : '#FFFFFF'
      : BUBBLE_PALETTE[color].light;

    ctx.save();

    // A soft continuous guide makes the bank-shot path easier to read on small screens.
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = dotColor;
    ctx.globalAlpha = boosted ? 0.24 : 0.14;
    ctx.lineWidth = boosted ? 5 : 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      if (i % 2 !== 0 && !boosted) continue;
      const frac = i / points.length;
      const r = boosted ? 5.2 - frac * 1.4 : 4.8 - frac * 1.5;
      const pulse = 0.8 + 0.2 * Math.sin(time * 4.4 - i * 0.5);
      ctx.globalAlpha = Math.max(0.42, (1 - frac * 0.42) * pulse);
      ctx.fillStyle = dotColor;
      ctx.strokeStyle = 'rgba(30, 20, 14, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2.6, r), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private getBubbleSprite(
    color: BubbleColor,
    skin: BubbleSkinId,
    showSymbol: boolean,
    isAnimalShell: boolean,
    frost: boolean
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const key = `${color}:${skin}:${showSymbol ? 1 : 0}:${isAnimalShell ? 1 : 0}:${frost ? 1 : 0}`;
    const existing = this.bubbleSpriteCache.get(key);
    if (existing) return existing;

    const r = BUBBLE_RADIUS;
    const pad = 4;
    const size = (r + pad) * 2;
    const off = document.createElement('canvas');
    off.width = size * 2; // 2x supersampled for razor sharpness
    off.height = size * 2;
    const sctx = off.getContext('2d');
    if (!sctx) return null;
    sctx.scale(2, 2);

    const cx = r + pad;
    const cy = r + pad;
    const pal = BUBBLE_PALETTE[color];

    const grad = sctx.createRadialGradient(
      cx - r * 0.34,
      cy - r * 0.36,
      r * 0.08,
      cx,
      cy,
      r
    );

    if (isAnimalShell) {
      grad.addColorStop(0, 'rgba(255,255,255,0.92)');
      grad.addColorStop(0.55, pal.light + 'CC');
      grad.addColorStop(1, pal.main + 'D9');
    } else if (skin === 'pearl') {
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.42, pal.light);
      grad.addColorStop(0.82, pal.main);
      grad.addColorStop(1, '#F6E8FF');
    } else {
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.24, pal.light);
      grad.addColorStop(0.72, pal.main);
      grad.addColorStop(1, pal.dark);
    }

    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
    sctx.fill();

    if (skin === 'crystal' && !isAnimalShell) {
      sctx.save();
      sctx.beginPath();
      sctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
      sctx.clip();
      sctx.fillStyle = 'rgba(255,255,255,0.22)';
      sctx.beginPath();
      sctx.moveTo(cx - r, cy - r * 0.1);
      sctx.lineTo(cx, cy - r);
      sctx.lineTo(cx + r * 0.4, cy + r * 0.1);
      sctx.closePath();
      sctx.fill();
      sctx.beginPath();
      sctx.moveTo(cx, cy + r * 0.1);
      sctx.lineTo(cx + r, cy - r * 0.2);
      sctx.lineTo(cx + r * 0.3, cy + r);
      sctx.closePath();
      sctx.fill();
      sctx.restore();
    } else if (skin === 'candy' && !isAnimalShell) {
      sctx.save();
      sctx.beginPath();
      sctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
      sctx.clip();
      sctx.strokeStyle = 'rgba(255,255,255,0.34)';
      sctx.lineWidth = 4;
      for (let i = -1; i <= 1; i++) {
        sctx.beginPath();
        sctx.arc(cx + i * r * 0.5, cy + r * 0.35, r * 0.9, Math.PI * 1.1, Math.PI * 1.8);
        sctx.stroke();
      }
      sctx.restore();
    } else if (skin === 'starry' && !isAnimalShell) {
      sctx.fillStyle = 'rgba(255,255,255,0.75)';
      sctx.beginPath();
      sctx.arc(cx - r * 0.35, cy + r * 0.25, 1.8, 0, Math.PI * 2);
      sctx.arc(cx + r * 0.32, cy - r * 0.12, 1.6, 0, Math.PI * 2);
      sctx.arc(cx + r * 0.1, cy + r * 0.42, 1.4, 0, Math.PI * 2);
      sctx.fill();
    }

    // Soap-film bottom caustic bounce refraction (Pixar-style juicy glow inside sphere!)
    sctx.save();
    sctx.beginPath();
    sctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    sctx.clip();
    const caustic = sctx.createRadialGradient(
      cx + r * 0.28,
      cy + r * 0.42,
      r * 0.05,
      cx + r * 0.25,
      cy + r * 0.42,
      r * 0.62
    );
    caustic.addColorStop(0, isAnimalShell ? 'rgba(255, 252, 200, 0.5)' : 'rgba(255, 255, 255, 0.44)');
    caustic.addColorStop(1, 'rgba(255, 255, 255, 0)');
    sctx.fillStyle = caustic;
    sctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    sctx.restore();

    // Crisp rim outline + subtle iridescent inner ring
    sctx.strokeStyle = pal.rim;
    sctx.lineWidth = 2.1;
    sctx.beginPath();
    sctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
    sctx.stroke();

    sctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    sctx.lineWidth = 1.4;
    sctx.beginPath();
    sctx.arc(cx, cy, r - 3, Math.PI * 0.15, Math.PI * 0.85);
    sctx.stroke();

    if (!isAnimalShell && showSymbol) {
      this.drawInnerSymbol(sctx, cx, cy + 1, r * 0.34, pal.symbol);
    }

    if (isAnimalShell) {
      sctx.strokeStyle = 'rgba(255, 232, 112, 0.96)';
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.arc(cx, cy, r - 2.4, 0, Math.PI * 2);
      sctx.stroke();
      // Tiny cardinal golden stars on the rescue ring
      sctx.fillStyle = '#FFF9C4';
      sctx.beginPath();
      sctx.arc(cx, cy - r + 2.5, 2.2, 0, Math.PI * 2);
      sctx.arc(cx + r - 2.5, cy, 1.8, 0, Math.PI * 2);
      sctx.arc(cx - r + 2.5, cy, 1.8, 0, Math.PI * 2);
      sctx.fill();
    }

    // Crisp triple specular cartoon gloss highlights
    sctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    sctx.beginPath();
    sctx.ellipse(cx - r * 0.33, cy - r * 0.37, r * 0.3, r * 0.15, -0.58, 0, Math.PI * 2);
    sctx.fill();

    sctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    sctx.beginPath();
    sctx.arc(cx - r * 0.54, cy - r * 0.1, r * 0.09, 0, Math.PI * 2);
    sctx.fill();

    sctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    sctx.beginPath();
    sctx.arc(cx + r * 0.36, cy + r * 0.46, r * 0.07, 0, Math.PI * 2);
    sctx.fill();

    if (frost) {
      sctx.strokeStyle = 'rgba(215, 245, 255, 0.96)';
      sctx.fillStyle = 'rgba(200, 240, 255, 0.3)';
      sctx.lineWidth = 4;
      sctx.beginPath();
      sctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();

      sctx.strokeStyle = '#FFFFFF';
      sctx.lineWidth = 1.6;
      sctx.beginPath();
      sctx.moveTo(cx - r * 0.65, cy - r * 0.3);
      sctx.lineTo(cx - r * 0.42, cy - r * 0.6);
      sctx.moveTo(cx + r * 0.62, cy + r * 0.28);
      sctx.lineTo(cx + r * 0.4, cy + r * 0.62);
      sctx.stroke();
    }

    this.bubbleSpriteCache.set(key, off);
    return off;
  }

  public drawGlossyBubble(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: BubbleColor,
    skin: BubbleSkinId,
    showSymbol: boolean,
    time: number,
    animal?: BubbleCell['animal'],
    frost?: boolean,
    special?: SpecialBubbleType
  ): void {
    if (special) {
      ctx.save();
      this.drawSpecialBubble(ctx, x, y, r, special, time);
      ctx.restore();
      return;
    }

    const sprite = this.getBubbleSprite(color, skin, showSymbol, Boolean(animal), Boolean(frost));
    if (sprite) {
      const drawR = r + (4 * r) / BUBBLE_RADIUS;
      ctx.drawImage(sprite, x - drawR, y - drawR, drawR * 2, drawR * 2);
      if (animal) {
        drawAnimal(ctx, animal, x, y + 1, r * 0.88, time, false);
        // Subtle specular sheen over animal so it truly sits INSIDE the bubble!
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.beginPath();
        ctx.ellipse(x - r * 0.33, y - r * 0.38, r * 0.26, r * 0.13, -0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Minimal fallback if offscreen unavailable
    const pal = BUBBLE_PALETTE[color];
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawSpecialBubble(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    special: SpecialBubbleType,
    time: number
  ): void {
    const pulse = 1 + Math.sin(time * 9) * 0.05;
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);

    if (special === 'rainbow') {
      const slices = ['#FF4D5A', '#FF9F24', '#FFDF28', '#2AD96B', '#2FA8FF', '#A55EFF'];
      ctx.save();
      ctx.rotate(time * 1.8);
      for (let i = 0; i < slices.length; i++) {
        ctx.fillStyle = slices[i];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, (i * Math.PI * 2) / 6, ((i + 1) * Math.PI * 2) / 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    if (special === 'bomb') {
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
      grad.addColorStop(0, '#6F7D91');
      grad.addColorStop(0.55, '#2E3645');
      grad.addColorStop(1, '#141923');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FDBA31';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Glowing spark core
      ctx.fillStyle = '#FFDF59';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      // Fuse spark on top
      ctx.fillStyle = '#FF6A24';
      ctx.beginPath();
      ctx.arc(r * 0.3, -r * 0.72, 5 + Math.sin(time * 24) * 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (special === 'lightning') {
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.4, '#7CE2FF');
      grad.addColorStop(1, '#0F6AD8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF07C';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Crisp lightning bolt glyph
      ctx.fillStyle = '#FFF69E';
      ctx.strokeStyle = '#0D438A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(3, -12);
      ctx.lineTo(-7, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-4, 12);
      ctx.lineTo(8, -2);
      ctx.lineTo(1, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    // Fire bubble
    const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r);
    grad.addColorStop(0, '#FFF8B0');
    grad.addColorStop(0.45, '#FF9E2C');
    grad.addColorStop(1, '#C91E1E');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFE074';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner flame silhouette
    ctx.fillStyle = '#FFF2A6';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.quadraticCurveTo(10, 0, 7, 9);
    ctx.quadraticCurveTo(0, 14, -7, 9);
    ctx.quadraticCurveTo(-10, 0, 0, -12);
    ctx.fill();
  }

  private drawInnerSymbol(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    symbol: 'heart' | 'drop' | 'star' | 'leaf' | 'diamond' | 'sun'
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();

    switch (symbol) {
      case 'heart':
        ctx.moveTo(0, size * 0.8);
        ctx.bezierCurveTo(-size * 1.1, size * 0.1, -size * 1.0, -size * 0.8, 0, -size * 0.25);
        ctx.bezierCurveTo(size * 1.0, -size * 0.8, size * 1.1, size * 0.1, 0, size * 0.8);
        break;
      case 'drop':
        ctx.moveTo(0, -size * 0.9);
        ctx.quadraticCurveTo(size * 0.85, size * 0.25, 0, size * 0.9);
        ctx.quadraticCurveTo(-size * 0.85, size * 0.25, 0, -size * 0.9);
        break;
      case 'star':
        for (let i = 0; i < 5; i++) {
          const outer = -Math.PI / 2 + (i * Math.PI * 2) / 5;
          const inner = outer + Math.PI / 5;
          if (i === 0) ctx.moveTo(Math.cos(outer) * size, Math.sin(outer) * size);
          else ctx.lineTo(Math.cos(outer) * size, Math.sin(outer) * size);
          ctx.lineTo(Math.cos(inner) * size * 0.45, Math.sin(inner) * size * 0.45);
        }
        ctx.closePath();
        break;
      case 'leaf':
        ctx.ellipse(0, 0, size * 0.55, size * 0.95, 0.45, 0, Math.PI * 2);
        break;
      case 'diamond':
        ctx.moveTo(0, -size);
        ctx.lineTo(size * 0.78, 0);
        ctx.lineTo(0, size);
        ctx.lineTo(-size * 0.78, 0);
        ctx.closePath();
        break;
      case 'sun':
        ctx.arc(0, 0, size * 0.65, 0, Math.PI * 2);
        break;
    }

    ctx.fill();
    ctx.restore();
  }

  private getBarrelCache(world: WorldDef): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const cacheKey = `${world.mapKey ?? world.id}:${world.frameColor}:${world.accentHex}`;
    if (this.barrelCacheCanvas && this.barrelCacheKey === cacheKey) {
      return this.barrelCacheCanvas;
    }
    const off = this.barrelCacheCanvas ?? document.createElement('canvas');
    const w = 64;
    const h = 72;
    off.width = w * 2;
    off.height = h * 2;
    const bctx = off.getContext('2d');
    if (!bctx) return null;
    bctx.setTransform(2, 0, 0, 2, 0, 0);
    bctx.clearRect(0, 0, w, h);
    bctx.translate(32, 60);

    // Barrel shadow
    bctx.fillStyle = 'rgba(20, 14, 10, 0.32)';
    this.roundRect(bctx, -20, -48, 44, 48, 12);
    bctx.fill();

    // Barrel body (warm brushed ivory/brass gradient)
    const barrelGrad = bctx.createLinearGradient(-20, 0, 20, 0);
    barrelGrad.addColorStop(0, '#B9874E');
    barrelGrad.addColorStop(0.28, '#FFF5D6');
    barrelGrad.addColorStop(0.72, '#F7DC9F');
    barrelGrad.addColorStop(1, '#9E6D38');
    bctx.fillStyle = barrelGrad;
    bctx.strokeStyle = '#4E2F12';
    bctx.lineWidth = 3;
    this.roundRect(bctx, -20, -48, 40, 46, 11);
    bctx.fill();
    bctx.stroke();

    // Enamel world-matched muzzle crown ring
    const crownGrad = bctx.createLinearGradient(-22, 0, 22, 0);
    crownGrad.addColorStop(0, world.frameColor);
    crownGrad.addColorStop(0.5, world.accentHex);
    crownGrad.addColorStop(1, world.frameColor);
    bctx.fillStyle = crownGrad;
    this.roundRect(bctx, -23, -52, 46, 12, 6);
    bctx.fill();
    bctx.stroke();

    // Center brass rivet band
    bctx.fillStyle = '#FFE488';
    this.roundRect(bctx, -21, -24, 42, 6, 3);
    bctx.fill();

    this.barrelCacheCanvas = off;
    this.barrelCacheKey = cacheKey;
    return off;
  }

  private getPedestalCache(world: WorldDef): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const cacheKey = `${world.mapKey ?? world.id}:${world.frameColor}:${world.accentHex}`;
    if (this.pedestalCacheCanvas && this.pedestalCacheKey === cacheKey) {
      return this.pedestalCacheCanvas;
    }
    const off = this.pedestalCacheCanvas ?? document.createElement('canvas');
    const w = 240;
    const h = 110;
    off.width = w * 2;
    off.height = h * 2;
    const pctx = off.getContext('2d');
    if (!pctx) return null;
    pctx.setTransform(2, 0, 0, 2, 0, 0);
    pctx.clearRect(0, 0, w, h);

    // Local coordinates centered with LAUNCHER at (148, 52)
    const lx = 148;
    const ly = 52;
    const nextX = lx - 84;
    const nextY = ly + 6;

    // Soft curved swap guide arc linking SWAP pedestal to main launcher
    pctx.save();
    pctx.strokeStyle = 'rgba(255, 246, 198, 0.72)';
    pctx.lineWidth = 2.4;
    pctx.setLineDash([4, 4]);
    pctx.beginPath();
    pctx.moveTo(nextX + 22, nextY - 6);
    pctx.quadraticCurveTo(lx - 42, ly - 24, lx - 28, ly - 2);
    pctx.stroke();
    pctx.restore();

    // Ground contact shadow beneath launcher base
    pctx.fillStyle = 'rgba(18, 22, 16, 0.32)';
    pctx.beginPath();
    pctx.ellipse(lx, ly + 46, 60, 9, 0, 0, Math.PI * 2);
    pctx.fill();

    // Sculpted storybook pedestal arch
    const baseGrad = pctx.createLinearGradient(0, ly - 22, 0, ly + 48);
    baseGrad.addColorStop(0, '#FFF8E2');
    baseGrad.addColorStop(0.6, '#EBD09B');
    baseGrad.addColorStop(1, '#B98A4F');
    pctx.fillStyle = baseGrad;
    pctx.strokeStyle = '#4E2F12';
    pctx.lineWidth = 3.5;
    pctx.beginPath();
    pctx.arc(lx, ly + 4, 44, Math.PI, 0);
    pctx.lineTo(lx + 56, ly + 44);
    pctx.quadraticCurveTo(lx, ly + 51, lx - 56, ly + 44);
    pctx.closePath();
    pctx.fill();
    pctx.stroke();

    // Enchanted base accent trim band
    pctx.fillStyle = world.accentHex;
    pctx.strokeStyle = '#3B230D';
    pctx.lineWidth = 2;
    this.roundRect(pctx, lx - 42, ly + 26, 84, 10, 5);
    pctx.fill();
    pctx.stroke();

    // Socket interior recess
    pctx.fillStyle = 'rgba(32, 20, 12, 0.32)';
    pctx.beginPath();
    pctx.arc(lx, ly, BUBBLE_RADIUS + 4, 0, Math.PI * 2);
    pctx.fill();

    // Ornate SWAP pedestal with brass ring and soft shadow
    pctx.fillStyle = 'rgba(18, 22, 16, 0.26)';
    pctx.beginPath();
    pctx.ellipse(nextX, nextY + 24, 22, 5.5, 0, 0, Math.PI * 2);
    pctx.fill();

    const swapGrad = pctx.createLinearGradient(0, nextY - 22, 0, nextY + 22);
    swapGrad.addColorStop(0, '#FFF8E2');
    swapGrad.addColorStop(1, '#CFA469');
    pctx.fillStyle = swapGrad;
    pctx.strokeStyle = '#4E2F12';
    pctx.lineWidth = 3;
    pctx.beginPath();
    pctx.arc(nextX, nextY, 23, 0, Math.PI * 2);
    pctx.fill();
    pctx.stroke();

    pctx.font = '800 10.5px "Nunito", sans-serif';
    pctx.fillStyle = '#FFF9DF';
    pctx.textAlign = 'center';
    pctx.strokeStyle = 'rgba(42,26,12,0.92)';
    pctx.lineWidth = 3.5;
    pctx.strokeText('SWAP', nextX, nextY + 34);
    pctx.fillText('SWAP', nextX, nextY + 34);

    // Small circular brass swap arrows medallion along the curved arc
    const ax = lx - 48;
    const ay = ly - 15;
    pctx.fillStyle = '#FFF8E2';
    pctx.strokeStyle = '#4E2F12';
    pctx.lineWidth = 2;
    pctx.beginPath();
    pctx.arc(ax, ay, 8.5, 0, Math.PI * 2);
    pctx.fill();
    pctx.stroke();
    pctx.strokeStyle = '#7C4D1E';
    pctx.lineWidth = 1.6;
    pctx.lineCap = 'round';
    pctx.beginPath();
    pctx.moveTo(ax - 3.5, ay - 2);
    pctx.lineTo(ax + 3.5, ay - 2);
    pctx.lineTo(ax + 1.5, ay - 4.2);
    pctx.moveTo(ax + 3.5, ay + 2);
    pctx.lineTo(ax - 3.5, ay + 2);
    pctx.lineTo(ax - 1.5, ay + 4.2);
    pctx.stroke();

    this.pedestalCacheCanvas = off;
    this.pedestalCacheKey = cacheKey;
    return off;
  }

  private drawLauncher(
    ctx: CanvasRenderingContext2D,
    world: WorldDef,
    skin: BubbleSkinId,
    showSymbols: boolean,
    aimAngle: number,
    currentColor: BubbleColor,
    nextColor: BubbleColor,
    activeSpecial: SpecialBubbleType | null,
    recoil: number,
    time: number,
    hasLoadedBubble: boolean,
    swapAnim = 0
  ): void {
    const nextX = LAUNCHER_X - 84;
    const nextY = LAUNCHER_Y + 6;
    const swapPop = swapAnim > 0 ? Math.sin(swapAnim * Math.PI) : 0;

    // Ornate wooden & gold-inlay rotating bubble cannon barrel
    const barrel = this.getBarrelCache(world);
    if (barrel) {
      ctx.save();
      ctx.translate(LAUNCHER_X, LAUNCHER_Y);
      ctx.rotate(aimAngle + Math.PI / 2);
      ctx.translate(0, recoil * 9);
      ctx.drawImage(barrel, -32, -60, 64, 72);
      ctx.restore();
    }

    // Cached pedestal arch + swap dock
    const pedestal = this.getPedestalCache(world);
    if (pedestal) {
      ctx.drawImage(pedestal, LAUNCHER_X - 148, LAUNCHER_Y - 52, 240, 110);
    }

    // Animated glowing socket halo for loaded projectile
    const haloAlpha = 0.55 + Math.sin(time * 5) * 0.25;
    ctx.strokeStyle = activeSpecial
      ? `rgba(255, 224, 92, ${Math.min(1, haloAlpha + 0.3)})`
      : `rgba(255, 246, 198, ${haloAlpha})`;
    ctx.lineWidth = activeSpecial ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(LAUNCHER_X, LAUNCHER_Y, BUBBLE_RADIUS + 5.5, 0, Math.PI * 2);
    ctx.stroke();

    // Loaded bubble sitting snugly inside ornate launcher socket
    if (hasLoadedBubble) {
      const mainScale = 1 + swapPop * 0.16;
      ctx.save();
      ctx.translate(LAUNCHER_X, LAUNCHER_Y - swapPop * 7);
      ctx.scale(mainScale, mainScale);
      this.drawGlossyBubble(
        ctx,
        0,
        0,
        BUBBLE_RADIUS,
        currentColor,
        skin,
        showSymbols,
        time,
        undefined,
        false,
        activeSpecial ?? undefined
      );
      ctx.restore();
    }

    // Next bubble sitting on ornate SWAP pedestal
    const nextScale = 1 + swapPop * 0.14;
    ctx.save();
    ctx.translate(nextX, nextY - swapPop * 5);
    ctx.scale(nextScale, nextScale);
    this.drawGlossyBubble(
      ctx,
      0,
      0,
      15.5,
      nextColor,
      skin,
      showSymbols,
      time
    );
    ctx.restore();
  }

  private drawLightningBeam(
    ctx: CanvasRenderingContext2D,
    beam: LightningBeam,
    time: number
  ): void {
    const p = beam.life / beam.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, p);
    const grad = ctx.createLinearGradient(beam.x - 32, 0, beam.x + 32, 0);
    grad.addColorStop(0, 'rgba(70, 195, 255, 0)');
    grad.addColorStop(0.5, 'rgba(255, 255, 220, 0.95)');
    grad.addColorStop(1, 'rgba(70, 195, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(beam.x - 32, BOARD_TOP, 64, LAUNCHER_Y - BOARD_TOP);

    // Jagged electric core
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4 + p * 4;
    ctx.beginPath();
    ctx.moveTo(beam.x, BOARD_TOP);
    for (let y = BOARD_TOP + 24; y < LAUNCHER_Y; y += 34) {
      const jitter = Math.sin(time * 90 + y * 0.25) * 14;
      ctx.lineTo(beam.x + jitter, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: PooledParticle[]): void {
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      if (!pt.active) continue;
      const p = pt.life / pt.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p);
      ctx.translate(pt.x, pt.y);
      ctx.fillStyle = pt.color;

      if (pt.shape === 'star') {
        const s = pt.radius * (0.6 + p * 0.6);
        ctx.beginPath();
        for (let j = 0; j < 4; j++) {
          const a = (j * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * s * 1.4, Math.sin(a) * s * 1.4);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * s * 0.45, Math.sin(a + Math.PI / 4) * s * 0.45);
        }
        ctx.closePath();
        ctx.fill();
      } else if (pt.shape === 'ring') {
        const rad = pt.radius * (1.2 + (1 - p) * 2.4);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.2, 3.2 * p);
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.shape === 'spark') {
        const speed = Math.hypot(pt.vx, pt.vy);
        const angle = speed > 1 ? Math.atan2(pt.vy, pt.vx) : 0;
        const len = Math.max(pt.radius * 1.4, Math.min(20, speed * 0.045)) * (0.45 + p * 0.55);
        const halfW = Math.max(1.4, pt.radius * 0.42 * p);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(len, 0);
        ctx.lineTo(0, halfW);
        ctx.lineTo(-len * 0.75, 0);
        ctx.lineTo(0, -halfW);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, pt.radius * p), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
