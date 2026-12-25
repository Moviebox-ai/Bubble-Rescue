import { useState } from 'react';
import { ArrowLeft, Check, Copy, Download, Sparkles } from 'lucide-react';
import {
  downloadCompositeFeatureGraphic,
  downloadImageUrl,
  downloadSvgAsPng,
  downloadSvgElement,
  GUBLOO_ASSETS,
  GUBLOO_PALETTE,
  GublooLogo,
} from './GublooBrand';

interface BrandKitScreenProps {
  onBack: () => void;
}

export function BrandKitScreen({ onBack }: BrandKitScreenProps) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const flashStatus = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 2200);
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      flashStatus(`Copied ${hex}`);
      window.setTimeout(() => setCopiedHex(null), 1600);
    } catch {
      flashStatus(hex);
    }
  };

  const checkerboardBg = {
    backgroundImage:
      'linear-gradient(45deg, #d7d7e8 25%, transparent 25%), linear-gradient(-45deg, #d7d7e8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d7d7e8 75%), linear-gradient(-45deg, transparent 75%, #d7d7e8 75%)',
    backgroundSize: '20px 20px',
    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
    backgroundColor: '#f3f3fb',
  };

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 20% 10%, #432b9c 0%, #17152D 55%, #112438 100%)',
      }}
    >
      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#17152D]/90">
        <button
          type="button"
          onClick={onBack}
          className="btn-toy btn-cream px-3.5 py-2 text-sm rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#FFD45A]" />
            <h1 className="font-display font-bold text-lg sm:text-xl text-white tracking-wide">
              GUBLOO GAMES Brand Kit
            </h1>
          </div>
          <span className="text-[11px] font-bold text-[#28D9D0]">
            गुब्लू गेम्स · POP. PLAY. RESCUE!
          </span>
        </div>

        <div className="w-[74px] flex justify-end">
          {statusMsg && (
            <span className="hidden sm:inline text-xs font-bold text-[#FFD45A] whitespace-nowrap">
              {statusMsg}
            </span>
          )}
        </div>
      </header>

      {/* Scrollable showcase */}
      <main className="flex-1 overflow-y-auto scroll-clean px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-col gap-8 pb-10">
          {/* 1. Official Hero Logos */}
          <section className="flex flex-col gap-4">
            <h2 className="font-display font-bold text-xl text-white">
              1. Official Logos &amp; Wordmarks
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Dark background main studio logo */}
              <div className="rounded-3xl border-2 border-white/15 overflow-hidden bg-[#17152D] flex flex-col">
                <div className="p-6 flex items-center justify-center min-h-[220px] bg-gradient-to-br from-[#17152D] via-[#271C59] to-[#123142]">
                  <GublooLogo
                    id="bk-logo-dark"
                    variant="dark"
                    showHindi
                    className="w-full max-w-[380px]"
                  />
                </div>
                <div className="px-4 py-3 bg-[#100E22] flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="font-display font-bold text-sm text-white">
                      Main Studio Logo (Dark)
                    </div>
                    <div className="text-xs text-[#28D9D0]">GUBLOO GAMES · गुब्लू गेम्स</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        downloadSvgElement('bk-logo-dark', 'gubloo-games-logo-dark.svg');
                        flashStatus('SVG downloaded');
                      }}
                      className="btn-toy btn-primary-sky px-2.5 py-1.5 text-xs rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" /> SVG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void downloadSvgAsPng('bk-logo-dark', 'gubloo-games-logo-dark.png', '#17152D');
                        flashStatus('PNG downloaded');
                      }}
                      className="btn-toy btn-primary-gold px-2.5 py-1.5 text-xs rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" /> PNG
                    </button>
                  </div>
                </div>
              </div>

              {/* Game title logo */}
              <div className="rounded-3xl border-2 border-white/15 overflow-hidden bg-[#17152D] flex flex-col">
                <div
                  className="p-6 flex items-center justify-center min-h-[220px] bg-cover bg-center"
                  style={{ backgroundImage: `url(${GUBLOO_ASSETS.heroSplash})` }}
                >
                  <GublooLogo
                    id="bk-logo-game"
                    variant="game"
                    className="w-full max-w-[390px]"
                  />
                </div>
                <div className="px-4 py-3 bg-[#100E22] flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="font-display font-bold text-sm text-white">
                      Game Title Logo
                    </div>
                    <div className="text-xs text-[#FFD45A]">GUBLOO – Bubble Rescue Adventure</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        downloadSvgElement('bk-logo-game', 'gubloo-bubble-rescue-logo.svg');
                        flashStatus('SVG downloaded');
                      }}
                      className="btn-toy btn-primary-sky px-2.5 py-1.5 text-xs rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" /> SVG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void downloadSvgAsPng('bk-logo-game', 'gubloo-bubble-rescue-logo.png', null);
                        flashStatus('Transparent PNG saved');
                      }}
                      className="btn-toy btn-primary-gold px-2.5 py-1.5 text-xs rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" /> PNG
                    </button>
                  </div>
                </div>
              </div>

              {/* Light background logo */}
              <div className="rounded-3xl border-2 border-white/15 overflow-hidden bg-white flex flex-col">
                <div className="p-6 flex items-center justify-center min-h-[210px] bg-gradient-to-br from-white via-[#F6F3FF] to-[#EAFCFA]">
                  <GublooLogo
                    id="bk-logo-light"
                    variant="light"
                    showHindi
                    className="w-full max-w-[370px]"
                  />
                </div>
                <div className="px-4 py-3 bg-[#100E22] flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="font-display font-bold text-sm text-white">
                      Light Background Logo
                    </div>
                    <div className="text-xs text-white/70">Press kits, docs &amp; merchandise</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        downloadSvgElement('bk-logo-light', 'gubloo-games-logo-light.svg');
                        flashStatus('SVG downloaded');
                      }}
                      className="btn-toy btn-primary-sky px-2.5 py-1.5 text-xs rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" /> SVG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void downloadSvgAsPng('bk-logo-light', 'gubloo-games-logo-light.png', '#FFFFFF');
                        flashStatus('PNG downloaded');
                      }}
                      className="btn-toy btn-primary-gold px-2.5 py-1.5 text-xs rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" /> PNG
                    </button>
                  </div>
                </div>
              </div>

              {/* Transparent background logo */}
              <div className="rounded-3xl border-2 border-white/15 overflow-hidden flex flex-col">
                <div
                  className="p-6 flex items-center justify-center min-h-[210px]"
                  style={checkerboardBg}
                >
                  <GublooLogo
                    id="bk-logo-transparent"
                    variant="transparent"
                    className="w-full max-w-[370px]"
                  />
                </div>
                <div className="px-4 py-3 bg-[#100E22] flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="font-display font-bold text-sm text-white">
                      Transparent Background Logo
                    </div>
                    <div className="text-xs text-white/70">Overlay-ready SVG &amp; PNG</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        downloadSvgElement('bk-logo-transparent', 'gubloo-games-transparent.svg');
                        flashStatus('SVG downloaded');
                      }}
                      className="btn-toy btn-primary-sky px-2.5 py-1.5 text-xs rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" /> SVG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void downloadSvgAsPng('bk-logo-transparent', 'gubloo-games-transparent.png', null);
                        flashStatus('Transparent PNG saved');
                      }}
                      className="btn-toy btn-primary-gold px-2.5 py-1.5 text-xs rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" /> PNG
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Wide Horizontal Header Banner */}
            <div className="rounded-3xl border-2 border-white/15 overflow-hidden flex flex-col">
              <div className="p-5 sm:p-7 flex items-center justify-center bg-gradient-to-r from-[#17152D] via-[#2C1F68] to-[#114252]">
                <GublooLogo
                  id="bk-logo-horizontal"
                  variant="dark"
                  layout="horizontal"
                  className="w-full max-w-[740px]"
                />
              </div>
              <div className="px-4 py-3 bg-[#100E22] flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <div className="font-display font-bold text-sm text-white">
                    Wide Horizontal Wordmark
                  </div>
                  <div className="text-xs text-[#28D9D0]">Website headers, trailers &amp; YouTube banners</div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      downloadSvgElement('bk-logo-horizontal', 'gubloo-games-horizontal.svg');
                      flashStatus('SVG downloaded');
                    }}
                    className="btn-toy btn-primary-sky px-2.5 py-1.5 text-xs rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" /> SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void downloadSvgAsPng('bk-logo-horizontal', 'gubloo-games-horizontal.png', '#17152D');
                      flashStatus('PNG downloaded');
                    }}
                    className="btn-toy btn-primary-gold px-2.5 py-1.5 text-xs rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" /> PNG
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Mascot, App Icon & Social Profile */}
          <section className="flex flex-col gap-4">
            <h2 className="font-display font-bold text-xl text-white">
              2. Signature 3D Mascot, App Icon &amp; Social Profile
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {/* Mascot */}
              <div className="rounded-3xl border-2 border-white/15 overflow-hidden bg-[#100E22] flex flex-col">
                <div className="aspect-square bg-[#17152D] overflow-hidden">
                  <img
                    src={GUBLOO_ASSETS.mascot}
                    alt="GUBLOO original 3D glossy bubble mascot wearing golden crown"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-sm text-white">3D Bubble Mascot</div>
                    <div className="text-[11px] text-white/65">Original studio character</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadImageUrl(GUBLOO_ASSETS.mascot, 'gubloo-mascot-3d.jpg');
                      flashStatus('Mascot downloaded');
                    }}
                    className="btn-toy btn-primary-gold px-2.5 py-1.5 text-xs rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Android App Icon */}
              <div className="rounded-3xl border-2 border-white/15 overflow-hidden bg-[#100E22] flex flex-col">
                <div className="aspect-square p-6 flex items-center justify-center bg-gradient-to-br from-[#23194F] to-[#112A3E]">
                  <div className="w-full h-full rounded-[22%] overflow-hidden shadow-2xl ring-2 ring-white/25">
                    <img
                      src={GUBLOO_ASSETS.appIcon}
                      alt="GUBLOO 512x512 rounded square mobile game app icon"
                      className="w-full h-full object-cover scale-[1.06]"
                    />
                  </div>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-sm text-white">Android App Icon</div>
                    <div className="text-[11px] text-white/65">512 × 512 mobile ready</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadImageUrl(GUBLOO_ASSETS.appIcon, 'gubloo-app-icon-512.jpg');
                      flashStatus('App icon downloaded');
                    }}
                    className="btn-toy btn-primary-gold px-2.5 py-1.5 text-xs rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Social Profile Avatar */}
              <div className="rounded-3xl border-2 border-white/15 overflow-hidden bg-[#100E22] flex flex-col">
                <div className="aspect-square p-6 flex items-center justify-center bg-gradient-to-br from-[#17152D] to-[#3A2287]">
                  <div className="w-full h-full rounded-full overflow-hidden shadow-2xl ring-4 ring-[#FFD45A]/70">
                    <img
                      src={GUBLOO_ASSETS.socialAvatar}
                      alt="GUBLOO social media circular profile avatar"
                      className="w-full h-full object-cover scale-[1.04]"
                    />
                  </div>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-sm text-white">Social Avatar</div>
                    <div className="text-[11px] text-white/65">YouTube, Instagram, X</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      downloadImageUrl(GUBLOO_ASSETS.socialAvatar, 'gubloo-social-avatar.jpg');
                      flashStatus('Avatar downloaded');
                    }}
                    className="btn-toy btn-primary-gold px-2.5 py-1.5 text-xs rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Play Store Feature Graphic & Splash Backdrop */}
          <section className="flex flex-col gap-4">
            <h2 className="font-display font-bold text-xl text-white">
              3. Play Store Feature Graphic &amp; Promo Banner
            </h2>
            <div className="rounded-3xl border-2 border-white/15 overflow-hidden bg-[#100E22]">
              <div className="relative aspect-[16/9] w-full overflow-hidden">
                <img
                  src={GUBLOO_ASSETS.featureBanner}
                  alt="GUBLOO GAMES promotional banner featuring mascot and rainbow bubbles"
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(23,21,45,0.68) 0%, rgba(23,21,45,0.18) 55%, rgba(23,21,45,0) 100%)',
                  }}
                />
                <div className="absolute inset-y-0 left-0 w-[62%] flex flex-col justify-center pl-6 sm:pl-12">
                  <span className="font-display font-bold text-[10px] sm:text-sm tracking-[0.22em] text-[#FFD45A] mb-1">
                    GUBLOO GAMES · गुब्लू गेम्स
                  </span>
                  <GublooLogo
                    id="bk-banner-overlay"
                    variant="game"
                    className="w-full max-w-[460px]"
                  />
                </div>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <div className="font-display font-bold text-sm text-white">
                    Composite Feature Graphic (1280 × 720)
                  </div>
                  <div className="text-xs text-[#28D9D0]">
                    Ready for Google Play Store &amp; promotional campaigns
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      downloadImageUrl(GUBLOO_ASSETS.featureBanner, 'gubloo-banner-clean-art.jpg');
                      flashStatus('Clean art downloaded');
                    }}
                    className="btn-toy btn-primary-sky px-3 py-1.5 text-xs rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" /> Clean Art
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void downloadCompositeFeatureGraphic(
                        'bk-banner-overlay',
                        GUBLOO_ASSETS.featureBanner,
                        'gubloo-playstore-feature-1280x720.png'
                      );
                      flashStatus('Feature graphic exported');
                    }}
                    className="btn-toy btn-primary-gold px-3 py-1.5 text-xs rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" /> Export PNG
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 4. Official Color Palette */}
          <section className="flex flex-col gap-4">
            <h2 className="font-display font-bold text-xl text-white">
              4. Brand Color Palette
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
              {GUBLOO_PALETTE.map((swatch) => {
                const isLightSwatch = swatch.hex === '#FFFFFF' || swatch.hex === '#FFD45A';
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => void handleCopyHex(swatch.hex)}
                    className="rounded-2xl border-2 border-white/15 overflow-hidden bg-[#100E22] text-left cursor-pointer hover:border-[#28D9D0] transition-colors"
                  >
                    <div
                      className="h-20 w-full flex items-end justify-end p-2"
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {copiedHex === swatch.hex ? (
                        <Check
                          className={`w-4 h-4 ${isLightSwatch ? 'text-[#17152D]' : 'text-white'}`}
                        />
                      ) : (
                        <Copy
                          className={`w-3.5 h-3.5 opacity-70 ${
                            isLightSwatch ? 'text-[#17152D]' : 'text-white'
                          }`}
                        />
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="font-display font-bold text-xs text-white truncate">
                        {swatch.name}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-[#28D9D0]">
                        {swatch.hex}
                      </div>
                      <div className="text-[10px] text-white/60 leading-tight mt-0.5">
                        {swatch.role}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. Live Splash Backdrop Preview & Typography Guide */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-3xl border-2 border-white/15 overflow-hidden bg-[#100E22] flex flex-col">
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={GUBLOO_ASSETS.heroSplash}
                  alt="GUBLOO GAMES starry purple and aqua splash screen backdrop"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-[#FFD45A] shadow-xl mb-2">
                    <img
                      src={GUBLOO_ASSETS.socialAvatar}
                      alt="Splash mascot emblem"
                      className="w-full h-full object-cover scale-[1.04]"
                    />
                  </div>
                  <div className="w-40 h-2.5 rounded-full bg-[#17152D]/80 border border-white/40 overflow-hidden">
                    <div
                      className="h-full w-3/4 rounded-full"
                      style={{
                        background: 'linear-gradient(90deg, #7654E8, #28D9D0, #FFD45A)',
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="p-3.5 flex items-center justify-between">
                <div>
                  <div className="font-display font-bold text-sm text-white">
                    Splash &amp; Loading Backdrop
                  </div>
                  <div className="text-[11px] text-white/65">High-res 16:9 studio art</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    downloadImageUrl(GUBLOO_ASSETS.heroSplash, 'gubloo-splash-backdrop.jpg');
                    flashStatus('Backdrop downloaded');
                  }}
                  className="btn-toy btn-primary-gold px-2.5 py-1.5 text-xs rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="rounded-3xl border-2 border-white/15 bg-[#100E22] p-5 flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-lg text-white mb-2">
                  Identity &amp; Typography Standards
                </h3>
                <ul className="text-sm text-white/80 space-y-2">
                  <li>
                    <span className="font-bold text-[#FFD45A]">Brand Name:</span> GUBLOO GAMES
                  </li>
                  <li>
                    <span className="font-bold text-[#28D9D0]">Hindi Name:</span> गुब्लू गेम्स
                  </li>
                  <li>
                    <span className="font-bold text-[#FFD45A]">Main Game:</span> GUBLOO – Bubble
                    Rescue Adventure
                  </li>
                  <li>
                    <span className="font-bold text-[#28D9D0]">Tagline:</span> POP. PLAY. RESCUE!
                  </li>
                  <li>
                    <span className="font-bold text-[#FFD45A]">Display Font:</span> Fredoka Bold
                    (3D glossy rounded bubble type)
                  </li>
                  <li>
                    <span className="font-bold text-[#28D9D0]">Body Font:</span> Nunito SemiBold /
                    Bold
                  </li>
                </ul>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap pt-2 border-t border-white/10">
                <button type="button" className="btn-toy btn-primary-green px-4 py-2 text-xs rounded-xl">
                  Play CTA
                </button>
                <button type="button" className="btn-toy btn-primary-gold px-4 py-2 text-xs rounded-xl">
                  Reward CTA
                </button>
                <button type="button" className="btn-toy btn-primary-sky px-4 py-2 text-xs rounded-xl">
                  Worlds CTA
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
