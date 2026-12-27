import { drawAnimal } from './animal-renderer';
import { AimPoint } from './collision';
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
} from './types';
import { BossPhase } from './boss-system';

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
  currentColor: BubbleColor;
  nextColor: BubbleColor;
  activeSpecial: SpecialBubbleType | null;
  aimBoosterActive: boolean;
  canShoot: boolean;
  launcherRecoil: number;
  shakeX: number;
  shakeY: number;
  dangerActive: boolean;
  boss: { name: string; icon: string; phase: BossPhase; healthRatio: number; defeated: boolean } | null;
  ambientOnly?: boolean; // For decorative floating title background if needed
}

export class CanvasRenderer {
  private bgImages = new Map<string, HTMLImageElement>();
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
    const padX = 8;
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
    this.drawBoardFrame(ctx, state.world, state.dangerActive, state.time);

    // 3b. A visible, animated boss anchors every finale encounter.
    if (state.boss) this.drawBoss(ctx, state.boss, state.time);

    // 4. Aiming trajectory preview & ghost snap circle
    if (state.canShoot && !state.projectile && state.trajectory.length > 1) {
      this.drawTrajectory(
        ctx,
        state.trajectory,
        state.currentColor,
        state.activeSpecial,
        state.aimBoosterActive,
        state.time,
        state.snapPreview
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
      !state.projectile && state.canShoot
    );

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
    return { scale, offsetX, offsetY };
  }

