import React, { useState } from 'react';
import { ChromaticaLogo } from '../components/ChromaticaLogo';
import { SafeImage } from '../components/SafeImage';
import { StudioRoute, useChromatica } from '../context/ChromaticaContext';
import { STITCH_IMAGES } from '../data/chromaticaData';

interface SwatchPreset {
  hex: string;
  name: string;
  label: string;
  oklch: string;
  nm: string;
}

const SWATCHES: SwatchPreset[] = [
  { hex: '#22D3EE', name: 'Abyssal Cyan', label: 'Cyan', oklch: 'OKLCH(0.80 0.14 206°)', nm: '490 nm' },
  { hex: '#8B5CF6', name: 'Electric Violet', label: 'Violet', oklch: 'OKLCH(0.62 0.24 293°)', nm: '415 nm' },
  { hex: '#EC4899', name: 'Radiant Magenta', label: 'Magenta', oklch: 'OKLCH(0.65 0.23 354°)', nm: '618 nm' },
  { hex: '#3B82F6', name: 'Cobalt Horizon', label: 'Cobalt', oklch: 'OKLCH(0.60 0.20 258°)', nm: '458 nm' },
  { hex: '#F97316', name: 'Solaris Amber', label: 'Solaris', oklch: 'OKLCH(0.70 0.19 47°)', nm: '604 nm' },
];

const FEATURE_CARDS: {
  title: string;
  desc: string;
  cta: string;
  image: string;
  alt: string;
  route: StudioRoute;
  accentClass: string;
  borderHover: string;
}[] = [
  {
    title: 'Digital Color Mixing Studio',
    desc: 'Blend additive light and perceptual OKLCH gradients with zero muddy midtones.',
    cta: 'Launch Digital Mixer',
    image: STITCH_IMAGES.featDigitalMixing,
    alt: '3D translucent liquid color droplets merging in cyan and electric violet',
    route: 'digital-mixing',
    accentClass: 'text-cyan',
    borderHover: 'hover:border-cyan/45',
  },
  {
    title: 'Pigment Mixing Studio',
    desc: 'Simulate subtractive Kubelka-Munk paint physics, opacity, and CMYK ink separations.',
    cta: 'Formulate Pigments',
    image: STITCH_IMAGES.featPigmentMixing,
    alt: '3D macro physical pigment swirls in deep navy, violet, and magenta',
    route: 'pigment-mixing',
    accentClass: 'text-violet-80',
    borderHover: 'hover:border-electric-violet/50',
  },
  {
    title: 'AI Color Generator',
    desc: 'Synthesize contrast-verified palettes from natural language, mood, or illuminant prompts.',
    cta: 'Generate Palettes',
    image: STITCH_IMAGES.featAiGenerator,
    alt: '3D crystalline neural prism radiating cyan, violet, and magenta light rays',
    route: 'ai-generator',
    accentClass: 'text-magenta-80',
    borderHover: 'hover:border-magenta/45',
  },
  {
    title: 'AI Color Application Studio',
    desc: 'Recolor photography, 3D renders, and UI mockups while preserving natural luminance.',
    cta: 'Open Recolor Studio',
    image: STITCH_IMAGES.featAiRecolor,
    alt: '3D architectural glass sculpture split between monochrome and cyan-violet projection',
    route: 'ai-application',
    accentClass: 'text-cyan',
    borderHover: 'hover:border-cyan/45',
  },
  {
    title: 'Color Harmony & Explorer',
    desc: 'Map triadic, tetradic, and split-complementary relationships across 3D gamut space.',
    cta: 'Explore Harmonies',
    image: STITCH_IMAGES.featColorHarmony,
    alt: '3D iridescent glass color rings and spheres orbiting in balanced harmony',
    route: 'color-harmony',
    accentClass: 'text-violet-80',
    borderHover: 'hover:border-electric-violet/50',
  },
  {
    title: 'Color Library & Gallery',
    desc: 'Browse curated chromatic collections, ICC profiles, and community pigment recipes.',
    cta: 'Browse Collections',
    image: STITCH_IMAGES.featColorLibrary,
    alt: '3D translucent frosted glass color specimen tiles in a dark obsidian tray',
    route: 'color-library',
    accentClass: 'text-magenta-80',
    borderHover: 'hover:border-magenta/45',
  },
];

