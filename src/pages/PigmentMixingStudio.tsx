import React, { useState, useMemo } from 'react';
import { useChromatica } from '../context/ChromaticaContext';
import { PIGMENTS } from '../data/chromaticaData';
import { hexToRgb, rgbToCmyk, rgbToHex } from '../utils/colorScience';

interface MixItem {
  id: string;
  ml: number;
}

export const PigmentMixingStudio: React.FC = () => {
  const { addRecipe, savedRecipes, showToast } = useChromatica();

  const [activeMix, setActiveMix] = useState<MixItem[]>([
    { id: 'PB29', ml: 20 },
    { id: 'PY74', ml: 15 },
    { id: 'PW6', ml: 10 },
  ]);
  const [currentCat, setCurrentCat] = useState<string>('all');
  const [searchQ, setSearchQ] = useState('');
  const [isDry, setIsDry] = useState(false);

  const [opacity, setOpacity] = useState(82);
  const [tintStrength, setTintStrength] = useState(68);
  const [textureVal, setTextureVal] = useState(65);
  const [finish, setFinish] = useState('Satin');
  const [lighting, setLighting] = useState('D65');

  const filteredPigments = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return PIGMENTS.filter((p) => {
      const matchCat = currentCat === 'all' || p.cat === currentCat;
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [currentCat, searchQ]);

  const mixed = useMemo(() => {
    const total = activeMix.reduce((s, item) => s + item.ml, 0) || 1;
    let logR = 0;
    let logG = 0;
    let logB = 0;
    activeMix.forEach((item) => {
      const p = PIGMENTS.find((x) => x.id === item.id);
      if (!p) return;
      const w = item.ml / total;
      const rgb = hexToRgb(p.hex);
      logR += w * Math.log(Math.max(rgb.r, 8) / 255);
      logG += w * Math.log(Math.max(rgb.g, 8) / 255);
      logB += w * Math.log(Math.max(rgb.b, 8) / 255);
    });
    const dryFactor = isDry ? 0.92 : 1.0;
    const lightFactor = lighting === 'Gallery' ? 0.96 : lighting === 'Studio' ? 1.03 : 1.0;
    const strengthMix = 0.85 + (tintStrength / 100) * 0.15;
    const factor = dryFactor * lightFactor * strengthMix;
    return {
      r: Math.min(255, Math.round(Math.exp(logR) * 255 * factor)),
      g: Math.min(255, Math.round(Math.exp(logG) * 255 * factor)),
      b: Math.min(255, Math.round(Math.exp(logB) * 255 * factor)),
      total,
    };
  }, [activeMix, isDry, lighting, tintStrength]);

  const mixedHex = rgbToHex(mixed);
  const cmyk = rgbToCmyk(mixed.r, mixed.g, mixed.b);
  const basePigment = PIGMENTS.find((p) => p.id === activeMix[0]?.id) ?? PIGMENTS[2];

  const textureLabel = textureVal < 33 ? 'Glaze' : textureVal < 70 ? 'Impasto' : 'Heavy Body';
  const undertoneLabel =
    mixed.b > mixed.r + 15 ? 'Cool Mineral' : mixed.r > mixed.b + 15 ? 'Warm Earth' : 'Balanced Neutral';

  const handleAddPigment = (id: string) => {
    setActiveMix((prev) => {
      const existing = prev.find((x) => x.id === id);
      if (existing) {
        return prev.map((x) => (x.id === id ? { ...x, ml: Math.min(50, x.ml + 5) } : x));
      }
      return [...prev, { id, ml: 10 }];
    });
  };

  const handleSaveMixture = () => {
    const codeName = activeMix.map((x) => x.id).join(' + ');
    addRecipe({
      name: `Mix (${codeName})`,
      hex: mixedHex,
      pigments: activeMix,
    });
    showToast('Mixture saved to laboratory history');
  };

  const handleCopyValues = () => {
    const txt = `${mixedHex} | RGB(${mixed.r}, ${mixed.g}, ${mixed.b}) | CMYK(${cmyk.c}, ${cmyk.m}, ${cmyk.y}, ${cmyk.k})`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    showToast('Simulated color values copied');
  };

  const handleExportRecipe = () => {
    const recipe = {
      hex: mixedHex,
      rgb: { r: mixed.r, g: mixed.g, b: mixed.b },
      cmyk,
      state: isDry ? 'Dry' : 'Wet',
      finish,
      lighting,
      opacityPct: opacity,
      ingredients: activeMix.map((item) => {
        const p = PIGMENTS.find((x) => x.id === item.id);
        return {
          code: item.id,
          name: p?.name ?? item.id,
          ml: item.ml,
          pct: Math.round((item.ml / mixed.total) * 100),
        };
      }),
    };
    const blob = new Blob([JSON.stringify(recipe, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pigment-recipe-${mixedHex.slice(1)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Simulated pigment recipe exported');
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg md:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Studio Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-sm uppercase text-cyan block mb-gutter-xs">
            PHYSICAL COLOR LABORATORY · MODULE 02
          </span>
          <h1 className="font-headline text-headline-md md:text-headline-lg text-pure-white">
            Pigment Mixing Studio
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/75 border border-pure-white/12 font-mono text-mono-sm text-cyan">
            Subtractive Kubelka-Munk Sim
          </span>
          <span className="px-gutter-md py-gutter-xs rounded-full bg-warning/15 border border-warning/35 font-mono text-mono-sm text-warning">
            Simulated Approximation
          </span>
        </div>
      </div>

      {/* THREE-COLUMN PHYSICAL LAB */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* LEFT PANEL — PIGMENT LIBRARY */}
        <aside className="lg:col-span-3 relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan/50 to-transparent" />

          <div className="flex items-center justify-between">
            <span className="font-label text-label-md uppercase text-pure-white">Pigment Library</span>
            <span className="font-mono text-mono-sm text-text-muted">{PIGMENTS.length} Pigments</span>
          </div>

          <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-deep-black/80 border border-outline-subtle focus-within:border-cyan">
            <span className="material-symbols-outlined text-text-muted text-[18px]" aria-hidden="true">
              search
            </span>
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search name or CI code..."
              className="w-full bg-transparent border-0 p-0 text-body-md text-pure-white placeholder:text-text-muted focus:ring-0"
            />
          </div>

          <div className="flex flex-wrap gap-gutter-xs">
            {['all', 'Primary', 'Secondary', 'Earth', 'Neutral'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCurrentCat(cat)}
                className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase transition-colors ${
                  currentCat === cat
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-glass text-text-secondary hover:text-pure-white'
                }`}
              >
                {cat === 'all' ? 'All' : cat}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-sm max-h-[520px] overflow-y-auto pr-1">
            {filteredPigments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle hover:border-cyan/45 transition-colors"
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span
                    className="w-8 h-8 rounded-full shrink-0 border border-pure-white/25 shadow-[inset_-3px_-4px_8px_rgba(0,0,0,0.6),inset_2px_3px_6px_rgba(255,255,255,0.35)]"
                    style={{ backgroundColor: p.hex }}
                  />
                  <div className="min-w-0">
                    <span className="font-body text-body-md text-pure-white block truncate">{p.name}</span>
                    <span className="font-mono text-mono-sm text-text-muted block">
                      {p.id} · {p.cat}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddPigment(p.id)}
                  className="px-gutter-sm py-gutter-xs rounded bg-surface-glass text-cyan hover:text-pure-white border border-pure-white/10 font-label text-label-sm uppercase shrink-0"
                >
                  + Add
                </button>
              </div>
            ))}
          </div>
        </aside>

        {/* CENTER PANEL — PHYSICAL MIXING WORKSPACE */}
        <section className="lg:col-span-6 flex flex-col gap-gutter-xl">
          <div className="relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-lg">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-electric-violet/60 to-transparent" />

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-cyan text-[20px]" aria-hidden="true">
                  brush
                </span>
                <span className="font-label text-label-md uppercase text-pure-white">
                  Virtual Paint Palette &amp; Mixing Surface
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setActiveMix([
                    { id: 'PB29', ml: 20 },
                    { id: 'PY74', ml: 15 },
                    { id: 'PW6', ml: 10 },
                  ])
                }
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-surface-glass border border-pure-white/15 text-text-secondary hover:text-pure-white"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  restart_alt
                </span>
                <span className="font-label text-label-sm uppercase">Reset Mixture</span>
              </button>
            </div>

            {/* Physical Palette Tray with 3D Impasto Paint Blobs & Brush */}
            <div className="relative rounded-lg bg-deep-black/90 border border-pure-white/10 p-gutter-xl overflow-hidden min-h-[260px] flex flex-col justify-between">
              <div className="relative z-10 flex flex-wrap items-center justify-center gap-gutter-xl py-gutter-md">
                <div className="flex flex-wrap items-center justify-center gap-gutter-lg">
                  {activeMix.map((item) => {
                    const p = PIGMENTS.find((x) => x.id === item.id);
                    if (!p) return null;
                    const pct = Math.round((item.ml / mixed.total) * 100);
                    return (
                      <div key={item.id} className="flex flex-col items-center gap-gutter-xs">
                        <div
                          className="w-14 h-14 rounded-full border border-pure-white/25 shadow-[inset_-4px_-6px_12px_rgba(0,0,0,0.6),inset_3px_4px_10px_rgba(255,255,255,0.35)]"
                          style={{ backgroundColor: p.hex }}
                        />
                        <span className="px-gutter-xs py-0.5 rounded bg-deep-black/85 font-mono text-mono-sm text-pure-white">
                          {p.id} · {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-cyan text-[28px]" aria-hidden="true">
                    gesture
                  </span>
                  <span className="font-label text-label-sm uppercase text-text-muted">Subtractive Blend</span>
                </div>

                <div className="flex flex-col items-center gap-gutter-xs">
                  <div
                    className="w-28 h-28 rounded-full border border-pure-white/25 shadow-[inset_-8px_-12px_20px_rgba(0,0,0,0.55),inset_6px_8px_16px_rgba(255,255,255,0.35),0_14px_32px_rgba(0,0,0,0.8)] transition-colors duration-150"
                    style={{ backgroundColor: mixedHex, opacity: opacity / 100 }}
                  />
                  <span className="px-gutter-sm py-0.5 rounded bg-deep-black/85 font-mono text-mono-sm text-cyan">
                    Mixed Paint
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-gutter-xs rounded-md overflow-hidden border border-pure-white/10 mt-gutter-md">
                <div
                  className="px-gutter-md py-gutter-sm flex items-center justify-between"
                  style={{ backgroundColor: basePigment.hex }}
                >
                  <span className="px-gutter-xs py-0.5 rounded bg-deep-black/80 font-label text-label-sm uppercase text-pure-white">
                    Before · Base
                  </span>
                  <span className="px-gutter-xs py-0.5 rounded bg-deep-black/80 font-mono text-mono-sm text-pure-white">
                    {basePigment.hex}
                  </span>
                </div>
                <div
                  className="px-gutter-md py-gutter-sm flex items-center justify-between"
                  style={{ backgroundColor: mixedHex }}
                >
                  <span className="px-gutter-xs py-0.5 rounded bg-deep-black/80 font-label text-label-sm uppercase text-pure-white">
                    After · Mixed
                  </span>
                  <span className="px-gutter-xs py-0.5 rounded bg-deep-black/80 font-mono text-mono-sm text-pure-white">
                    {mixedHex}
                  </span>
                </div>
              </div>
            </div>

            {/* MIXING RATIO CONTROL */}
            <div className="flex flex-col gap-gutter-md pt-gutter-sm border-t border-outline-subtle">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md uppercase text-pure-white">Mixing Ratio Control</span>
                <span className="font-mono text-mono-sm text-cyan tabular-nums">
                  {activeMix.length} Pigments · {mixed.total} ml Total
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {activeMix.map((item, idx) => {
                  const p = PIGMENTS.find((x) => x.id === item.id);
                  if (!p) return null;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-gutter-sm p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle"
                    >
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.hex }} />
                      <span className="font-body text-body-md text-pure-white w-32 truncate">{p.name}</span>
                      <input
                        type="range"
                        min={1}
                        max={50}
                        value={item.ml}
                        onChange={(e) => {
                          const ml = Number(e.target.value);
                          setActiveMix((prev) => prev.map((x, i) => (i === idx ? { ...x, ml } : x)));
                        }}
                        className="chromatica-slider flex-1"
                        style={{
                          background: `linear-gradient(90deg, #171B27, ${p.hex})`,
                          borderRadius: '9999px',
                          height: '6px',
                        }}
                      />
                      <span className="font-mono text-mono-sm text-cyan w-12 text-right tabular-nums">
                        {item.ml} ml
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeMix.length <= 1) return;
                          setActiveMix((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        aria-label={`Remove ${p.name}`}
                        className="text-text-muted hover:text-error px-1"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ADVANCED PIGMENT SIMULATION */}
          <div className="relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md uppercase text-pure-white">
                Advanced Pigment Simulation
              </span>
              <div className="inline-flex p-gutter-xs rounded bg-deep-black/80 border border-outline-subtle gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => setIsDry(false)}
                  className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase ${
                    !isDry ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-pure-white'
                  }`}
                >
                  Wet
                </button>
                <button
                  type="button"
                  onClick={() => setIsDry(true)}
                  className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase ${
                    isDry ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-pure-white'
                  }`}
                >
                  Dry
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <div className="flex justify-between">
                  <span className="font-label text-label-sm uppercase text-text-secondary">Opacity</span>
                  <span className="font-mono text-mono-sm text-pure-white tabular-nums">{opacity}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  className="chromatica-slider"
                  style={{
                    background: 'linear-gradient(90deg, rgba(255,255,255,0.15), #22D3EE)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <div className="flex justify-between">
                  <span className="font-label text-label-sm uppercase text-text-secondary">Tint Strength</span>
                  <span className="font-mono text-mono-sm text-pure-white tabular-nums">{tintStrength}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={tintStrength}
                  onChange={(e) => setTintStrength(Number(e.target.value))}
                  className="chromatica-slider"
                  style={{
                    background: 'linear-gradient(90deg, #434653, #8B5CF6)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <div className="flex justify-between">
                  <span className="font-label text-label-sm uppercase text-text-secondary">Texture</span>
                  <span className="font-mono text-mono-sm text-pure-white">{textureLabel}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={textureVal}
                  onChange={(e) => setTextureVal(Number(e.target.value))}
                  className="chromatica-slider"
                  style={{
                    background: 'linear-gradient(90deg, #171B27, #EC4899)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-sm border-t border-outline-subtle">
              <div className="flex items-center justify-between p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle">
                <span className="font-label text-label-sm uppercase text-text-secondary">Undertone</span>
                <span className="font-mono text-mono-sm text-cyan">{undertoneLabel}</span>
              </div>
              <div className="flex items-center justify-between p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle">
                <span className="font-label text-label-sm uppercase text-text-secondary">Finish</span>
                <select
                  value={finish}
                  onChange={(e) => setFinish(e.target.value)}
                  aria-label="Surface finish"
                  className="bg-transparent border-0 p-0 font-mono text-mono-sm text-pure-white focus:ring-0"
                >
                  <option value="Satin">Satin</option>
                  <option value="Gloss">Gloss</option>
                  <option value="Matte">Matte</option>
                </select>
              </div>
              <div className="flex items-center justify-between p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle">
                <span className="font-label text-label-sm uppercase text-text-secondary">Lighting</span>
                <select
                  value={lighting}
                  onChange={(e) => setLighting(e.target.value)}
                  aria-label="Lighting condition"
                  className="bg-transparent border-0 p-0 font-mono text-mono-sm text-pure-white focus:ring-0"
                >
                  <option value="D65">D65 Daylight</option>
                  <option value="Gallery">Gallery 3000K</option>
                  <option value="Studio">Studio 5000K</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL — MIXTURE RESULT */}
        <aside className="lg:col-span-3 relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-lg">
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-magenta/50 to-transparent" />

          <div className="flex items-center justify-between">
            <span className="font-label text-label-md uppercase text-pure-white">Mixture Result</span>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan/15 text-cyan border border-cyan/35 font-mono text-mono-sm">
              Simulated
            </span>
          </div>

          <div
            className="h-36 rounded-md border border-pure-white/20 p-gutter-md flex flex-col justify-between shadow-[inset_0_8px_24px_rgba(255,255,255,0.12)]"
            style={{ backgroundColor: mixedHex }}
          >
            <span className="w-fit px-gutter-sm py-0.5 rounded bg-deep-black/80 font-label text-label-sm uppercase text-pure-white">
              Estimated Paint Finish · {finish}
            </span>
            <span className="w-fit px-gutter-sm py-0.5 rounded bg-deep-black/80 font-mono text-headline-md text-pure-white tabular-nums">
              {mixedHex}
            </span>
          </div>

          <div className="p-gutter-sm rounded bg-warning/10 border border-warning/30">
            <p className="font-body text-body-md text-warning">
              Simulated subtractive estimate. Real pigment results vary by binder, chemistry, and substrate.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle">
              <span className="font-label text-label-sm text-text-muted">SIM HEX</span>
              <span className="font-mono text-mono-sm text-pure-white tabular-nums">{mixedHex}</span>
            </div>
            <div className="flex items-center justify-between p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle">
              <span className="font-label text-label-sm text-text-muted">SIM RGB</span>
              <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                {mixed.r}, {mixed.g}, {mixed.b}
              </span>
            </div>
            <div className="flex items-center justify-between p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle">
              <span className="font-label text-label-sm text-text-muted">APPROX CMYK</span>
              <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                {cmyk.c}, {cmyk.m}, {cmyk.y}, {cmyk.k}
              </span>
            </div>
          </div>

          <div className="pt-gutter-sm border-t border-outline-subtle">
            <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-sm">
              Mixing Recipe Proportions
            </span>
            <div className="flex flex-col gap-gutter-xs">
              {activeMix.map((item) => {
                const p = PIGMENTS.find((x) => x.id === item.id);
                if (!p) return null;
                const pct = Math.round((item.ml / mixed.total) * 100);
                return (
                  <div key={item.id} className="flex items-center justify-between text-body-md">
                    <span className="text-text-secondary truncate pr-2">
                      {p.id} · {p.name}
                    </span>
                    <span className="font-mono text-mono-sm text-pure-white tabular-nums">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-subtle">
            <button
              type="button"
              onClick={handleSaveMixture}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-primary text-on-primary border border-electric-violet/50 shadow-[0_0_24px_rgba(139,92,246,0.35)] hover:bg-electric-violet transition-all"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                science
              </span>
              <span className="font-label text-label-lg">Save Mixture</span>
            </button>
            <button
              type="button"
              onClick={handleCopyValues}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-surface-glass/75 text-on-surface border border-pure-white/15 hover:border-cyan/55 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                content_copy
              </span>
              <span className="font-label text-label-md uppercase">Copy Color Values</span>
            </button>
            <button
              type="button"
              onClick={handleExportRecipe}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-transparent text-text-secondary border border-outline-subtle hover:text-pure-white transition-all"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                ios_share
              </span>
              <span className="font-label text-label-md uppercase">Export Recipe</span>
            </button>
          </div>
        </aside>
      </div>

      {/* BOTTOM PANEL — MIXING HISTORY */}
      <section className="relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)]">
        <div className="flex items-center justify-between mb-gutter-lg">
          <span className="font-label text-label-md uppercase text-pure-white">
            Mixing History &amp; Saved Recipes
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
          <div>
            <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-sm">
              Recently Mixed Colors
            </span>
            <div className="flex flex-wrap gap-gutter-sm">
              {[mixedHex, '#2E6F5E', '#7C3AED', '#B45309', '#1E3A8A']
                .filter((v, i, a) => a.indexOf(v) === i)
                .slice(0, 5)
                .map((hex) => (
                  <span
                    key={hex}
                    className="w-10 h-10 rounded-full border border-pure-white/20"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
            </div>
          </div>

          <div>
            <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-sm">
              Saved Pigment Recipes
            </span>
            <div className="flex flex-col gap-gutter-xs">
              {savedRecipes.slice(0, 2).map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setActiveMix(rec.pigments)}
                  className="p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle hover:border-cyan/50 flex items-center justify-between text-left"
                >
                  <span className="font-body text-body-md text-pure-white truncate">{rec.name}</span>
                  <span className="font-mono text-mono-sm text-cyan shrink-0 ml-2">
                    {rec.pigments.map((p) => p.id).join(' · ')}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-sm">
              Previous Mixture Comparison
            </span>
            <div className="grid grid-cols-2 gap-gutter-xs h-10 rounded overflow-hidden border border-pure-white/15">
              <div className="flex items-center justify-center" style={{ backgroundColor: '#1E3A8A' }}>
                <span className="px-gutter-xs py-0.5 rounded bg-deep-black/80 font-mono text-mono-sm text-pure-white">
                  #1E3A8A
                </span>
              </div>
              <div className="flex items-center justify-center" style={{ backgroundColor: mixedHex }}>
                <span className="px-gutter-xs py-0.5 rounded bg-deep-black/80 font-mono text-mono-sm text-pure-white">
                  {mixedHex}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