  private drawBoss(
    ctx: CanvasRenderingContext2D,
    boss: NonNullable<RenderSceneState['boss']>,
    time: number
  ): void {
    const x = CANVAS_LOGICAL_WIDTH / 2;
    const y = 67 + Math.sin(time * 2.1) * 2.5;
    const phaseColor = boss.phase === 3 ? '#FF4B59' : boss.phase === 2 ? '#C66BFF' : '#52D7D0';
    const glow = 0.22 + Math.sin(time * 3.4) * 0.06;

    ctx.save();
    ctx.globalAlpha = boss.defeated ? 0.3 : 1;
    ctx.shadowColor = phaseColor;
    ctx.shadowBlur = 18;
    const aura = ctx.createRadialGradient(x, y, 7, x, y, 53);
    aura.addColorStop(0, phaseColor + '66');
    aura.addColorStop(1, phaseColor + '00');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(x, y, 58, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Heavy shoulders and animated claws make the boss read as a character, not a HUD icon.
    for (const side of [-1, 1]) {
      const clawX = x + side * (35 + Math.sin(time * 4 + side) * 3);
      const clawY = y + 9 + Math.cos(time * 3 + side) * 3;
      ctx.fillStyle = boss.phase === 3 ? '#741D38' : '#263B68';
      ctx.beginPath();
      ctx.ellipse(x + side * 31, y + 12, 15, 19, side * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = phaseColor;
      ctx.beginPath();
      ctx.moveTo(clawX - side * 8, clawY);
      ctx.lineTo(clawX + side * 8, clawY + 5);
      ctx.lineTo(clawX + side * 13, clawY + 19);
      ctx.lineTo(clawX + side * 2, clawY + 12);
      ctx.lineTo(clawX - side * 7, clawY + 20);
      ctx.closePath();
      ctx.fill();
    }

    const body = ctx.createRadialGradient(x - 13, y - 17, 3, x, y + 3, 39);
    body.addColorStop(0, boss.phase === 3 ? '#FFB1A1' : '#B7FFF0');
    body.addColorStop(0.42, boss.phase === 2 ? '#7447B7' : '#286F83');
    body.addColorStop(1, '#17233F');
    ctx.fillStyle = body;
    ctx.strokeStyle = phaseColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 34, 31, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crown horns and a bright vulnerable core.
    ctx.fillStyle = '#E8D8A0';
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 19);
    ctx.lineTo(x - 34, y - 39);
    ctx.lineTo(x - 10, y - 27);
    ctx.moveTo(x + 22, y - 19);
    ctx.lineTo(x + 34, y - 39);
    ctx.lineTo(x + 10, y - 27);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = boss.phase === 3 ? '#FFF16A' : '#FF4D6D';
    for (const eyeX of [x - 12, x + 12]) {
      ctx.beginPath();
      ctx.ellipse(eyeX, y - 3, 5.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFF4A8';
    ctx.globalAlpha *= 0.7 + glow;
    ctx.beginPath();
    ctx.arc(x, y + 15, 6 + Math.sin(time * 5) * 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = boss.defeated ? 0.3 : 1;

    ctx.font = '900 11px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(20, 18, 35, 0.9)';
    ctx.strokeText(boss.name.toUpperCase(), x, y + 47);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(boss.name.toUpperCase(), x, y + 47);

    if (!boss.defeated) {
      ctx.fillStyle = 'rgba(12, 18, 35, 0.72)';
      ctx.beginPath();
      ctx.roundRect(x - 35, y + 56, 70, 5, 3);
      ctx.fill();
      ctx.fillStyle = phaseColor;
      ctx.beginPath();
      ctx.roundRect(x - 35, y + 56, 70 * Math.max(0, Math.min(1, boss.healthRatio)), 5, 3);
      ctx.fill();
      ctx.font = '800 8px "Fredoka", sans-serif';
      ctx.fillStyle = phaseColor;
      ctx.fillText(boss.phase === 3 ? 'ENRAGED' : boss.phase === 2 ? 'AWAKENED' : 'PHASE I', x, y + 69);
    } else {
      ctx.font = '900 10px "Fredoka", sans-serif';
      ctx.fillStyle = '#B8FFD4';
      ctx.fillText('DEFEATED', x, y + 61);
    }
    ctx.restore();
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
    const key = `${world.id}:${iw}x${ih}`;

    if (this.bgCacheCanvas && this.bgCacheKey === key) {
      ctx.drawImage(this.bgCacheCanvas, 0, 0, iw, ih);
      return;
    }

    if (typeof document !== 'undefined') {
      if (!this.bgCacheCanvas) {
        this.bgCacheCanvas = document.createElement('canvas');
      }
      this.bgCacheCanvas.width = iw;
      this.bgCacheCanvas.height = ih;
      const bctx = this.bgCacheCanvas.getContext('2d');
      if (bctx) {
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
          bctx.drawImage(img, dx, dy, dw, dh);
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
    const key = world.id;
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

    const rx = BOARD_LEFT - 12;
    const ry = BOARD_TOP - 14;
    const rw = BOARD_WIDTH + 24;
    const rh = CANVAS_LOGICAL_HEIGHT - ry - 6;

    // Soft outer ambient drop shadow behind the entire game board window
    fctx.fillStyle = 'rgba(12, 18, 20, 0.28)';
    this.roundRect(fctx, rx + 2, ry + 8, rw - 4, rh - 2, 28);
    fctx.fill();

    // Subtle frosted tinted glass backing so glossy bubbles pop vividly over bright worlds
    const glassGrad = fctx.createLinearGradient(0, BOARD_TOP, 0, CANVAS_LOGICAL_HEIGHT);
    glassGrad.addColorStop(0, 'rgba(18, 30, 38, 0.36)');
    glassGrad.addColorStop(0.55, 'rgba(18, 30, 38, 0.2)');
    glassGrad.addColorStop(1, 'rgba(18, 30, 38, 0.34)');
    fctx.fillStyle = glassGrad;
    this.roundRect(fctx, BOARD_LEFT, BOARD_TOP, BOARD_WIDTH, rh - 18, 20);
    fctx.fill();

    // Subtle vertical light guide rails along inner walls for bank-shot readability
    fctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    fctx.lineWidth = 2;
    fctx.beginPath();
    fctx.moveTo(BOARD_LEFT + 2, BOARD_TOP + 18);
    fctx.lineTo(BOARD_LEFT + 2, LAUNCHER_Y - 12);
    fctx.moveTo(BOARD_RIGHT - 2, BOARD_TOP + 18);
    fctx.lineTo(BOARD_RIGHT - 2, LAUNCHER_Y - 12);
    fctx.stroke();

    // Thick 3D carved wood & gold-inlay storybook border frame
    fctx.strokeStyle = 'rgba(28, 16, 8, 0.65)';
    fctx.lineWidth = 14;
    this.roundRect(fctx, rx + 7, ry + 7, rw - 14, rh - 14, 26);
    fctx.stroke();

    fctx.strokeStyle = world.frameColor;
    fctx.lineWidth = 10;
    this.roundRect(fctx, rx + 7, ry + 7, rw - 14, rh - 14, 26);
    fctx.stroke();

    fctx.strokeStyle = '#F7E0A3';
    fctx.lineWidth = 2.6;
    this.roundRect(fctx, rx + 7, ry + 7, rw - 14, rh - 14, 26);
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
      fctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      fctx.fill();
      fctx.stroke();
      fctx.fillStyle = '#FFFFFF';
      fctx.beginPath();
      fctx.arc(cx - 1.5, cy - 1.5, 1.8, 0, Math.PI * 2);
      fctx.fill();
    }

    // Ornate carved ceiling anchor canopy bar
    const railGrad = fctx.createLinearGradient(0, BOARD_TOP - 13, 0, BOARD_TOP + 6);
    railGrad.addColorStop(0, '#FFF8E0');
    railGrad.addColorStop(0.5, world.accentHex);
    railGrad.addColorStop(1, world.frameColor);
    fctx.fillStyle = railGrad;
    fctx.strokeStyle = '#4A2E14';
    fctx.lineWidth = 2;
    this.roundRect(fctx, BOARD_LEFT - 4, BOARD_TOP - 10, BOARD_WIDTH + 8, 14, 7);
    fctx.fill();
    fctx.stroke();

    this.frameCacheCanvas = off;
    this.frameCacheKey = key;
    return off;
  }

  private drawBoardFrame(
    ctx: CanvasRenderingContext2D,
    world: WorldDef,
    dangerActive: boolean,
    time: number
  ): void {
    const cached = this.getBoardFrameCache(world);
    if (cached) {
      ctx.drawImage(cached, 0, 0, CANVAS_LOGICAL_WIDTH, CANVAS_LOGICAL_HEIGHT);
    }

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
    time: number,
    snapPreview: { x: number; y: number } | null
  ): void {
    const dotColor = special
      ? special === 'lightning'
        ? '#8CE8FF'
        : special === 'fire'
        ? '#FFA447'
        : '#FFFFFF'
      : BUBBLE_PALETTE[color].light;

    const animOffset = (time * 36) % 18;
    ctx.save();

    // A soft continuous guide makes the bank-shot path easier to read on small screens.
    // Keep it behind the dots so the existing color-coded markers remain clear.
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
      const pulse = 0.8 + 0.2 * Math.sin(time * 8 - i * 0.5 + animOffset * 0.1);
      ctx.globalAlpha = Math.max(0.42, (1 - frac * 0.42) * pulse);
      ctx.fillStyle = dotColor;
      ctx.strokeStyle = 'rgba(30, 20, 14, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2.6, r), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (snapPreview) {
      const pulse = 0.5 + (0.5 + 0.5 * Math.sin(time * 7)) * 0.22;
      const previewRadius = BUBBLE_RADIUS - 2;
      const previewGlow = ctx.createRadialGradient(
        snapPreview.x, snapPreview.y, previewRadius * 0.18,
        snapPreview.x, snapPreview.y, previewRadius * 1.35
      );
      previewGlow.addColorStop(0, 'rgba(255,255,255,0.2)');
      previewGlow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = pulse;
      ctx.fillStyle = previewGlow;
      ctx.beginPath();
      ctx.arc(snapPreview.x, snapPreview.y, previewRadius * 1.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(snapPreview.x, snapPreview.y, previewRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(snapPreview.x, snapPreview.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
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
    if (this.barrelCacheCanvas && this.barrelCacheKey === world.id) {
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
    this.barrelCacheKey = world.id;
    return off;
  }

  private getPedestalCache(world: WorldDef): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    if (this.pedestalCacheCanvas && this.pedestalCacheKey === world.id) {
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

    this.pedestalCacheCanvas = off;
    this.pedestalCacheKey = world.id;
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
    hasLoadedBubble: boolean
  ): void {
    const nextX = LAUNCHER_X - 84;
    const nextY = LAUNCHER_Y + 6;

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
      this.drawGlossyBubble(
        ctx,
        LAUNCHER_X,
        LAUNCHER_Y,
        BUBBLE_RADIUS,
        currentColor,
        skin,
        showSymbols,
        time,
        undefined,
        false,
        activeSpecial ?? undefined
      );
    }

    // Next bubble sitting on ornate SWAP pedestal
    this.drawGlossyBubble(
      ctx,
      nextX,
      nextY,
      15.5,
      nextColor,
      skin,
      showSymbols,
      time
    );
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
