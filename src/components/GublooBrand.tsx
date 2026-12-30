import { useId } from 'react';

const ASSET_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
const brandAsset = (file: string): string =>
  `${ASSET_BASE.endsWith('/') ? ASSET_BASE : `${ASSET_BASE}/`}src/assets/images/${file}`;

export const GUBLOO_PALETTE = [
  { name: 'Emerald Green', hex: '#26CE67', role: 'Forest & Play button' },
  { name: 'Sky Blue', hex: '#249EFF', role: 'Worlds & sky bubbles' },
  { name: 'Sunny Gold', hex: '#FFCA1A', role: 'Crown, stars & Rewards' },
  { name: 'Coral Red', hex: '#F44353', role: 'Hearts & hero bubbles' },
  { name: 'Storybook Wood', hex: '#3E2414', role: 'Warm frame & 3D depth' },
] as const;

export const GUBLOO_ASSETS = {
  mascot: brandAsset('gubloo_mascot_1798215678533.webp'),
  appIcon: brandAsset('gubloo_app_icon_1798215678327.webp'),
  featureBanner: brandAsset('gubloo_feature_banner_1798215680691.webp'),
  heroSplash: brandAsset('gubloo_hero_splash_1798215678458.webp'),
  socialAvatar: brandAsset('gubloo_social_avatar_1798215679111.webp'),
} as const;

export interface GublooWordmarkProps {
  variant?: 'dark' | 'light' | 'transparent' | 'game';
  layout?: 'stacked' | 'horizontal';
  showSubtitle?: boolean;
  showTagline?: boolean;
  showHindi?: boolean;
  className?: string;
  id?: string;
}

/**
 * Custom 3D glossy GUBLOO wordmark styled directly with the game's 6 vibrant
 * bubble colors (Coral, Sunny Gold, Emerald, Sky, Berry Purple, Peach Orange)
 * and warm storybook wood 3D depth. Both "O" letters are transparent bubbles.
 */
