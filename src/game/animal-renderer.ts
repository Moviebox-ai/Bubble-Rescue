import { AnimalId } from './types';

/**
 * Draw any of the 6 adorable baby animals centered at (x, y) with radius `r`.
 * Works inside translucent rescue bubbles (`happy = false`) and celebration animations (`happy = true`).
 */
export function drawAnimal(
  ctx: CanvasRenderingContext2D,
  animal: AnimalId,
  x: number,
  y: number,
  r: number,
  time: number,
  happy = false
): void {
  ctx.save();
  ctx.translate(x, y);
  const bob = happy ? Math.sin(time * 9) * r * 0.08 : Math.sin(time * 2.8 + x * 0.05) * r * 0.04;
  ctx.translate(0, bob);

  const blink = !happy && Math.sin(time * 1.4 + x * 0.17) > 0.965;
  const s = r * 0.86;

  // Soft warm inner silhouette glow behind animal for crisp contrast against bubble color
  ctx.fillStyle = happy ? 'rgba(255, 252, 210, 0.45)' : 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  ctx.arc(0, s * 0.06, s * 0.78, 0, Math.PI * 2);
  ctx.fill();

  switch (animal) {
    case 'panda':
      drawPanda(ctx, s, happy, blink);
      break;
    case 'rabbit':
      drawRabbit(ctx, s, happy, blink, time);
      break;
    case 'kitten':
      drawKitten(ctx, s, happy, blink);
      break;
    case 'puppy':
      drawPuppy(ctx, s, happy, blink);
      break;
    case 'fox':
      drawFox(ctx, s, happy, blink);
      break;
    case 'penguin':
      drawPenguin(ctx, s, happy, blink);
      break;
    case 'koala':
      drawKoala(ctx, s, happy, blink);
      break;
    case 'duckling':
      drawDuckling(ctx, s, happy, blink);
      break;
    case 'bear':
      drawBear(ctx, s, happy, blink);
      break;
    case 'owl':
      drawOwl(ctx, s, happy, blink);
      break;
    case 'hamster':
      drawHamster(ctx, s, happy, blink);
      break;
    case 'unicorn':
      drawUnicorn(ctx, s, happy, blink);
      break;
  }

  // Adorable tiny peeking paws resting against the bottom rim of the rescue bubble
  if (!happy) {
    const pawWave = Math.sin(time * 3.4 + x * 0.07) * s * 0.04;
    const pawColor =
      animal === 'panda'
        ? '#2C282B'
        : animal === 'penguin'
        ? '#334866'
        : animal === 'fox'
        ? '#F47F34'
        : animal === 'puppy'
        ? '#EBB986'
        : animal === 'kitten'
        ? '#FFD39B'
        : animal === 'koala'
        ? '#9CA6B0'
        : animal === 'duckling'
        ? '#FF9C24'
        : animal === 'bear'
        ? '#B8784A'
        : animal === 'owl'
        ? '#8E73B8'
        : animal === 'hamster'
        ? '#F4C38A'
        : animal === 'unicorn'
        ? '#FFE8FA'
        : '#FFF5F0';
    const pawOutline =
      animal === 'panda' || animal === 'penguin' ? '#1A181A' : 'rgba(92, 62, 42, 0.65)';
    ctx.fillStyle = pawColor;
    ctx.strokeStyle = pawOutline;
    ctx.lineWidth = Math.max(1, s * 0.06);
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(
        dir * s * 0.34,
        s * 0.62 + (dir === 1 ? pawWave : -pawWave),
        s * 0.16,
        s * 0.11,
        dir * 0.25,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Little floating happy sparkle hearts during rescue flight!
    const floatY = -s * 0.85 - Math.abs(Math.sin(time * 7)) * s * 0.2;
    ctx.fillStyle = '#FF6A94';
    ctx.beginPath();
    ctx.arc(-s * 0.32, floatY, s * 0.11, 0, Math.PI * 2);
    ctx.arc(-s * 0.16, floatY, s * 0.11, 0, Math.PI * 2);
    ctx.moveTo(-s * 0.42, floatY + s * 0.03);
    ctx.lineTo(-s * 0.24, floatY + s * 0.26);
    ctx.lineTo(-s * 0.06, floatY + s * 0.03);
    ctx.fill();

    ctx.fillStyle = '#FFE45E';
    const sx = s * 0.38;
    const sy = floatY + s * 0.08;
    ctx.beginPath();
    ctx.moveTo(sx, sy - s * 0.16);
    ctx.lineTo(sx + s * 0.06, sy - s * 0.05);
    ctx.lineTo(sx + s * 0.16, sy);
    ctx.lineTo(sx + s * 0.06, sy + s * 0.05);
    ctx.lineTo(sx, sy + s * 0.16);
    ctx.lineTo(sx - s * 0.06, sy + s * 0.05);
    ctx.lineTo(sx - s * 0.16, sy);
    ctx.lineTo(sx - s * 0.06, sy - s * 0.05);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawEyesAndBlush(
  ctx: CanvasRenderingContext2D,
  s: number,
  eyeY: number,
  eyeOffsetX: number,
  happy: boolean,
  blink: boolean,
  blushColor = 'rgba(255, 130, 150, 0.55)'
): void {
  // Rosy cheeks
  ctx.fillStyle = blushColor;
  ctx.beginPath();
  ctx.ellipse(-eyeOffsetX * 1.25, eyeY + s * 0.18, s * 0.16, s * 0.095, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeOffsetX * 1.25, eyeY + s * 0.18, s * 0.16, s * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();

  if (happy) {
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = Math.max(1.4, s * 0.1);
    ctx.lineCap = 'round';
    // Happy curved eyes
    ctx.beginPath();
    ctx.arc(-eyeOffsetX, eyeY + s * 0.04, s * 0.12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeOffsetX, eyeY + s * 0.04, s * 0.12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    return;
  }

  if (blink) {
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = Math.max(1.4, s * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-eyeOffsetX - s * 0.1, eyeY);
    ctx.lineTo(-eyeOffsetX + s * 0.1, eyeY);
    ctx.moveTo(eyeOffsetX - s * 0.1, eyeY);
    ctx.lineTo(eyeOffsetX + s * 0.1, eyeY);
    ctx.stroke();
    return;
  }

  // Big glossy cartoon eyes
  for (const dir of [-1, 1]) {
    const ex = dir * eyeOffsetX;
    ctx.fillStyle = '#1D1A1A';
    ctx.beginPath();
    ctx.arc(ex, eyeY, s * 0.125, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - s * 0.04, eyeY - s * 0.045, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + s * 0.035, eyeY + s * 0.04, s * 0.025, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSmile(ctx: CanvasRenderingContext2D, s: number, y: number, happy: boolean): void {
  ctx.strokeStyle = '#2B211C';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (happy) {
    ctx.fillStyle = '#E86A7D';
    ctx.arc(0, y + s * 0.02, s * 0.13, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.moveTo(-s * 0.1, y);
    ctx.quadraticCurveTo(-s * 0.04, y + s * 0.09, 0, y + s * 0.01);
    ctx.quadraticCurveTo(s * 0.04, y + s * 0.09, s * 0.1, y);
    ctx.stroke();
  }
}

function drawPanda(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Round ears
  ctx.fillStyle = '#2C282B';
  ctx.beginPath();
  ctx.arc(-s * 0.56, -s * 0.5, s * 0.27, 0, Math.PI * 2);
  ctx.arc(s * 0.56, -s * 0.5, s * 0.27, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#2C282B';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.04, s * 0.72, s * 0.64, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eye patches
  ctx.fillStyle = '#332E32';
  ctx.beginPath();
  ctx.ellipse(-s * 0.28, -s * 0.04, s * 0.2, s * 0.24, -0.25, 0, Math.PI * 2);
  ctx.ellipse(s * 0.28, -s * 0.04, s * 0.2, s * 0.24, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // White eye dots inside dark patches
  if (!happy && !blink) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-s * 0.28, -s * 0.06, s * 0.085, 0, Math.PI * 2);
    ctx.arc(s * 0.28, -s * 0.06, s * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1B181A';
    ctx.beginPath();
    ctx.arc(-s * 0.27, -s * 0.055, s * 0.05, 0, Math.PI * 2);
    ctx.arc(s * 0.27, -s * 0.055, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.3, s * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-s * 0.28, -s * 0.03, s * 0.09, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.28, -s * 0.03, s * 0.09, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Blush
  ctx.fillStyle = 'rgba(255, 130, 155, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.44, s * 0.16, s * 0.12, s * 0.075, 0, 0, Math.PI * 2);
  ctx.ellipse(s * 0.44, s * 0.16, s * 0.12, s * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nose
  ctx.fillStyle = '#2C282B';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.12, s * 0.12, s * 0.085, 0, 0, Math.PI * 2);
  ctx.fill();

  drawSmile(ctx, s, s * 0.24, happy);
}

function drawRabbit(
  ctx: CanvasRenderingContext2D,
  s: number,
  happy: boolean,
  blink: boolean,
  time: number
): void {
  const wiggle = Math.sin(time * 3.5) * 0.06;
  // Long floppy ears
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * s * 0.34, -s * 0.45);
    ctx.rotate(dir * (0.2 + wiggle));
    ctx.fillStyle = '#FFF5F0';
    ctx.strokeStyle = '#9C7C72';
    ctx.lineWidth = Math.max(1.2, s * 0.07);
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.32, s * 0.2, s * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7AAB8';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.3, s * 0.11, s * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Head
  ctx.fillStyle = '#FFF5F0';
  ctx.strokeStyle = '#9C7C72';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.1, s * 0.68, s * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawEyesAndBlush(ctx, s, s * 0.04, s * 0.27, happy, blink);

  // Pink button nose
  ctx.fillStyle = '#F48498';
  ctx.beginPath();
  ctx.arc(0, s * 0.18, s * 0.085, 0, Math.PI * 2);
  ctx.fill();
  drawSmile(ctx, s, s * 0.28, happy);
}

function drawKitten(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Triangular ears
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#FFBE76';
    ctx.strokeStyle = '#8F5019';
    ctx.lineWidth = Math.max(1.2, s * 0.07);
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.22, -s * 0.35);
    ctx.lineTo(dir * s * 0.64, -s * 0.72);
    ctx.lineTo(dir * s * 0.6, -s * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFA3B5';
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.31, -s * 0.32);
    ctx.lineTo(dir * s * 0.56, -s * 0.56);
    ctx.lineTo(dir * s * 0.52, -s * 0.15);
    ctx.closePath();
    ctx.fill();
  }

  // Head
  ctx.fillStyle = '#FFD39B';
  ctx.strokeStyle = '#8F5019';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.08, s * 0.69, s * 0.59, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tabby forehead stripes
  ctx.fillStyle = '#D97E30';
  for (const ox of [-0.18, 0, 0.18]) {
    ctx.beginPath();
    ctx.ellipse(s * ox, -s * 0.36, s * 0.055, s * 0.13, ox * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEyesAndBlush(ctx, s, s * 0.02, s * 0.27, happy, blink);

  // Whiskers
  ctx.strokeStyle = '#8F5019';
  ctx.lineWidth = Math.max(1, s * 0.05);
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.45, s * 0.18);
    ctx.lineTo(dir * s * 0.78, s * 0.12);
    ctx.moveTo(dir * s * 0.45, s * 0.27);
    ctx.lineTo(dir * s * 0.76, s * 0.31);
    ctx.stroke();
  }

  ctx.fillStyle = '#F27C92';
  ctx.beginPath();
  ctx.moveTo(-s * 0.08, s * 0.16);
  ctx.lineTo(s * 0.08, s * 0.16);
  ctx.lineTo(0, s * 0.26);
  ctx.closePath();
  ctx.fill();
  drawSmile(ctx, s, s * 0.29, happy);
}

function drawPuppy(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Floppy brown ears
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#8D552E';
    ctx.strokeStyle = '#532F16';
    ctx.lineWidth = Math.max(1.2, s * 0.07);
    ctx.beginPath();
    ctx.ellipse(dir * s * 0.62, s * 0.1, s * 0.23, s * 0.42, dir * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = '#EBB986';
  ctx.strokeStyle = '#6B3E1E';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.04, s * 0.65, s * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream muzzle
  ctx.fillStyle = '#FFF3E1';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.26, s * 0.36, s * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEyesAndBlush(ctx, s, -s * 0.04, s * 0.26, happy, blink);

  // Big glossy dog nose
  ctx.fillStyle = '#332219';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.16, s * 0.13, s * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();

  // Happy little pink tongue
  if (happy) {
    ctx.fillStyle = '#F26A8D';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.38, s * 0.1, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSmile(ctx, s, s * 0.28, happy);
}

function drawFox(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Tall pointed ears
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#F0712B';
    ctx.strokeStyle = '#7E320B';
    ctx.lineWidth = Math.max(1.2, s * 0.07);
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.18, -s * 0.32);
    ctx.lineTo(dir * s * 0.65, -s * 0.8);
    ctx.lineTo(dir * s * 0.62, -s * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF2E1';
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.28, -s * 0.3);
    ctx.lineTo(dir * s * 0.56, -s * 0.6);
    ctx.lineTo(dir * s * 0.53, -s * 0.12);
    ctx.closePath();
    ctx.fill();
  }

  // Head
  ctx.fillStyle = '#F47F34';
  ctx.strokeStyle = '#7E320B';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.08, s * 0.72, s * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fluffy white cheek fur
  ctx.fillStyle = '#FFF4E6';
  ctx.beginPath();
  ctx.moveTo(-s * 0.72, s * 0.12);
  ctx.quadraticCurveTo(-s * 0.2, s * 0.05, 0, s * 0.26);
  ctx.quadraticCurveTo(s * 0.2, s * 0.05, s * 0.72, s * 0.12);
  ctx.quadraticCurveTo(s * 0.45, s * 0.62, 0, s * 0.62);
  ctx.quadraticCurveTo(-s * 0.45, s * 0.62, -s * 0.72, s * 0.12);
  ctx.fill();

  drawEyesAndBlush(ctx, s, -s * 0.02, s * 0.28, happy, blink);

  ctx.fillStyle = '#2B211C';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.22, s * 0.11, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  drawSmile(ctx, s, s * 0.34, happy);
}

function drawPenguin(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Cute round penguin silhouette
  ctx.fillStyle = '#334866';
  ctx.strokeStyle = '#1D293A';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.06, s * 0.64, s * 0.67, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Little side wings
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * s * 0.62, s * 0.2, s * 0.15, s * 0.28, dir * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heart-shaped white face/belly
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(-s * 0.2, s * 0.04, s * 0.29, s * 0.3, 0, 0, Math.PI * 2);
  ctx.ellipse(s * 0.2, s * 0.04, s * 0.29, s * 0.3, 0, 0, Math.PI * 2);
  ctx.ellipse(0, s * 0.26, s * 0.46, s * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEyesAndBlush(ctx, s, -s * 0.02, s * 0.22, happy, blink);

  // Orange beak
  ctx.fillStyle = '#FF9C24';
  ctx.strokeStyle = '#A65400';
  ctx.lineWidth = Math.max(1, s * 0.055);
  ctx.beginPath();
  ctx.moveTo(-s * 0.14, s * 0.15);
  ctx.lineTo(s * 0.14, s * 0.15);
  ctx.lineTo(0, s * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawKoala(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Big fuzzy round ears with cream inner fluff
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#9EA8B3';
    ctx.strokeStyle = '#4B5560';
    ctx.lineWidth = Math.max(1.2, s * 0.07);
    ctx.beginPath();
    ctx.arc(dir * s * 0.58, -s * 0.28, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F7F2EC';
    ctx.beginPath();
    ctx.arc(dir * s * 0.56, -s * 0.26, s * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }

  // Round head
  ctx.fillStyle = '#B5BEC7';
  ctx.strokeStyle = '#4B5560';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.06, s * 0.66, s * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawEyesAndBlush(ctx, s, -s * 0.02, s * 0.29, happy, blink);

  // Cute big oval koala nose
  ctx.fillStyle = '#333840';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.16, s * 0.16, s * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.05, s * 0.08, s * 0.05, s * 0.035, -0.4, 0, Math.PI * 2);
  ctx.fill();

  drawSmile(ctx, s, s * 0.36, happy);
}

function drawDuckling(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Cute curled golden feather tuft on top
  ctx.fillStyle = '#FFD93B';
  ctx.strokeStyle = '#A66E00';
  ctx.lineWidth = Math.max(1.1, s * 0.065);
  ctx.beginPath();
  ctx.ellipse(-s * 0.05, -s * 0.6, s * 0.14, s * 0.22, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(s * 0.1, -s * 0.56, s * 0.11, s * 0.18, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sunny round head
  ctx.fillStyle = '#FFE457';
  ctx.strokeStyle = '#B87800';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.06, s * 0.66, s * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft sunlit belly patch
  ctx.fillStyle = '#FFF7C2';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.38, s * 0.38, s * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEyesAndBlush(ctx, s, -s * 0.02, s * 0.26, happy, blink, 'rgba(255, 118, 120, 0.6)');

  // Plump rounded duck bill
  ctx.fillStyle = '#FF9021';
  ctx.strokeStyle = '#A84700';
  ctx.lineWidth = Math.max(1.1, s * 0.06);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.22, s * 0.24, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, s * 0.22);
  ctx.quadraticCurveTo(0, happy ? s * 0.3 : s * 0.26, s * 0.18, s * 0.22);
  ctx.stroke();
}

function drawBear(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Round teddy ears
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#B57444';
    ctx.strokeStyle = '#5C3316';
    ctx.lineWidth = Math.max(1.2, s * 0.07);
    ctx.beginPath();
    ctx.arc(dir * s * 0.52, -s * 0.44, s * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E8BE96';
    ctx.beginPath();
    ctx.arc(dir * s * 0.52, -s * 0.43, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = '#C48352';
  ctx.strokeStyle = '#5C3316';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.05, s * 0.68, s * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cozy cream snout
  ctx.fillStyle = '#F7E3CC';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.25, s * 0.34, s * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEyesAndBlush(ctx, s, -s * 0.06, s * 0.27, happy, blink);

  // Dark button nose
  ctx.fillStyle = '#382114';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.15, s * 0.13, s * 0.095, 0, 0, Math.PI * 2);
  ctx.fill();

  drawSmile(ctx, s, s * 0.27, happy);
}

function drawOwl(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Cute ear tufts
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#7C5FA8';
    ctx.strokeStyle = '#3E2B5C';
    ctx.lineWidth = Math.max(1.1, s * 0.065);
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.22, -s * 0.44);
    ctx.lineTo(dir * s * 0.56, -s * 0.72);
    ctx.lineTo(dir * s * 0.56, -s * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Plum feathered owl body/head
  ctx.fillStyle = '#9276BC';
  ctx.strokeStyle = '#3E2B5C';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.06, s * 0.64, s * 0.64, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Heart-shaped pale facial disc
  ctx.fillStyle = '#F7F0FF';
  ctx.beginPath();
  ctx.arc(-s * 0.22, -s * 0.02, s * 0.28, 0, Math.PI * 2);
  ctx.arc(s * 0.22, -s * 0.02, s * 0.28, 0, Math.PI * 2);
  ctx.ellipse(0, s * 0.26, s * 0.42, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEyesAndBlush(ctx, s, -s * 0.02, s * 0.24, happy, blink);

  // Cute golden beak
  ctx.fillStyle = '#FFB224';
  ctx.strokeStyle = '#995700';
  ctx.lineWidth = Math.max(1, s * 0.055);
  ctx.beginPath();
  ctx.moveTo(-s * 0.11, s * 0.12);
  ctx.lineTo(s * 0.11, s * 0.12);
  ctx.lineTo(0, s * 0.29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawHamster(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Tiny rounded ears
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#EAA761';
    ctx.strokeStyle = '#8A4F1C';
    ctx.lineWidth = Math.max(1.1, s * 0.065);
    ctx.beginPath();
    ctx.arc(dir * s * 0.48, -s * 0.44, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFA8C0';
    ctx.beginPath();
    ctx.arc(dir * s * 0.48, -s * 0.43, s * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Extra chubby hamster face
  ctx.fillStyle = '#F5BA78';
  ctx.strokeStyle = '#8A4F1C';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.08, s * 0.72, s * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Puffy white cheek pouches
  ctx.fillStyle = '#FFF9F0';
  ctx.beginPath();
  ctx.arc(-s * 0.36, s * 0.24, s * 0.28, 0, Math.PI * 2);
  ctx.arc(s * 0.36, s * 0.24, s * 0.28, 0, Math.PI * 2);
  ctx.ellipse(0, s * 0.28, s * 0.32, s * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEyesAndBlush(ctx, s, -s * 0.02, s * 0.25, happy, blink, 'rgba(255, 118, 152, 0.7)');

  // Tiny pink button nose
  ctx.fillStyle = '#F47696';
  ctx.beginPath();
  ctx.arc(0, s * 0.14, s * 0.08, 0, Math.PI * 2);
  ctx.fill();

  drawSmile(ctx, s, s * 0.24, happy);
}

function drawUnicorn(ctx: CanvasRenderingContext2D, s: number, happy: boolean, blink: boolean): void {
  // Golden spiral magical horn
  ctx.fillStyle = '#FFD94A';
  ctx.strokeStyle = '#9E6800';
  ctx.lineWidth = Math.max(1.1, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(-s * 0.14, -s * 0.36);
  ctx.lineTo(0, -s * 0.86);
  ctx.lineTo(s * 0.14, -s * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute pony ears
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#FFF9FF';
    ctx.strokeStyle = '#8F63A8';
    ctx.lineWidth = Math.max(1.1, s * 0.065);
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.2, -s * 0.38);
    ctx.lineTo(dir * s * 0.56, -s * 0.7);
    ctx.lineTo(dir * s * 0.5, -s * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = '#FFF9FF';
  ctx.strokeStyle = '#8F63A8';
  ctx.lineWidth = Math.max(1.2, s * 0.075);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.08, s * 0.65, s * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pastel rainbow mane bangs
  const maneColors = ['#FF7CB8', '#89E0FF', '#C48CFF'];
  maneColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(-s * 0.22 + i * s * 0.2, -s * 0.36, s * 0.16, s * 0.13, -0.25 + i * 0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  drawEyesAndBlush(ctx, s, s * 0.02, s * 0.27, happy, blink, 'rgba(255, 130, 210, 0.65)');

  // Cute snout & gentle nostrils
  ctx.fillStyle = '#FFE8FA';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.28, s * 0.28, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8F63A8';
  ctx.beginPath();
  ctx.arc(-s * 0.09, s * 0.24, s * 0.04, 0, Math.PI * 2);
  ctx.arc(s * 0.09, s * 0.24, s * 0.04, 0, Math.PI * 2);
  ctx.fill();

  drawSmile(ctx, s, s * 0.34, happy);
}
