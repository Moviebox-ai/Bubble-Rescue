import { useId } from 'react';

const ASSET_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
const brandAsset = (file: string): string =>
  `${ASSET_BASE.endsWith('/') ? ASSET_BASE : `${ASSET_BASE}/`}src/assets/images/${file}`;

export const GUBLOO_PALETTE = [
  { name: 'Royal Purple', hex: '#7654E8', role: 'Primary brand & 3D gloss' },
  { name: 'Aqua Blue', hex: '#28D9D0', role: 'Bubble shine & accent' },
  { name: 'Golden Yellow', hex: '#FFD45A', role: 'Crown, stars & CTAs' },
  { name: 'Deep Navy', hex: '#17152D', role: 'Depth, shadows & sky' },
  { name: 'Pure White', hex: '#FFFFFF', role: 'Highlights & crisp type' },
] as const;

export const GUBLOO_ASSETS = {
  mascot: brandAsset('gubloo_mascot_1798215678533.jpg'),
  appIcon: brandAsset('gubloo_app_icon_1798215678327.jpg'),
  featureBanner: brandAsset('gubloo_feature_banner_1798215680691.jpg'),
  heroSplash: brandAsset('gubloo_hero_splash_1798215678458.jpg'),
  socialAvatar: brandAsset('gubloo_social_avatar_1798215679111.jpg'),
} as const;

export interface GublooWordmarkProps {
  variant?: 'dark' | 'light' | 'transparent' | 'game';
  layout?: 'stacked' | 'horizontal';
  showTagline?: boolean;
  showHindi?: boolean;
  className?: string;
  id?: string;
}

/**
 * Custom 3D glossy GUBLOO wordmark where both "O" letters are rendered as
 * shiny transparent soap bubbles with specular reflections and exact spelling.
 */