export function GublooLogo({
  variant = 'dark',
  layout = 'stacked',
  showSubtitle = true,
  showTagline = true,
  showHindi = false,
  className = '',
  id,
}: GublooWordmarkProps) {
  const uid = useId().replace(/:/g, '');
  const isLight = variant === 'light';
  const isGame = variant === 'game';

  // Warm storybook cocoa-wood depth matching game HUD plates & forest frame
  const letterDepth = isLight ? '#4A2B15' : '#3A2111';
  const strokeMain = isLight ? '#3B2110' : '#3A2111';

  const gradG = `gbl-g-${uid}`;
  const gradU = `gbl-u-${uid}`;
  const gradB = `gbl-b-${uid}`;
  const gradL = `gbl-l-${uid}`;
  const glossId = `gbl-gloss-${uid}`;
  const bubbleO1Id = `gbl-o1-${uid}`;
  const bubbleO2Id = `gbl-o2-${uid}`;
  const bubbleRimId = `gbl-rim-${uid}`;
  const ribbonId = `gbl-rib-${uid}`;
  const ribbonGoldId = `gbl-ribgold-${uid}`;
  const glowFilterId = `gbl-glow-${uid}`;

  const subColor = isLight ? '#187B3E' : '#FFE066';
  const taglineColor = isLight ? '#3B2110' : '#FFFDF5';
  const hindiColor = isLight ? '#187B3E' : '#FFE680';

  // Match all 4 primary game bubble colors across G-U-B-L
  const letterGlyphs = [
    { ch: 'G', x: 104, grad: gradG },
    { ch: 'U', x: 194, grad: gradU },
    { ch: 'B', x: 282, grad: gradB },
    { ch: 'L', x: 356, grad: gradL },
  ];

  // Stacked wordmark tight viewBox when rendered solo without subtitle/tagline
  const showAnyBottom = showSubtitle || showTagline || showHindi;
  const stackedViewBox = showHindi
    ? '0 0 640 278'
    : showAnyBottom
      ? '0 0 640 248'
      : '0 0 640 164';

  const renderBubbleO = (cx: number, cy: number, r: number, gradId: string, tilt: number) => (
    <g transform={`translate(${cx} ${cy}) rotate(${tilt})`}>
      {/* Warm wood 3D depth circle */}
      <circle cx="0" cy="8" r={r + 1.5} fill={letterDepth} opacity={isLight ? 0.92 : 0.95} />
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
        strokeWidth="4"
        opacity="0.88"
      />
      {/* Transparent center hole so both bubbles clearly read as "O" */}
      <circle
        cx="0"
        cy="1"
        r={r * 0.4}
        fill={isLight ? '#FFFFFF' : '#2C190E'}
        fillOpacity={variant === 'transparent' ? 0.14 : isLight ? 0.94 : 0.42}
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeOpacity="0.88"
      />
      {/* Top-left bright soap specular arc */}
      <path
        d={`M ${-r * 0.58} ${-r * 0.14} A ${r * 0.62} ${r * 0.62} 0 0 1 ${-r * 0.04} ${-r * 0.66}`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="7.5"
        strokeLinecap="round"
        opacity="0.95"
      />
      {/* Secondary highlight dot */}
      <ellipse
        cx={-r * 0.28}
        cy={-r * 0.52}
        rx={r * 0.16}
        ry={r * 0.09}
        transform={`rotate(-28 ${-r * 0.28} ${-r * 0.52})`}
        fill="#FFFFFF"
        opacity="0.96"
      />
      {/* Bottom-right warm caustic glow */}
      <path
        d={`M ${r * 0.18} ${r * 0.63} A ${r * 0.66} ${r * 0.66} 0 0 0 ${r * 0.62} ${r * 0.12}`}
        fill="none"
        stroke="#FFF6C4"
        strokeWidth="4.2"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Sparkle star */}
      <path
        d={`M ${r * 0.48} ${-r * 0.44} L ${r * 0.52} ${-r * 0.32} L ${r * 0.64} ${-r * 0.28} L ${r * 0.52} ${-r * 0.24} L ${r * 0.48} ${-r * 0.12} L ${r * 0.44} ${-r * 0.24} L ${r * 0.32} ${-r * 0.28} L ${r * 0.44} ${-r * 0.32} Z`}
        fill="#FFF7C2"
      />
    </g>
  );

  const renderSharedDefs = () => (
    <defs>
      {/* G — Game Coral Red bubble */}
      <linearGradient id={gradG} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFE1E4" />
        <stop offset="18%" stopColor="#FF8A95" />
        <stop offset="52%" stopColor="#F44353" />
        <stop offset="100%" stopColor="#B8162D" />
      </linearGradient>
      {/* U — Game Sunny Gold bubble */}
      <linearGradient id={gradU} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFDE0" />
        <stop offset="20%" stopColor="#FFEE7A" />
        <stop offset="55%" stopColor="#FFCA1A" />
        <stop offset="100%" stopColor="#D67B00" />
      </linearGradient>
      {/* B — Game Emerald Green bubble */}
      <linearGradient id={gradB} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#DCFFE7" />
        <stop offset="20%" stopColor="#75F0A2" />
        <stop offset="55%" stopColor="#26CE67" />
        <stop offset="100%" stopColor="#0E843B" />
      </linearGradient>
      {/* L — Game Sky Blue bubble */}
      <linearGradient id={gradL} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#E0F5FF" />
        <stop offset="20%" stopColor="#82CEFF" />
        <stop offset="55%" stopColor="#249EFF" />
        <stop offset="100%" stopColor="#0B5CAD" />
      </linearGradient>
      {/* Soft top gloss sheen */}
      <linearGradient id={glossId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
        <stop offset="44%" stopColor="#FFFFFF" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      {/* O1 — Game Berry Purple transparent bubble */}
      <radialGradient id={bubbleO1Id} cx="32%" cy="26%" r="74%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
        <stop offset="26%" stopColor="#DFC2FF" stopOpacity="0.95" />
        <stop offset="58%" stopColor="#9D5BFF" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#5720A8" stopOpacity="0.99" />
      </radialGradient>
      {/* O2 — Game Peach Orange transparent bubble */}
      <radialGradient id={bubbleO2Id} cx="30%" cy="26%" r="74%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
        <stop offset="26%" stopColor="#FFD8A8" stopOpacity="0.95" />
        <stop offset="58%" stopColor="#FF841F" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#B84400" stopOpacity="0.99" />
      </radialGradient>
      <linearGradient id={bubbleRimId} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="45%" stopColor="#FFE680" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.7" />
      </linearGradient>
      {/* Lush Forest Emerald ribbon matching Play Level 1 button */}
      <linearGradient id={ribbonId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#42DC7E" />
        <stop offset="50%" stopColor="#1DB55D" />
        <stop offset="100%" stopColor="#127A3E" />
      </linearGradient>
      <linearGradient id={ribbonGoldId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFF5B8" />
        <stop offset="50%" stopColor="#FFD44D" />
        <stop offset="100%" stopColor="#C97700" />
      </linearGradient>
      <filter id={glowFilterId} x="-15%" y="-25%" width="130%" height="160%">
        <feDropShadow dx="0" dy="6" stdDeviation="5.5" floodColor="#2B1A0D" floodOpacity="0.46" />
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
        aria-label="GUBLOO — POP. PLAY. RESCUE!"
        xmlns="http://www.w3.org/2000/svg"
      >
        {renderSharedDefs()}
        <g transform="translate(96 98)" filter={`url(#${glowFilterId})`}>
          <circle cx="0" cy="4" r="64" fill="#3A2111" opacity="0.55" />
          <circle cx="0" cy="0" r="60" fill={`url(#${bubbleO1Id})`} stroke="#FFFFFF" strokeWidth="5" />
          <path d="M -38 -8 A 40 40 0 0 1 -4 -42" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" opacity="0.9" />
          <circle cx="-18" cy="-8" r="9" fill="#2A160B" />
          <circle cx="-21" cy="-11" r="3.4" fill="#FFFFFF" />
          <circle cx="18" cy="-8" r="9" fill="#2A160B" />
          <circle cx="15" cy="-11" r="3.4" fill="#FFFFFF" />
          <path d="M -16 14 Q 0 32 16 14" fill="none" stroke="#2A160B" strokeWidth="5.5" strokeLinecap="round" />
          <ellipse cx="-29" cy="9" rx="7" ry="4.5" fill="#FF89B0" opacity="0.68" />
          <ellipse cx="29" cy="9" rx="7" ry="4.5" fill="#FF89B0" opacity="0.68" />
          <g transform="translate(18 -56) rotate(18)">
            <path
              d="M -22 14 L -26 -8 L -9 3 L 0 -18 L 9 3 L 26 -8 L 22 14 Z"
              fill="#FFCA1A"
              stroke="#3A2111"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <rect x="-22" y="10" width="44" height="8" rx="3" fill="#E69B00" stroke="#3A2111" strokeWidth="3.5" />
            <circle cx="0" cy="1" r="3.5" fill="#F44353" />
          </g>
        </g>

        <g transform="translate(188 -6) scale(0.96)">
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
          {letterGlyphs.map(({ ch, x, grad }) => (
            <text
              key={`hf-${ch}`}
              x={x}
              y="119"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
              fontSize="112"
              fontWeight="700"
              fill={`url(#${grad})`}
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
          {showTagline && (
            <text
              x="320"
              y="168"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
              fontSize="28"
              fontWeight="700"
              letterSpacing="7"
              fill={subColor}
              stroke={isLight ? 'none' : '#3A2111'}
              strokeWidth={isLight ? 0 : 7}
              strokeLinejoin="round"
              style={{ paintOrder: 'stroke fill' }}
            >
              GAMES  •  POP. PLAY. RESCUE!
            </text>
          )}
        </g>
      </svg>
    );
  }

  return (
    <svg
      id={id}
      viewBox={stackedViewBox}
      className={className}
      role="img"
      aria-label={isGame ? 'GUBLOO' : 'GUBLOO GAMES'}
      xmlns="http://www.w3.org/2000/svg"
    >
      {renderSharedDefs()}

      {/* Decorative mini bubbles matching game colors */}
      <g opacity="0.92">
        <circle cx="34" cy="48" r="13" fill={`url(#${gradL})`} stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx="29" cy="43" r="3.8" fill="#FFFFFF" opacity="0.9" />
        <circle cx="606" cy="46" r="15" fill={`url(#${gradB})`} stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx="600" cy="40" r="4.2" fill="#FFFFFF" opacity="0.9" />
        <circle cx="598" cy="136" r="9" fill={`url(#${gradU})`} stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="48" cy="134" r="8" fill={`url(#${gradG})`} stroke="#FFFFFF" strokeWidth="2" />
        <path d="M 152 20 L 155 29 L 164 32 L 155 35 L 152 44 L 149 35 L 140 32 L 149 29 Z" fill="#FFE66D" />
        <path d="M 498 18 L 500 26 L 508 28 L 500 30 L 498 38 L 496 30 L 488 28 L 496 26 Z" fill="#FFFFFF" />
      </g>

      {/* Main 3D glossy bubble-colored wordmark "GUBLOO" */}
      <g filter={variant === 'transparent' ? undefined : `url(#${glowFilterId})`}>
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

        {letterGlyphs.map(({ ch, x, grad }) => (
          <text
            key={`f-${ch}`}
            x={x}
            y="131"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
            fontSize="118"
            fontWeight="700"
            fill={`url(#${grad})`}
            stroke={strokeMain}
            strokeWidth="13"
            strokeLinejoin="round"
            style={{ paintOrder: 'stroke fill' }}
          >
            {ch}
          </text>
        ))}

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
            opacity="0.28"
          >
            {ch}
          </text>
        ))}

        {/* Both "O" letters as shiny transparent Berry & Peach game bubbles */}
        {renderBubbleO(436, 91, 44, bubbleO1Id, -6)}
        {renderBubbleO(532, 91, 44, bubbleO2Id, 7)}
      </g>

      {/* Cute tilted golden crown perched on G */}
      <g transform="translate(104 30) rotate(-14)">
        <path
          d="M -22 14 L -26 -8 L -9 2 L 0 -17 L 9 2 L 26 -8 L 22 14 Z"
          fill="#FFCA1A"
          stroke="#3A2111"
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
        <rect x="-22" y="10" width="44" height="8" rx="3" fill="#E69500" stroke="#3A2111" strokeWidth="3.5" />
        <circle cx="-11" cy="3" r="3" fill="#249EFF" />
        <circle cx="0" cy="-1" r="3.6" fill="#F44353" />
        <circle cx="11" cy="3" r="3" fill="#26CE67" />
      </g>

      {/* Optional attached subtitle (used inside Brand Kit cards, hidden on Home/Splash) */}
      {showSubtitle && (
        isGame ? (
          <g transform="translate(320 184)">
            <rect
              x="-240"
              y="-18"
              width="480"
              height="46"
              rx="23"
              fill="#2B1A0D"
              opacity="0.5"
            />
            <rect
              x="-238"
              y="-23"
              width="476"
              height="46"
              rx="23"
              fill={`url(#${ribbonId})`}
              stroke={`url(#${ribbonGoldId})`}
              strokeWidth="4"
            />
            <rect
              x="-220"
              y="-19"
              width="440"
              height="14"
              rx="7"
              fill="#FFFFFF"
              opacity="0.22"
            />
            <text
              x="0"
              y="8"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, system-ui, sans-serif"
              fontSize="24"
              fontWeight="700"
              letterSpacing="2.4"
              fill="#FFFDF5"
              stroke="#10592B"
              strokeWidth="5.5"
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
              stroke={isLight ? 'none' : '#3A2111'}
              strokeWidth={isLight ? 0 : 10}
              strokeLinejoin="round"
              style={{ paintOrder: 'stroke fill' }}
            >
              GAMES
            </text>
          </g>
        )
      )}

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
          stroke={isLight ? 'none' : '#3A2111'}
          strokeWidth={isLight ? 0 : 7}
          strokeLinejoin="round"
          style={{ paintOrder: 'stroke fill' }}
        >
          POP. PLAY. RESCUE!
        </text>
      )}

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
 * Independent animated "Bubble Rescue Adventure" ribbon that floats and shimmers
 * separately from the main GUBLOO logo, matching the game's emerald & gold UI.
 */
export function BubbleRescueAdventureBanner({ className = '' }: { className?: string }) {
  const words = [
    { text: 'Bubble', delay: '0s', color: '#FFFDF2' },
    { text: 'Rescue', delay: '0.22s', color: '#FFE97D' },
    { text: 'Adventure', delay: '0.44s', color: '#FFFDF2' },
  ];

  return (
    <div
      className={`animate-subtitle-float inline-flex items-center justify-center ${className}`}
      aria-label="Bubble Rescue Adventure"
    >
      <div
        className="relative overflow-hidden rounded-full px-5 sm:px-7 py-1.5 sm:py-2 flex items-center gap-1.5 sm:gap-2"
        style={{
          background: 'linear-gradient(180deg, #42DC7E 0%, #1DB55D 55%, #127E40 100%)',
          border: '3px solid #FFD44D',
          boxShadow:
            '0 4px 0 #0E5E30, 0 8px 18px rgba(24, 38, 22, 0.36), inset 0 2px 0 rgba(255, 255, 255, 0.5)',
        }}
      >
        {/* Subtle sweeping gloss sheen */}
        <span
          aria-hidden="true"
          className="animate-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-16"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0) 100%)',
          }}
        />
        {words.map((word) => (
          <span
            key={word.text}
            className="animate-word-bob relative z-10 font-display font-bold text-sm sm:text-lg tracking-wider uppercase"
            style={{
              color: word.color,
              animationDelay: word.delay,
              textShadow: '0 2px 0 #0E5A2C, 1px 0 0 #0E5A2C, -1px 0 0 #0E5A2C',
            }}
          >
            {word.text}
          </span>
        ))}
      </div>
    </div>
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

  const scrim = ctx.createLinearGradient(0, 0, 780, 0);
  scrim.addColorStop(0, 'rgba(23, 21, 45, 0.55)');
  scrim.addColorStop(1, 'rgba(23, 21, 45, 0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 780, 720);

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
        ctx.drawImage(logoImg, 54, 198, 660, 170);
        resolve();
      };
      logoImg.onerror = reject;
      logoImg.src = svgUrl;
    });

    // Matching emerald-and-gold Bubble Rescue Adventure ribbon on export
    const rx = 148;
    const ry = 382;
    const rw = 472;
    const rh = 58;
    const ribGrad = ctx.createLinearGradient(rx, ry, rx, ry + rh);
    ribGrad.addColorStop(0, '#42DC7E');
    ribGrad.addColorStop(0.55, '#1DB55D');
    ribGrad.addColorStop(1, '#127E40');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 29);
    ctx.fillStyle = ribGrad;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFD44D';
    ctx.stroke();
    ctx.font = '700 26px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#0E5A2C';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeText('BUBBLE RESCUE ADVENTURE', rx + rw / 2, ry + rh / 2 + 1);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillText('BUBBLE RESCUE ADVENTURE', rx + rw / 2, ry + rh / 2 + 1);
    ctx.font = '700 22px Fredoka, system-ui, sans-serif';
    ctx.strokeStyle = '#3A2111';
    ctx.lineWidth = 5;
    ctx.strokeText('POP. PLAY. RESCUE!', rx + rw / 2, ry + rh + 34);
    ctx.fillStyle = '#FFFDF5';
    ctx.fillText('POP. PLAY. RESCUE!', rx + rw / 2, ry + rh + 34);
    ctx.restore();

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

export function downloadImageUrl(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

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