export const Homepage: React.FC = () => {
  const { navigate } = useChromatica();
  const [selectedSwatch, setSelectedSwatch] = useState<SwatchPreset>(SWATCHES[0]);

  return (
    <>
      <main className="flex-1">
        {/* 2. CINEMATIC HERO SECTION */}
        <section className="relative overflow-hidden max-w-7xl mx-auto px-gutter-lg md:px-section pt-stage-gap pb-stage-gap lg:py-stage-gap">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-stage-gap items-center">
            <div className="lg:col-span-7 flex flex-col gap-gutter-xl">
              <div className="inline-flex items-center gap-gutter-sm w-fit px-gutter-md py-gutter-xs rounded-full bg-surface-glass/70 backdrop-blur-xl border border-pure-white/12">
                <span className="w-2 h-2 rounded-full bg-cyan shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
                <span className="font-label text-label-sm uppercase text-cyan">
                  THE COLOR INTELLIGENCE STUDIO
                </span>
              </div>

              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-pure-white text-balance">
                Color Beyond <span className="font-editorial italic font-normal text-cyan">Imagination.</span>
              </h1>

              <p className="font-body text-body-lg text-text-secondary max-w-xl text-pretty">
                Explore, create, mix, and transform colors with intelligent creative technology. Precision optical
                science meets luminous digital artistry.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigate('digital-mixing')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-primary text-on-primary border border-electric-violet/50 shadow-[0_0_32px_rgba(139,92,246,0.42),inset_0_1px_0_rgba(255,255,255,0.25)] hover:bg-electric-violet hover:shadow-[0_0_40px_rgba(139,92,246,0.6)] transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-label text-label-lg">Explore Color Studio</span>
                </button>

                <a
                  href="#introduction"
                  className="inline-flex items-center justify-center px-gutter-xl py-gutter-md rounded bg-surface-glass/65 backdrop-blur-xl text-on-surface border border-pure-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] hover:border-cyan/55 hover:bg-surface-glass/90 transition-all"
                >
                  <span className="font-label text-label-lg">Discover Chromatica</span>
                </a>
              </div>

              {/* Studio Telemetry Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg pt-gutter-xl border-t border-outline-subtle max-w-lg">
                <div>
                  <span className="font-mono text-mono-md text-pure-white block tabular-nums">
                    OKLCH · CIE Lab
                  </span>
                  <span className="font-label text-label-sm uppercase text-text-muted">Perceptual Engine</span>
                </div>
                <div>
                  <span className="font-mono text-mono-md text-cyan block tabular-nums">ΔE &lt; 0.35</span>
                  <span className="font-label text-label-sm uppercase text-text-muted">Spectral Precision</span>
                </div>
                <div>
                  <span className="font-mono text-mono-md text-violet-80 block tabular-nums">16-Bit P3</span>
                  <span className="font-label text-label-sm uppercase text-text-muted">Wide Gamut</span>
                </div>
              </div>
            </div>

            {/* 3D Liquid Color Sphere Sculpture */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              <div
                className="pointer-events-none absolute inset-4 rounded-full blur-3xl opacity-50"
                style={{
                  background:
                    'radial-gradient(circle, rgba(139,92,246,0.45) 0%, rgba(34,211,238,0.28) 50%, rgba(236,72,153,0.18) 80%, transparent 100%)',
                }}
              />
              <div className="relative w-full max-w-md rounded-xl overflow-hidden bg-surface-elevated/55 backdrop-blur-2xl border border-pure-white/15 p-gutter-md shadow-[0_32px_80px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] animate-float-slow">
                <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan/60 to-transparent" />
                <SafeImage
                  src={STITCH_IMAGES.heroSphere}
                  alt="Floating 3D liquid-color sphere with iridescent electric violet, cyan, and magenta reflections"
                  className="w-full aspect-square object-cover rounded-lg"
                />
                <div className="mt-gutter-md flex items-center justify-between px-gutter-sm py-gutter-xs rounded-md bg-deep-black/75 border border-pure-white/10">
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ background: 'linear-gradient(135deg, #22D3EE, #8B5CF6, #EC4899)' }}
                    />
                    <span className="font-mono text-mono-sm text-on-surface-elevated tabular-nums">
                      SPECIMEN · #8B5CF6
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm text-cyan tabular-nums">415 nm · D65</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. COLOR INTELLIGENCE INTRODUCTION */}
        <section id="introduction" className="max-w-7xl mx-auto px-gutter-lg md:px-section py-stage-gap">
          <div className="relative overflow-hidden rounded-xl bg-surface-elevated/60 backdrop-blur-2xl border border-pure-white/12 p-gutter-xl md:p-stage-gap shadow-[0_24px_64px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.12)]">
            <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-electric-violet/55 to-transparent" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
                <span className="font-label text-label-sm uppercase text-cyan">INTEGRATED COLOR PLATFORM</span>
                <h2 className="font-headline text-headline-lg text-pure-white text-balance">
                  Where Optical Science Meets{' '}
                  <span className="font-editorial italic font-normal text-violet-80">Creative Intuition</span>
                </h2>
                <p className="font-body text-body-md text-text-secondary text-pretty">
                  Chromatica unifies digital spectral mixing, physical Kubelka-Munk pigment formulation, neural palette
                  synthesis, and wide-gamut image recoloring inside a single calibrated laboratory.
                </p>
                <div className="flex flex-wrap gap-gutter-md pt-gutter-xs">
                  <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/80 border border-pure-white/10 font-mono text-mono-sm text-cyan">
                    CIE Lab · OKLCH
                  </span>
                  <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/80 border border-pure-white/10 font-mono text-mono-sm text-violet-80">
                    Kubelka-Munk Physics
                  </span>
                  <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/80 border border-pure-white/10 font-mono text-mono-sm text-magenta-80">
                    AI LUT Transfer
                  </span>
                </div>
              </div>
              <div className="lg:col-span-7">
                <div className="rounded-lg overflow-hidden border border-pure-white/10 bg-deep-black/80 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
                  <SafeImage
                    src={STITCH_IMAGES.introSpectrum}
                    alt="3D optical glass prism refracting cyan, electric violet, and magenta spectral light waves"
                    className="w-full aspect-video object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. FEATURE SHOWCASE (6 PREMIUM FEATURE CARDS) */}
        <section id="features" className="max-w-7xl mx-auto px-gutter-lg md:px-section py-stage-gap">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg mb-gutter-xl">
            <div>
              <span className="font-label text-label-sm uppercase text-cyan block mb-gutter-sm">
                STUDIO MODULES
              </span>
              <h2 className="font-headline text-headline-lg text-pure-white">Six Precision Color Laboratories</h2>
            </div>
            <p className="font-body text-body-md text-text-secondary max-w-md">
              Every discipline of chromatic creation, engineered with real-time spectral telemetry and glassmorphic
              clarity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-xl items-stretch">
            {FEATURE_CARDS.map((card) => (
              <article
                key={card.route}
                onClick={() => navigate(card.route)}
                className={`cursor-pointer relative overflow-hidden flex flex-col h-full rounded-lg bg-surface-elevated/60 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_20px_50px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.1)] ${card.borderHover} transition-colors`}
              >
                <div className="rounded-md overflow-hidden mb-gutter-lg border border-pure-white/10 bg-deep-black">
                  <SafeImage src={card.image} alt={card.alt} className="w-full aspect-[4/3] object-cover" />
                </div>
                <h3 className="font-headline text-title-lg text-pure-white mb-gutter-xs">{card.title}</h3>
                <p className="font-body text-body-md text-text-secondary mb-gutter-lg flex-1">{card.desc}</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(card.route);
                  }}
                  className={`inline-flex items-center gap-gutter-xs font-label text-label-md uppercase ${card.accentClass} hover:text-pure-white transition-colors w-fit`}
                >
                  <span>{card.cta}</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </article>
            ))}
          </div>
        </section>

        {/* 5. INTERACTIVE COLOR EXPERIENCE */}
        <section id="interactive-studio" className="max-w-7xl mx-auto px-gutter-lg md:px-section py-stage-gap">
          <div className="relative overflow-hidden rounded-xl bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-gutter-xl md:p-stage-gap shadow-[0_28px_72px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.12)]">
            <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-cyan/55 to-transparent" />
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg mb-gutter-xl">
              <div>
                <span className="font-label text-label-sm uppercase text-cyan block mb-gutter-sm">
                  LIVE SPECTRAL PREVIEW
                </span>
                <h2 className="font-headline text-headline-lg text-pure-white">Interactive Color Experience</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('digital-mixing')}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-primary text-on-primary border border-electric-violet/50 shadow-[0_0_24px_rgba(139,92,246,0.35)] hover:bg-electric-violet transition-all w-fit"
              >
                <span className="font-label text-label-lg">Open Color Studio</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  open_in_new
                </span>
              </button>
            </div>

            {/* Large Color Spectrum Visualization */}
            <div className="mb-gutter-xl">
              <div
                className="h-16 md:h-20 w-full rounded-lg border border-pure-white/15 shadow-[0_0_40px_rgba(139,92,246,0.2)]"
                style={{
                  background:
                    'linear-gradient(90deg, #090D18 0%, #2563EB 18%, #22D3EE 36%, #8B5CF6 56%, #EC4899 76%, #F97316 92%, #FBBF24 100%)',
                }}
              />
              <div className="flex justify-between mt-gutter-sm font-mono text-mono-sm text-text-muted tabular-nums">
                <span>380 nm</span>
                <span>480 nm</span>
                <span>550 nm</span>
                <span>620 nm</span>
                <span>740 nm</span>
              </div>
            </div>

            {/* Interactive Swatch Selector + Live Specimen Readout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-gutter-md">
                {SWATCHES.map((sw) => {
                  const isActive = selectedSwatch.hex === sw.hex;
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => setSelectedSwatch(sw)}
                      className={`group text-left p-gutter-md rounded-md bg-deep-black/75 border transition-all ${
                        isActive ? 'border-cyan shadow-[0_0_16px_rgba(34,211,238,0.25)]' : 'border-pure-white/10 hover:border-cyan/60'
                      }`}
                    >
                      <span
                        className="block h-12 rounded-sm mb-gutter-sm"
                        style={{ backgroundColor: sw.hex, boxShadow: `0 0 16px ${sw.hex}66` }}
                      />
                      <span className="font-mono text-mono-sm text-pure-white block">{sw.hex}</span>
                      <span className="font-label text-label-sm text-text-muted uppercase">{sw.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Specimen Inspector */}
              <div className="lg:col-span-5 p-panel-pad rounded-lg bg-deep-black/80 border border-pure-white/12 flex items-center gap-gutter-lg">
                <div
                  className="w-20 h-20 rounded-full shrink-0 border border-pure-white/25"
                  style={{
                    background: `radial-gradient(circle at 30% 26%, #FFFFFF 0%, ${selectedSwatch.hex} 52%, #090D18 100%)`,
                    boxShadow: `0 0 28px ${selectedSwatch.hex}77`,
                  }}
                />
                <div className="min-w-0">
                  <span className="font-mono text-mono-sm text-cyan block mb-gutter-xs">
                    {selectedSwatch.nm} · D65
                  </span>
                  <h3 className="font-headline text-title-lg text-pure-white">{selectedSwatch.name}</h3>
                  <p className="font-mono text-mono-md text-on-surface mt-gutter-xs tabular-nums">
                    {selectedSwatch.hex}
                  </p>
                  <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
                    {selectedSwatch.oklch}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. AI COLOR GENERATOR PROMOTION */}
        <section id="ai-generator" className="max-w-7xl mx-auto px-gutter-lg md:px-section py-stage-gap">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
              <span className="font-label text-label-sm uppercase text-magenta-80">NEURAL CHROMATIC SYNTHESIS</span>
              <h2 className="font-headline text-headline-lg text-pure-white text-balance">
                AI-Powered Palette Generation in{' '}
                <span className="font-editorial italic font-normal text-cyan">Seconds</span>
              </h2>
              <p className="font-body text-body-md text-text-secondary text-pretty">
                Describe an atmosphere, material finish, or optical illuminant. Chromatica synthesizes balanced,
                WCAG-verified palettes ready for production.
              </p>
              <div className="pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => navigate('ai-generator')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded text-on-primary shadow-[0_0_28px_rgba(139,92,246,0.35)] hover:brightness-110 transition-all"
                  style={{ background: 'linear-gradient(135deg, #6D3BD7 0%, #B4136D 100%)' }}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-label text-label-lg">Generate Colors</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
              <div
                onClick={() => navigate('ai-generator')}
                className="cursor-pointer p-panel-pad rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 hover:border-cyan/45 transition-colors shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
              >
                <div className="flex items-center justify-between mb-gutter-md">
                  <span className="font-headline text-title-md text-pure-white">Nebula Synthesis</span>
                  <span className="font-mono text-mono-sm text-cyan">AI · 4 Tones</span>
                </div>
                <div className="grid grid-cols-4 gap-gutter-xs h-20 rounded-md overflow-hidden mb-gutter-md">
                  <div style={{ background: '#090D18' }} />
                  <div style={{ background: '#22D3EE' }} />
                  <div style={{ background: '#8B5CF6' }} />
                  <div style={{ background: '#EC4899' }} />
                </div>
                <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
                  #090D18 · #22D3EE · #8B5CF6 · #EC4899
                </p>
              </div>

              <div
                onClick={() => navigate('ai-generator')}
                className="cursor-pointer p-panel-pad rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 hover:border-electric-violet/45 transition-colors shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
              >
                <div className="flex items-center justify-between mb-gutter-md">
                  <span className="font-headline text-title-md text-pure-white">Solaris Refraction</span>
                  <span className="font-mono text-mono-sm text-violet-80">AI · 4 Tones</span>
                </div>
                <div className="grid grid-cols-4 gap-gutter-xs h-20 rounded-md overflow-hidden mb-gutter-md">
                  <div style={{ background: '#23005C' }} />
                  <div style={{ background: '#6D3BD7' }} />
                  <div style={{ background: '#EC4899' }} />
                  <div style={{ background: '#F97316' }} />
                </div>
                <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
                  #23005C · #6D3BD7 · #EC4899 · #F97316
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. COLOR LIBRARY PREVIEW */}
        <section id="color-library" className="max-w-7xl mx-auto px-gutter-lg md:px-section py-stage-gap">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg mb-gutter-xl">
            <div>
              <span className="font-label text-label-sm uppercase text-cyan block mb-gutter-sm">
                CURATED SPECIMENS
              </span>
              <h2 className="font-headline text-headline-lg text-pure-white">Color Library Preview</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('color-library')}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded bg-surface-glass/70 backdrop-blur-xl text-on-surface border border-pure-white/15 hover:border-cyan/55 transition-all w-fit"
            >
              <span className="font-label text-label-lg">View All Colors</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
            <div className="p-panel-pad rounded-lg bg-surface-elevated/60 backdrop-blur-2xl border border-pure-white/12">
              <h3 className="font-headline text-title-lg text-pure-white mb-gutter-xs">Spectral Lab 01</h3>
              <p className="text-body-md text-text-secondary mb-gutter-lg">Luminous darkroom UI primaries</p>
              <div className="grid grid-cols-3 gap-gutter-sm">
                <div>
                  <div className="h-14 rounded-sm mb-gutter-xs bg-cyan" />
                  <span className="font-mono text-mono-sm text-on-surface">#22D3EE</span>
                </div>
                <div>
                  <div className="h-14 rounded-sm mb-gutter-xs bg-electric-violet" />
                  <span className="font-mono text-mono-sm text-on-surface">#8B5CF6</span>
                </div>
                <div>
                  <div className="h-14 rounded-sm mb-gutter-xs bg-magenta" />
                  <span className="font-mono text-mono-sm text-on-surface">#EC4899</span>
                </div>
              </div>
            </div>

            <div className="p-panel-pad rounded-lg bg-surface-elevated/60 backdrop-blur-2xl border border-pure-white/12">
              <h3 className="font-headline text-title-lg text-pure-white mb-gutter-xs">Obsidian Glass</h3>
              <p className="text-body-md text-text-secondary mb-gutter-lg">Calibrated neutral &amp; navy tiers</p>
              <div className="grid grid-cols-3 gap-gutter-sm">
                <div>
                  <div className="h-14 rounded-sm mb-gutter-xs bg-deep-black border border-pure-white/15" />
                  <span className="font-mono text-mono-sm text-on-surface">#050505</span>
                </div>
                <div>
                  <div className="h-14 rounded-sm mb-gutter-xs bg-dark-navy border border-pure-white/15" />
                  <span className="font-mono text-mono-sm text-on-surface">#090D18</span>
                </div>
                <div>
                  <div className="h-14 rounded-sm mb-gutter-xs bg-surface-glass border border-pure-white/15" />
                  <span className="font-mono text-mono-sm text-on-surface">#171B27</span>
                </div>
              </div>
            </div>

            <div className="p-panel-pad rounded-lg bg-surface-elevated/60 backdrop-blur-2xl border border-pure-white/12">
              <h3 className="font-headline text-title-lg text-pure-white mb-gutter-xs">Bioluminescent Tints</h3>
              <p className="text-body-md text-text-secondary mb-gutter-lg">High-key pastel spectral accents</p>
              <div className="grid grid-cols-3 gap-gutter-sm">
                <div>
                  <div className="h-14 rounded-sm mb-gutter-xs bg-cyan-90" />
                  <span className="font-mono text-mono-sm text-on-surface">#A2EEFF</span>
                </div>
                <div>
                  <div className="h-14 rounded-sm mb-gutter-xs bg-violet-80" />
                  <span className="font-mono text-mono-sm text-on-surface">#D0BCFF</span>
                </div>
                <div>
                  <div className="h-14 rounded-sm mb-gutter-xs bg-magenta-80" />
                  <span className="font-mono text-mono-sm text-on-surface">#FFB0CD</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. FINAL CALL TO ACTION */}
        <section id="final-cta" className="max-w-7xl mx-auto px-gutter-lg md:px-section py-stage-gap">
          <div
            className="relative overflow-hidden rounded-xl bg-surface-elevated/70 backdrop-blur-2xl border border-pure-white/15 px-gutter-xl py-stage-gap text-center shadow-[0_32px_80px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)]"
            style={{ backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(139, 92, 246, 0.24), transparent 60%)' }}
          >
            <div className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-cyan/60 to-transparent" />
            <span className="font-label text-label-sm uppercase text-cyan block mb-gutter-md">
              CHROMATICA STUDIO
            </span>
            <h2 className="font-display text-display-lg-mobile md:text-display-lg text-pure-white max-w-3xl mx-auto mb-gutter-xl text-balance">
              Your Creative World Starts with <span className="font-editorial italic font-normal text-cyan">Color.</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('digital-mixing')}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-primary text-on-primary border border-electric-violet/50 shadow-[0_0_32px_rgba(139,92,246,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] hover:bg-electric-violet transition-all"
            >
              <span className="font-label text-label-lg">Start Creating</span>
            </button>
          </div>
        </section>
      </main>

      {/* 9. FOOTER */}
      <footer className="border-t border-outline-subtle bg-deep-black/90 backdrop-blur-xl mt-stage-gap">
        <div className="max-w-7xl mx-auto px-gutter-lg md:px-section py-stage-gap">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-gutter-xl border-b border-outline-subtle">
            <div className="md:col-span-4 flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <ChromaticaLogo className="w-7 h-7 shrink-0" />
                <span className="font-headline text-title-md tracking-wide">
                  <span className="text-pure-white font-semibold">CHROMA</span>
                  <span className="text-cyan font-semibold">TICA</span>
                </span>
              </div>
              <p className="font-body text-body-md text-text-secondary max-w-xs">
                The Color Intelligence Studio. Optical color science, pigment physics, and AI palette synthesis.
              </p>
            </div>

            <div className="md:col-span-2 flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm uppercase text-pure-white mb-gutter-xs">Navigation</span>
              <button type="button" onClick={() => navigate('home')} className="text-left text-body-md text-text-secondary hover:text-cyan">
                Home
              </button>
              <a href="#introduction" className="text-body-md text-text-secondary hover:text-cyan">
                Platform
              </a>
              <button type="button" onClick={() => navigate('digital-mixing')} className="text-left text-body-md text-text-secondary hover:text-cyan">
                Color Studio
              </button>
              <button type="button" onClick={() => navigate('color-library')} className="text-left text-body-md text-text-secondary hover:text-cyan">
                Color Library
              </button>
            </div>

            <div className="md:col-span-3 flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm uppercase text-pure-white mb-gutter-xs">Studio Features</span>
              <button type="button" onClick={() => navigate('digital-mixing')} className="text-left text-body-md text-text-secondary hover:text-cyan">
                Digital Mixing
              </button>
              <button type="button" onClick={() => navigate('pigment-mixing')} className="text-left text-body-md text-text-secondary hover:text-cyan">
                Pigment Mixing
              </button>
              <button type="button" onClick={() => navigate('ai-generator')} className="text-left text-body-md text-text-secondary hover:text-cyan">
                AI Color Generator
              </button>
              <button type="button" onClick={() => navigate('ai-application')} className="text-left text-body-md text-text-secondary hover:text-cyan">
                AI Color Application
              </button>
            </div>

            <div className="md:col-span-3 flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm uppercase text-pure-white mb-gutter-xs">About &amp; Contact</span>
              <p className="text-body-md text-text-secondary">Chromatica Optical Research Lab</p>
              <a href="mailto:studio@chromatica.io" className="font-mono text-mono-sm text-cyan hover:underline">
                studio@chromatica.io
              </a>
            </div>
          </div>

          <div className="pt-gutter-xl flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
            <p className="font-body text-body-md text-text-muted">
              © 2026 Chromatica — The Color Intelligence Studio. All rights reserved.
            </p>
            <span className="font-mono text-mono-sm text-text-muted">D65 · OKLCH · Display P3</span>
          </div>
        </div>
      </footer>
    </>
  );
};