export function GublooLogo({
  variant = 'dark',
  layout = 'stacked',
  showTagline = true,
  showHindi = false,
  className = '',
  id,
}: GublooWordmarkProps) {
  const uid = useId().replace(/:/g, '');
  const isLight = variant === 'light';
  const isGame = variant === 'game';

  const letterGradId = `gbl-letter-${uid}`;
  const letterDepth = isLight ? '#3B288A' : '#17152D';
  const strokeMain = isLight ? '#231D54' : '#17152D';
  const glossId = `gbl-gloss-${uid}`;
  const bubbleO1Id = `gbl-o1-${uid}`;
  const bubbleO2Id = `gbl-o2-${uid}`;
  const bubbleRimId = `gbl-rim-${uid}`;
  const ribbonId = `gbl-rib-${uid}`;
  const glowFilterId = `gbl-glow-${uid}`;

  const subColor = isLight ? '#5236C9' : '#FFD45A';
  const taglineColor = isLight ? '#2E2857' : '#FFFFFF';
  const hindiColor = isLight ? '#7654E8' : '#7BF2EB';

  const letterGlyphs = [
    { ch: 'G', x: 104 },
    { ch: 'U', x: 194 },
    { ch: 'B', x: 282 },
    { ch: 'L', x: 356 },
  ];

  const renderBubbleO = (cx: number, cy: number, r: number, gradId: string, tilt: number) => (
    <g transform={`translate(${cx} ${cy}) rotate(${tilt})`}>
      {/* 3D depth drop circle */}
      <circle cx="0" cy="8" r={r + 1.5} fill={letterDepth} opacity={isLight ? 0.9 : 0.95} />
      {/* Outer glossy soap bubble shell */}
      <circle
        cx="0"
        cy="0"
        r={r}
        fill={`url(#${gradId})`}
        stroke={strokeMain}
        strokeWidth="6"
      />
      {/* Iridescent inner rim ring */}
      <circle
        cx="0"
        cy="0"
        r={r - 5}
        fill="none"
        stroke={`url(#${bubbleRimId})`}
        strokeWidth="4.5"
        opacity="0.92"
      />
      {/* Transparent bubble center hole so it unmistakably reads as the letter "O" */}
      <circle
        cx="0"
        cy="1"
        r={r * 0.41}
        fill={isLight ? '#FFFFFF' : '#17152D'}
        fillOpacity={variant === 'transparent' ? 0.16 : isLight ? 0.94 : 0.56}
        stroke={isLight ? '#5B3ED9' : '#B7FFF9'}
        strokeWidth="3.5"
        strokeOpacity="0.88"
      />
      {/* Inner hole bottom-right aqua bounce */}
      <path
        d={`M ${-r * 0.24} ${r * 0.28} A ${r * 0.4} ${r * 0.4} 0 0 0 ${r * 0.34} ${r * 0.05}`}
        fill="none"
        stroke="#28D9D0"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Large top-left curved soap specular highlight */}
      <path
        d={`M ${-r * 0.58} ${-r * 0.14} A ${r * 0.62} ${r * 0.62} 0 0 1 ${-r * 0.04} ${-r * 0.66}`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="7.5"
        strokeLinecap="round"
        opacity="0.95"
      />
      {/* Secondary top highlight oval */}
      <ellipse
        cx={-r * 0.28}
        cy={-r * 0.52}
        rx={r * 0.16}
        ry={r * 0.09}
        transform={`rotate(-28 ${-r * 0.28} ${-r * 0.52})`}
        fill="#FFFFFF"
        opacity="0.96"
      />
      {/* Bottom-right aqua caustic reflection */}
      <path
        d={`M ${r * 0.18} ${r * 0.63} A ${r * 0.66} ${r * 0.66} 0 0 0 ${r * 0.62} ${r * 0.12}`}
        fill="none"
        stroke="#7BF7F1"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Tiny sparkle star */}
      <path
        d={`M ${r * 0.48} ${-r * 0.44} L ${r * 0.52} ${-r * 0.32} L ${r * 0.64} ${-r * 0.28} L ${r * 0.52} ${-r * 0.24} L ${r * 0.48} ${-r * 0.12} L ${r * 0.44} ${-r * 0.24} L ${r * 0.32} ${-r * 0.28} L ${r * 0.44} ${-r * 0.32} Z`}
        fill="#FFD45A"
      />
    </g>
  );

  const renderSharedDefs = () => (
    <defs>
      <linearGradient id={letterGradId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="18%" stopColor="#B8FBF6" />
        <stop offset="52%" stopColor="#28D9D0" />
        <stop offset="86%" stopColor="#7654E8" />
        <stop offset="100%" stopColor="#5835C8" />
      </linearGradient>
      <linearGradient id={glossId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
        <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={bubbleO1Id} cx="32%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
        <stop offset="28%" stopColor="#69F0EA" stopOpacity="0.88" />
        <stop offset="68%" stopColor="#7654E8" stopOpacity="0.86" />
        <stop offset="100%" stopColor="#40239C" stopOpacity="0.96" />
      </radialGradient>
      <radialGradient id={bubbleO2Id} cx="30%" cy="26%" r="74%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
        <stop offset="28%" stopColor="#9DFBF6" stopOpacity="0.88" />
        <stop offset="65%" stopColor="#28D9D0" stopOpacity="0.86" />
        <stop offset="100%" stopColor="#6541DE" stopOpacity="0.96" />
      </radialGradient>
      <linearGradient id={bubbleRimId} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="40%" stopColor="#28D9D0" />
        <stop offset="75%" stopColor="#FFD45A" />
        <stop offset="100%" stopColor="#7654E8" />
      </linearGradient>
      <linearGradient id={ribbonId} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#5D3BD6" />
        <stop offset="50%" stopColor="#7654E8" />
        <stop offset="100%" stopColor="#1DBEB5" />
      </linearGradient>
      <filter id={glowFilterId} x="-15%" y="-25%" width="130%" height="160%">
        <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#17152D" floodOpacity="0.45" />
      </filter>
    </defs>
  );

  if (layout === 'horizontal') {
    return (
      <svg
        id={id}
        viewBox="0 0 860 190"
        className={className}
        role="img"
        aria-label="GUBLOO GAMES — POP. PLAY. RESCUE!"
        xmlns="http://www.w3.org/2000/svg"
      >
        {renderSharedDefs()}
        {/* Emblem crown + glossy bubble badge on left */}
        <g transform="translate(96 98)" filter={`url(#${glowFilterId})`}>
          <circle cx="0" cy="4" r="64" fill="#17152D" opacity="0.55" />
          <circle cx="0" cy="0" r="60" fill={`url(#${bubbleO1Id})`} stroke="#FFFFFF" strokeWidth="5" />
          <path d="M -38 -8 A 40 40 0 0 1 -4 -42" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" opacity="0.9" />
          <circle cx="-18" cy="-8" r="9" fill="#17152D" />
          <circle cx="-21" cy="-11" r="3.4" fill="#FFFFFF" />
          <circle cx="18" cy="-8" r="9" fill="#17152D" />
          <circle cx="15" cy="-11" r="3.4" fill="#FFFFFF" />
          <path d="M -16 14 Q 0 32 16 14" fill="none" stroke="#17152D" strokeWidth="5.5" strokeLinecap="round" />
          <ellipse cx="-29" cy="9" rx="7" ry="4.5" fill="#FF89B0" opacity="0.65" />
          <ellipse cx="29" cy="9" rx="7" ry="4.5" fill="#FF89B0" opacity="0.65" />
          {/* Tiny golden crown */}
          <g transform="translate(18 -56) rotate(18)">
            <path
              d="M -22 14 L -26 -8 L -9 3 L 0 -18 L 9 3 L 26 -8 L 22 14 Z"
              fill="#FFD45A"
              stroke="#17152D"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <rect x="-22" y="10" width="44" height="8" rx="3" fill="#F2AE1C" stroke="#17152D" strokeWidth="3.5" />
            <circle cx="0" cy="1" r="3.5" fill="#7654E8" />
          </g>
        </g>

        {/* Wordmark group on right */}
        <g transform="translate(188 -6) scale(0.96)">
          {/* 3D depth */}
          {letterGlyphs.map(({ ch, x }) => (
            <text
              key={`hd-${ch}`}
              x={x}
              y="128"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
              fontSize="112"
              fontWeight="700"
              fill={letterDepth}
              stroke={letterDepth}
              strokeWidth="18"
              strokeLinejoin="round"
            >
              {ch}
            </text>
          ))}
          {/* Main gradient letters */}
          {letterGlyphs.map(({ ch, x }) => (
            <text
              key={`hf-${ch}`}
              x={x}
              y="119"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
              fontSize="112"
              fontWeight="700"
              fill={`url(#${letterGradId})`}
              stroke={strokeMain}
              strokeWidth="12"
              strokeLinejoin="round"
              style={{ paintOrder: 'stroke fill' }}
            >
              {ch}
            </text>
          ))}
          {renderBubbleO(434, 81, 41, bubbleO1Id, -6)}
          {renderBubbleO(526, 81, 41, bubbleO2Id, 7)}
          {/* GAMES + Tagline on one balanced row */}
          <text
            x="320"
            y="168"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
            fontSize="30"
            fontWeight="700"
            letterSpacing="9"
            fill={subColor}
            stroke={isLight ? 'none' : '#17152D'}
            strokeWidth={isLight ? 0 : 7}
            strokeLinejoin="round"
            style={{ paintOrder: 'stroke fill' }}
          >
            {showTagline ? 'GAMES  •  POP. PLAY. RESCUE!' : 'GAMES'}
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg
      id={id}
      viewBox={showHindi ? '0 0 640 278' : '0 0 640 248'}
      className={className}
      role="img"
      aria-label={isGame ? 'GUBLOO – Bubble Rescue Adventure' : 'GUBLOO GAMES — POP. PLAY. RESCUE!'}
      xmlns="http://www.w3.org/2000/svg"
    >
      {renderSharedDefs()}

      {/* Decorative floating mini bubbles */}
      <g opacity="0.9">
        <circle cx="34" cy="48" r="14" fill={`url(#${bubbleO2Id})`} stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx="29" cy="43" r="4" fill="#FFFFFF" opacity="0.9" />
        <circle cx="606" cy="46" r="16" fill={`url(#${bubbleO1Id})`} stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx="600" cy="40" r="4.5" fill="#FFFFFF" opacity="0.9" />
        <circle cx="596" cy="146" r="9" fill="#FFD45A" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="48" cy="144" r="8" fill="#28D9D0" stroke="#FFFFFF" strokeWidth="2" />
        {/* Sparkles */}
        <path d="M 140 22 L 143 32 L 153 35 L 143 38 L 140 48 L 137 38 L 127 35 L 137 32 Z" fill="#FFD45A" />
        <path d="M 498 18 L 500 26 L 508 28 L 500 30 L 498 38 L 496 30 L 488 28 L 496 26 Z" fill="#FFFFFF" />
      </g>

      {/* Main 3D wordmark "GUBLOO" with exact letter placement */}
      <g filter={variant === 'transparent' ? undefined : `url(#${glowFilterId})`}>
        {/* Deep navy 3D extrusion layer */}
        {letterGlyphs.map(({ ch, x }) => (
          <text
            key={`d-${ch}`}
            x={x}
            y="141"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
            fontSize="118"
            fontWeight="700"
            fill={letterDepth}
            stroke={letterDepth}
            strokeWidth="22"
            strokeLinejoin="round"
          >
            {ch}
          </text>
        ))}

        {/* Glossy gradient fill + thick crisp border */}
        {letterGlyphs.map(({ ch, x }) => (
          <text
            key={`f-${ch}`}
            x={x}
            y="131"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
            fontSize="118"
            fontWeight="700"
            fill={`url(#${letterGradId})`}
            stroke={strokeMain}
            strokeWidth="13"
            strokeLinejoin="round"
            style={{ paintOrder: 'stroke fill' }}
          >
            {ch}
          </text>
        ))}

        {/* Subtle glossy sheen overlay across letter tops */}
        {letterGlyphs.map(({ ch, x }) => (
          <text
            key={`g-${ch}`}
            x={x}
            y="129"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
            fontSize="118"
            fontWeight="700"
            fill={`url(#${glossId})`}
            opacity="0.45"
          >
            {ch}
          </text>
        ))}

        {/* Both "O" letters as shiny transparent soap bubbles */}
        {renderBubbleO(436, 91, 44, bubbleO1Id, -6)}
        {renderBubbleO(532, 91, 44, bubbleO2Id, 7)}
      </g>

      {/* Tiny golden crown tilted above the letter G */}
      <g transform="translate(104 30) rotate(-14)">
        <path
          d="M -22 14 L -26 -8 L -9 2 L 0 -17 L 9 2 L 26 -8 L 22 14 Z"
          fill="#FFD45A"
          stroke="#17152D"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <rect x="-22" y="10" width="44" height="8" rx="3" fill="#EFA815" stroke="#17152D" strokeWidth="3.5" />
        <circle cx="-11" cy="3" r="3" fill="#28D9D0" />
        <circle cx="0" cy="-1" r="3.6" fill="#7654E8" />
        <circle cx="11" cy="3" r="3" fill="#28D9D0" />
      </g>

      {/* Subtitle: GAMES or Bubble Rescue Adventure ribbon */}
      {isGame ? (
        <g transform="translate(320 184)">
          <rect
            x="-236"
            y="-22"
            width="472"
            height="44"
            rx="22"
            fill={`url(#${ribbonId})`}
            stroke="#FFD45A"
            strokeWidth="3.5"
          />
          <text
            x="0"
            y="8"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
            fontSize="24"
            fontWeight="700"
            letterSpacing="2.4"
            fill="#FFFFFF"
            stroke="#17152D"
            strokeWidth="5"
            strokeLinejoin="round"
            style={{ paintOrder: 'stroke fill' }}
          >
            BUBBLE RESCUE ADVENTURE
          </text>
        </g>
      ) : (
        <g transform="translate(320 184)">
          <text
            x="0"
            y="7"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
            fontSize="40"
            fontWeight="700"
            letterSpacing="12"
            fill={subColor}
            stroke={isLight ? 'none' : '#17152D'}
            strokeWidth={isLight ? 0 : 10}
            strokeLinejoin="round"
            style={{ paintOrder: 'stroke fill' }}
          >
            GAMES
          </text>
        </g>
      )}

      {/* Tagline: POP. PLAY. RESCUE! */}
      {showTagline && (
        <text
          x="320"
          y="228"
          textAnchor="middle"
          fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
          fontSize="22"
          fontWeight="700"
          letterSpacing="5.5"
          fill={taglineColor}
          stroke={isLight ? 'none' : '#17152D'}
          strokeWidth={isLight ? 0 : 7}
          strokeLinejoin="round"
          style={{ paintOrder: 'stroke fill' }}
        >
          POP. PLAY. RESCUE!
        </text>
      )}

      {/* Optional Hindi Studio Identity */}
      {showHindi && (
        <text
          x="320"
          y="264"
          textAnchor="middle"
          fontFamily="'Noto Sans Devanagari', 'Fredoka', system-ui, sans-serif"
          fontSize="20"
          fontWeight="700"
          fill={hindiColor}
        >
          गुब्लू गेम्स
        </text>
      )}
    </svg>
  );
}

/**
 * Triggers a clean browser file download for an SVG element on the page.
 */
export function downloadSvgElement(elementId: string, filename: string): boolean {
  const el = document.getElementById(elementId);
  if (!el) return false;
  const clone = el.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute('class');
  const vb = clone.getAttribute('viewBox')?.split(' ').map(Number);
  if (vb && vb.length === 4) {
    clone.setAttribute('width', String(vb[2] * 2));
    clone.setAttribute('height', String(vb[3] * 2));
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/**
 * Composites a clean 1280x720 Play Store feature graphic PNG by drawing the
 * generated 3D feature banner artwork + crisp exact-spelling GUBLOO logo on top.
 */
export async function downloadCompositeFeatureGraphic(
  svgElementId: string,
  bannerUrl: string,
  filename: string
): Promise<boolean> {
  const svgEl = document.getElementById(svgElementId);
  if (!svgEl) return false;

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Draw background artwork
  await new Promise<void>((resolve, reject) => {
    const bg = new Image();
    bg.crossOrigin = 'anonymous';
    bg.onload = () => {
      ctx.drawImage(bg, 0, 0, 1280, 720);
      resolve();
    };
    bg.onerror = reject;
    bg.src = bannerUrl;
  });

  // Soft left scrim so wordmark pops brightly
  const scrim = ctx.createLinearGradient(0, 0, 780, 0);
  scrim.addColorStop(0, 'rgba(23, 21, 45, 0.55)');
  scrim.addColorStop(1, 'rgba(23, 21, 45, 0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 780, 720);

  // Serialize SVG wordmark and draw on the left two-thirds
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', '660');
  clone.setAttribute('height', '256');
  const svgStr = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    await new Promise<void>((resolve, reject) => {
      const logoImg = new Image();
      logoImg.onload = () => {
        ctx.drawImage(logoImg, 54, 198, 660, 256);
        resolve();
      };
      logoImg.onerror = reject;
      logoImg.src = svgUrl;
    });

    // Subtle studio tag above logo
    ctx.font = '700 22px Fredoka, system-ui, sans-serif';
    ctx.fillStyle = '#FFD45A';
    ctx.textAlign = 'left';
    ctx.fillText('GUBLOO GAMES  •  गुब्लू गेम्स', 92, 182);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

/**
 * Triggers a clean download for any static image asset URL.
 */
export function downloadImageUrl(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Converts an SVG wordmark into a crisp high-res PNG (optional solid background).
 */
export async function downloadSvgAsPng(
  elementId: string,
  filename: string,
  bgColor: string | null = null,
  scale = 2
): Promise<boolean> {
  const el = document.getElementById(elementId);
  if (!el) return false;
  const vb = el.getAttribute('viewBox')?.split(' ').map(Number);
  if (!vb || vb.length !== 4) return false;
  const w = vb[2] * scale;
  const h = vb[3] * scale;

  const clone = el.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute('class');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  const svgStr = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    if (bgColor) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
    }
    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, w, h);
        resolve();
      };
      img.onerror = reject;
      img.src = url;
    });
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } finally {
    URL.revokeObjectURL(url);
  }
}
