import React, { useState, useRef, useMemo } from 'react';
import { useChromatica } from '../context/ChromaticaContext';
import {
  RGB,
  clamp,
  deltaE,
  generateHarmonyNodes,
  generateTintsAndShades,
  getContrastRatio,
  hexToRgb,
  hslToRgb,
  mixColors,
  normalizeHex,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
} from '../utils/colorScience';

interface HistorySnapshot {
  srcA: RGB;
  srcB: RGB;
  ratio: number;
  space: 'OKLCH' | 'RGB' | 'Lab';
}

export const DigitalMixingStudio: React.FC = () => {
  const { addColor, addPalette, savedPalettes, showToast } = useChromatica();

  const [srcA, setSrcA] = useState<RGB>({ r: 34, g: 211, b: 238 });
  const [srcB, setSrcB] = useState<RGB>({ r: 139, g: 92, b: 246 });
  const [activeSrc, setActiveSrc] = useState<'A' | 'B'>('A');
  const [ratio, setRatio] = useState(50);
  const [mixSpace, setMixSpace] = useState<'OKLCH' | 'RGB' | 'Lab'>('OKLCH');
  const [inputMode, setInputMode] = useState<'RGB' | 'HSL' | 'CMYK'>('RGB');

  const [tempAdj, setTempAdj] = useState(0);
  const [brightAdj, setBrightAdj] = useState(0);
  const [contrastAdj, setContrastAdj] = useState(0);

  const [recentColors, setRecentColors] = useState<string[]>([
    '#22D3EE',
    '#8B5CF6',
    '#EC4899',
    '#5798F2',
    '#3B82F6',
  ]);
  const [historyStack, setHistoryStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);

  const pickerFieldRef = useRef<HTMLDivElement>(null);
  const isDraggingPicker = useRef(false);

  const cur = activeSrc === 'A' ? srcA : srcB;
  const curHex = rgbToHex(cur);
  const curHsl = useMemo(() => rgbToHsl(cur.r, cur.g, cur.b), [cur]);
  const curCmyk = useMemo(() => rgbToCmyk(cur.r, cur.g, cur.b), [cur]);

  const [hexDraft, setHexDraft] = useState(curHex);

  const pushHistory = () => {
    setHistoryStack((prev) => [...prev.slice(-19), { srcA, srcB, ratio, space: mixSpace }]);
    setRedoStack([]);
  };

  const setActiveColor = (next: RGB, record = true) => {
    if (record) pushHistory();
    if (activeSrc === 'A') setSrcA(next);
    else setSrcB(next);
    setHexDraft(rgbToHex(next));
  };

  const switchSource = (target: 'A' | 'B') => {
    setActiveSrc(target);
    const targetRgb = target === 'A' ? srcA : srcB;
    setHexDraft(rgbToHex(targetRgb));
  };

  const mixed = useMemo(
    () => mixColors(srcA, srcB, ratio, mixSpace, tempAdj, brightAdj, contrastAdj),
    [srcA, srcB, ratio, mixSpace, tempAdj, brightAdj, contrastAdj]
  );

  const hexA = rgbToHex(srcA);
  const hexB = rgbToHex(srcB);
  const mixedHex = rgbToHex(mixed);
  const mixedHsl = useMemo(() => rgbToHsl(mixed.r, mixed.g, mixed.b), [mixed]);
  const mixedCmyk = useMemo(() => rgbToCmyk(mixed.r, mixed.g, mixed.b), [mixed]);
  const tints = useMemo(() => generateTintsAndShades(mixedHex), [mixedHex]);
  const harmonies = useMemo(
    () => generateHarmonyNodes(mixedHsl.h, mixedHsl.s, mixedHsl.l, 'Triadic').slice(0, 3),
    [mixedHsl]
  );
  const contrastAgainstDark = useMemo(() => getContrastRatio(mixedHex, '#050505'), [mixedHex]);
  const matchDeltaE = useMemo(() => deltaE(srcA, mixed), [srcA, mixed]);
  const isBrightBg = mixed.r * 0.299 + mixed.g * 0.587 + mixed.b * 0.114 > 150;

  const handlePickerPointer = (clientX: number, clientY: number) => {
    const el = pickerFieldRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clamp((clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((clientY - rect.top) / rect.height, 0, 1);
    const sat = Math.round(x * 100);
    const light = Math.round((1 - y) * 85 + 8);
    setActiveColor(hslToRgb(curHsl.h, sat, light), false);
  };

  const handleUndo = () => {
    if (historyStack.length === 0) {
      showToast('Nothing to undo');
      return;
    }
    const prev = historyStack[historyStack.length - 1];
    setRedoStack((r) => [...r, { srcA, srcB, ratio, space: mixSpace }]);
    setHistoryStack((h) => h.slice(0, -1));
    setSrcA(prev.srcA);
    setSrcB(prev.srcB);
    setRatio(prev.ratio);
    setMixSpace(prev.space);
    setHexDraft(rgbToHex(activeSrc === 'A' ? prev.srcA : prev.srcB));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) {
      showToast('Nothing to redo');
      return;
    }
    const next = redoStack[redoStack.length - 1];
    setHistoryStack((h) => [...h, { srcA, srcB, ratio, space: mixSpace }]);
    setRedoStack((r) => r.slice(0, -1));
    setSrcA(next.srcA);
    setSrcB(next.srcB);
    setRatio(next.ratio);
    setMixSpace(next.space);
    setHexDraft(rgbToHex(activeSrc === 'A' ? next.srcA : next.srcB));
  };

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    showToast(`Copied ${label}: ${val}`);
  };

  const handleSaveToPalette = () => {
    addPalette({
      name: `Mix ${mixedHex}`,
      harmony: mixSpace,
      description: `Blended ${100 - ratio}% ${hexA} with ${ratio}% ${hexB} in ${mixSpace} space.`,
      wcagRatio: `${contrastAgainstDark}:1`,
      colors: [hexA, mixedHex, hexB, tints[1], tints[3]],
    });
    setRecentColors((prev) => [mixedHex, ...prev.filter((c) => c !== mixedHex)].slice(0, 8));
    showToast(`Saved ${mixedHex} to Studio Palettes`);
  };

  const handleAddToLibrary = () => {
    addColor({
      name: `Spectral Mix ${mixedHex}`,
      hex: mixedHex,
      collection: 'Spectral',
      tags: ['mixed', mixSpace.toLowerCase()],
      favorite: false,
    });
    setRecentColors((prev) => [mixedHex, ...prev.filter((c) => c !== mixedHex)].slice(0, 8));
    showToast(`Added ${mixedHex} to Color Library`);
  };

  const handleExportColorInfo = () => {
    const payload = {
      hex: mixedHex,
      rgb: mixed,
      hsl: mixedHsl,
      cmyk: mixedCmyk,
      mixSpace,
      sources: { sourceA: hexA, sourceB: hexB, ratioPctB: ratio },
      tintsAndShades: tints,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chromatica-mix-${mixedHex.slice(1)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${mixedHex} color specification`);
  };

  const pureHueHex = rgbToHex(hslToRgb(curHsl.h, 100, 50));

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg md:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Studio Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-sm uppercase text-cyan block mb-gutter-xs">
            CHROMATICA LABORATORY · MODULE 01
          </span>
          <h1 className="font-headline text-headline-md md:text-headline-lg text-pure-white">
            Digital Color Mixing Studio
          </h1>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/75 border border-pure-white/12 font-mono text-mono-sm text-cyan">
            D65 · {mixSpace} Engine
          </span>
          <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/75 border border-pure-white/12 font-mono text-mono-sm text-violet-80">
            16-Bit P3
          </span>
        </div>
      </div>

      {/* THREE-COLUMN STUDIO GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* LEFT CONTROL PANEL — COLOR INPUT */}
        <aside className="lg:col-span-3 relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-lg">
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan/50 to-transparent" />

          <div className="flex items-center justify-between">
            <span className="font-label text-label-md uppercase text-pure-white">Color Input</span>
            <div className="inline-flex p-gutter-xs rounded bg-deep-black/80 border border-outline-subtle gap-gutter-xs">
              <button
                type="button"
                onClick={() => switchSource('A')}
                className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase transition-colors ${
                  activeSrc === 'A' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-pure-white'
                }`}
              >
                Src A
              </button>
              <button
                type="button"
                onClick={() => switchSource('B')}
                className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase transition-colors ${
                  activeSrc === 'B' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-pure-white'
                }`}
              >
                Src B
              </button>
            </div>
          </div>

          {/* Interactive 2D Color Picker Field */}
          <div className="flex flex-col gap-gutter-sm">
            <div
              ref={pickerFieldRef}
              onPointerDown={(e) => {
                isDraggingPicker.current = true;
                pushHistory();
                e.currentTarget.setPointerCapture(e.pointerId);
                handlePickerPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (isDraggingPicker.current) handlePickerPointer(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                isDraggingPicker.current = false;
              }}
              className="relative h-40 w-full rounded-md border border-pure-white/15 cursor-crosshair overflow-hidden select-none touch-none"
              style={{
                background: `linear-gradient(to top, #000000, transparent), linear-gradient(to right, #FFFFFF, ${pureHueHex})`,
              }}
            >
              <div
                className="w-4 h-4 rounded-full border-2 border-pure-white shadow-[0_0_8px_rgba(0,0,0,0.8)] absolute pointer-events-none"
                style={{
                  left: `${curHsl.s}%`,
                  top: `${clamp(100 - curHsl.l, 5, 95)}%`,
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: curHex,
                }}
              />
            </div>

            <input
              type="range"
              min={0}
              max={360}
              value={curHsl.h}
              aria-label="Hue spectrum"
              onChange={(e) => setActiveColor(hslToRgb(Number(e.target.value), curHsl.s, curHsl.l), false)}
              className="chromatica-slider w-full"
              style={{
                background:
                  'linear-gradient(90deg, #EF4444, #F59E0B, #10B981, #22D3EE, #3B82F6, #8B5CF6, #EC4899, #EF4444)',
                borderRadius: '9999px',
                height: '8px',
              }}
            />
          </div>

          {/* Color Mode Selector */}
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm uppercase text-text-secondary">Mode</span>
            <select
              value={inputMode}
              onChange={(e) => setInputMode(e.target.value as 'RGB' | 'HSL' | 'CMYK')}
              aria-label="Color mode selector"
              className="rounded bg-deep-black/80 border border-outline-subtle text-mono-sm font-mono text-pure-white px-gutter-md py-gutter-xs focus:border-cyan focus:ring-0"
            >
              <option value="RGB">RGB / HEX</option>
              <option value="HSL">HSL Cylindrical</option>
              <option value="CMYK">CMYK Separation</option>
            </select>
          </div>

          {/* HEX Input */}
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-text-secondary">HEX Coordinate</span>
            <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-deep-black/80 border border-outline-subtle focus-within:border-cyan">
              <span
                className="w-4 h-4 rounded-sm shrink-0 border border-pure-white/25"
                style={{ backgroundColor: curHex }}
              />
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setHexDraft(val);
                  if (/^#?[0-9A-Fa-f]{6}$/.test(val.trim())) {
                    setActiveColor(hexToRgb(normalizeHex(val)));
                  }
                }}
                className="w-full bg-transparent border-0 p-0 font-mono text-mono-md text-pure-white focus:ring-0"
              />
            </div>
          </label>

          {/* RGB Sliders */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-subtle">
            <span className="font-label text-label-sm uppercase text-text-secondary">RGB Channels</span>
            {(
              [
                { key: 'r', label: 'R', colorClass: 'text-error', track: 'linear-gradient(90deg, #050505, #EF4444)' },
                { key: 'g', label: 'G', colorClass: 'text-success', track: 'linear-gradient(90deg, #050505, #10B981)' },
                { key: 'b', label: 'B', colorClass: 'text-cyan', track: 'linear-gradient(90deg, #050505, #3B82F6)' },
              ] as const
            ).map((ch) => (
              <div key={ch.key} className="flex items-center gap-gutter-sm">
                <span className={`font-mono text-mono-sm ${ch.colorClass} w-4`}>{ch.label}</span>
                <input
                  type="range"
                  min={0}
                  max={255}
                  value={cur[ch.key]}
                  onChange={(e) =>
                    setActiveColor({ ...cur, [ch.key]: clamp(Number(e.target.value), 0, 255) }, false)
                  }
                  className="chromatica-slider flex-1"
                  style={{ background: ch.track, borderRadius: '9999px', height: '6px' }}
                />
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={cur[ch.key]}
                  onChange={(e) =>
                    setActiveColor({ ...cur, [ch.key]: clamp(Number(e.target.value) || 0, 0, 255) })
                  }
                  className="w-12 rounded bg-deep-black/80 border border-outline-subtle text-center font-mono text-mono-sm text-pure-white py-gutter-xs px-1"
                />
              </div>
            ))}
          </div>

          {/* HSL Sliders */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-subtle">
            <span className="font-label text-label-sm uppercase text-text-secondary">HSL Controls</span>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-mono text-mono-sm text-text-secondary w-8">H°</span>
              <input
                type="range"
                min={0}
                max={360}
                value={curHsl.h}
                onChange={(e) => setActiveColor(hslToRgb(Number(e.target.value), curHsl.s, curHsl.l), false)}
                className="chromatica-slider flex-1"
                style={{
                  background: 'linear-gradient(90deg, #EF4444, #F59E0B, #10B981, #22D3EE, #8B5CF6, #EC4899)',
                  borderRadius: '9999px',
                  height: '6px',
                }}
              />
              <span className="font-mono text-mono-sm text-pure-white w-10 text-right tabular-nums">
                {curHsl.h}°
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-mono text-mono-sm text-text-secondary w-8">S%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={curHsl.s}
                onChange={(e) => setActiveColor(hslToRgb(curHsl.h, Number(e.target.value), curHsl.l), false)}
                className="chromatica-slider flex-1"
                style={{
                  background: `linear-gradient(90deg, #434653, ${pureHueHex})`,
                  borderRadius: '9999px',
                  height: '6px',
                }}
              />
              <span className="font-mono text-mono-sm text-pure-white w-10 text-right tabular-nums">
                {curHsl.s}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-mono text-mono-sm text-text-secondary w-8">L%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={curHsl.l}
                onChange={(e) => setActiveColor(hslToRgb(curHsl.h, curHsl.s, Number(e.target.value)), false)}
                className="chromatica-slider flex-1"
                style={{
                  background: `linear-gradient(90deg, #050505, ${pureHueHex}, #FFFFFF)`,
                  borderRadius: '9999px',
                  height: '6px',
                }}
              />
              <span className="font-mono text-mono-sm text-pure-white w-10 text-right tabular-nums">
                {curHsl.l}%
              </span>
            </div>
          </div>

          {/* CMYK Channels */}
          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-outline-subtle">
            <span className="font-label text-label-sm uppercase text-text-secondary">CMYK Separation (%)</span>
            <div className="grid grid-cols-4 gap-gutter-xs">
              <div className="p-gutter-xs rounded bg-deep-black/80 border border-outline-subtle text-center">
                <span className="font-label text-label-sm text-cyan block">C</span>
                <span className="font-mono text-mono-sm text-pure-white tabular-nums">{curCmyk.c}</span>
              </div>
              <div className="p-gutter-xs rounded bg-deep-black/80 border border-outline-subtle text-center">
                <span className="font-label text-label-sm text-magenta block">M</span>
                <span className="font-mono text-mono-sm text-pure-white tabular-nums">{curCmyk.m}</span>
              </div>
              <div className="p-gutter-xs rounded bg-deep-black/80 border border-outline-subtle text-center">
                <span className="font-label text-label-sm text-warning block">Y</span>
                <span className="font-mono text-mono-sm text-pure-white tabular-nums">{curCmyk.y}</span>
              </div>
              <div className="p-gutter-xs rounded bg-deep-black/80 border border-outline-subtle text-center">
                <span className="font-label text-label-sm text-text-secondary block">K</span>
                <span className="font-mono text-mono-sm text-pure-white tabular-nums">{curCmyk.k}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* CENTER — MIXING CANVAS & ADVANCED TOOLS */}
        <section className="lg:col-span-6 flex flex-col gap-gutter-xl">
          <div className="relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-lg">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-electric-violet/60 to-transparent" />

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md uppercase text-pure-white">
                Liquid Spectral Mixing Canvas
              </span>
              <div className="inline-flex p-gutter-xs rounded bg-deep-black/80 border border-outline-subtle gap-gutter-xs">
                {(['OKLCH', 'RGB', 'Lab'] as const).map((space) => (
                  <button
                    key={space}
                    type="button"
                    onClick={() => setMixSpace(space)}
                    className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase transition-colors ${
                      mixSpace === space ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-pure-white'
                    }`}
                  >
                    {space}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Liquid Color Blending Visualization */}
            <div className="relative rounded-lg bg-deep-black/90 border border-pure-white/10 p-gutter-xl overflow-hidden flex flex-col items-center justify-center min-h-[280px]">
              <div
                className="w-full h-24 rounded-full blur-2xl opacity-55 absolute top-1/2 -translate-y-1/2"
                style={{ background: `linear-gradient(90deg, ${hexA} 0%, ${mixedHex} 50%, ${hexB} 100%)` }}
              />

              <div className="relative z-10 w-full flex items-center justify-between gap-gutter-md">
                <button
                  type="button"
                  onClick={() => switchSource('A')}
                  className="flex flex-col items-center gap-gutter-xs group"
                >
                  <div
                    className={`w-16 h-16 rounded-full border transition-transform group-hover:scale-105 ${
                      activeSrc === 'A' ? 'border-cyan ring-2 ring-cyan/40' : 'border-pure-white/25'
                    }`}
                    style={{
                      background: `radial-gradient(circle at 30% 26%, #FFFFFF 0%, ${hexA} 52%, #090D18 100%)`,
                      boxShadow: `0 0 24px ${hexA}80`,
                    }}
                  />
                  <span className="px-gutter-sm py-0.5 rounded bg-deep-black/85 font-label text-label-sm uppercase text-pure-white">
                    Source A
                  </span>
                  <span className="px-gutter-sm py-0.5 rounded bg-deep-black/85 font-mono text-mono-sm text-cyan">
                    {hexA}
                  </span>
                </button>

                <div className="flex flex-col items-center gap-gutter-sm">
                  <div
                    className="w-32 h-32 rounded-full border border-pure-white/30 transition-all duration-150"
                    style={{
                      background: `radial-gradient(circle at 30% 26%, #FFFFFF 0%, ${mixedHex} 48%, #090D18 100%)`,
                      boxShadow: `0 0 52px ${mixedHex}A6`,
                    }}
                  />
                  <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/95 border border-pure-white/15 font-mono text-mono-sm text-cyan tabular-nums">
                    {100 - ratio}% A · {ratio}% B
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => switchSource('B')}
                  className="flex flex-col items-center gap-gutter-xs group"
                >
                  <div
                    className={`w-16 h-16 rounded-full border transition-transform group-hover:scale-105 ${
                      activeSrc === 'B' ? 'border-cyan ring-2 ring-cyan/40' : 'border-pure-white/25'
                    }`}
                    style={{
                      background: `radial-gradient(circle at 30% 26%, #FFFFFF 0%, ${hexB} 52%, #090D18 100%)`,
                      boxShadow: `0 0 24px ${hexB}80`,
                    }}
                  />
                  <span className="px-gutter-sm py-0.5 rounded bg-deep-black/85 font-label text-label-sm uppercase text-pure-white">
                    Source B
                  </span>
                  <span className="px-gutter-sm py-0.5 rounded bg-deep-black/85 font-mono text-mono-sm text-violet-80">
                    {hexB}
                  </span>
                </button>
              </div>
            </div>

            {/* Mixing Ratio Slider */}
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex justify-between">
                <span className="font-label text-label-sm uppercase text-text-secondary">
                  Mixing Ratio (Source A ↔ Source B)
                </span>
                <span className="font-mono text-mono-sm text-cyan tabular-nums">
                  {100 - ratio}% / {ratio}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={ratio}
                onChange={(e) => setRatio(Number(e.target.value))}
                className="chromatica-slider w-full"
                style={{
                  background: `linear-gradient(90deg, ${hexA} 0%, ${hexB} 100%)`,
                  borderRadius: '9999px',
                  height: '8px',
                }}
              />
            </div>

            {/* Before and After Comparison */}
            <div className="grid grid-cols-2 gap-gutter-xs rounded-md overflow-hidden border border-pure-white/10">
              <div
                className="p-gutter-md flex items-center justify-between"
                style={{ backgroundColor: `${hexA}44` }}
              >
                <span className="px-gutter-xs py-0.5 rounded bg-deep-black/75 font-label text-label-sm uppercase text-pure-white">
                  Before · Base
                </span>
                <span className="px-gutter-xs py-0.5 rounded bg-deep-black/75 font-mono text-mono-sm text-pure-white">
                  {hexA}
                </span>
              </div>
              <div
                className="p-gutter-md flex items-center justify-between"
                style={{ backgroundColor: `${mixedHex}66` }}
              >
                <span className="px-gutter-xs py-0.5 rounded bg-deep-black/75 font-label text-label-sm uppercase text-pure-white">
                  After · Mixed
                </span>
                <span className="px-gutter-xs py-0.5 rounded bg-deep-black/75 font-mono text-mono-sm text-pure-white">
                  {mixedHex}
                </span>
              </div>
            </div>
          </div>

          {/* ADVANCED TOOLS PANEL */}
          <div className="relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md uppercase text-pure-white">Advanced Optical Tools</span>
              <span className="font-mono text-mono-sm text-cyan tabular-nums">ΔE {matchDeltaE}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <div className="flex justify-between">
                  <span className="font-label text-label-sm uppercase text-text-secondary">Temp</span>
                  <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                    {6500 + tempAdj * 40}K
                  </span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  value={tempAdj}
                  onChange={(e) => setTempAdj(Number(e.target.value))}
                  className="chromatica-slider"
                  style={{
                    background: 'linear-gradient(90deg, #F97316, #F3F4F6, #22D3EE)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <div className="flex justify-between">
                  <span className="font-label text-label-sm uppercase text-text-secondary">Bright</span>
                  <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                    {brightAdj > 0 ? `+${brightAdj}` : brightAdj}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  value={brightAdj}
                  onChange={(e) => setBrightAdj(Number(e.target.value))}
                  className="chromatica-slider"
                  style={{
                    background: 'linear-gradient(90deg, #050505, #8B5CF6, #FFFFFF)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <div className="flex justify-between">
                  <span className="font-label text-label-sm uppercase text-text-secondary">Contrast</span>
                  <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                    {contrastAdj > 0 ? `+${contrastAdj}` : contrastAdj}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  value={contrastAdj}
                  onChange={(e) => setContrastAdj(Number(e.target.value))}
                  className="chromatica-slider"
                  style={{
                    background: 'linear-gradient(90deg, #434653, #22D3EE)',
                    borderRadius: '9999px',
                    height: '6px',
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg pt-gutter-sm border-t border-outline-subtle">
              <div>
                <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-sm">
                  Tints &amp; Shades
                </span>
                <div className="grid grid-cols-5 gap-gutter-xs h-10 rounded-sm overflow-hidden">
                  {tints.map((tHex, idx) => (
                    <button
                      key={`${tHex}-${idx}`}
                      type="button"
                      onClick={() => copyText(tHex, 'Tint')}
                      title={tHex}
                      style={{ backgroundColor: tHex }}
                      className="h-full hover:opacity-85 transition-opacity"
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-sm">
                  Harmony Suggestions
                </span>
                <div className="grid grid-cols-3 gap-gutter-xs h-10 rounded-sm overflow-hidden">
                  {harmonies.map((hNode) => (
                    <button
                      key={hNode.role}
                      type="button"
                      onClick={() => setActiveColor(hexToRgb(hNode.hex))}
                      title={`${hNode.name}: ${hNode.hex}`}
                      style={{ backgroundColor: hNode.hex }}
                      className="h-full hover:opacity-85 transition-opacity"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL — COLOR OUTPUT */}
        <aside className="lg:col-span-3 relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-lg">
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-magenta/50 to-transparent" />

          <div className="flex items-center justify-between">
            <span className="font-label text-label-md uppercase text-pure-white">Color Output</span>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-success/20 text-success border border-success/40 font-mono text-mono-sm tabular-nums">
              {contrastAgainstDark >= 7 ? 'AAA' : 'AA'} {contrastAgainstDark}:1
            </span>
          </div>

          {/* Final Generated Color Preview */}
          <div
            className="h-32 rounded-md border border-pure-white/20 p-gutter-md flex flex-col justify-between"
            style={{
              backgroundColor: mixedHex,
              boxShadow: `0 0 32px ${mixedHex}55`,
            }}
          >
            <span
              className={`font-label text-label-sm uppercase font-semibold ${
                isBrightBg ? 'text-deep-black' : 'text-pure-white'
              }`}
            >
              Mixed Specimen
            </span>
            <span
              className={`font-mono text-headline-md font-semibold tabular-nums ${
                isBrightBg ? 'text-deep-black' : 'text-pure-white'
              }`}
            >
              {mixedHex}
            </span>
          </div>

          {/* Color Values + Copy Buttons */}
          <div className="flex flex-col gap-gutter-sm">
            {[
              { label: 'HEX', val: mixedHex },
              { label: 'RGB', val: `${mixed.r}, ${mixed.g}, ${mixed.b}` },
              { label: 'HSL', val: `${mixedHsl.h}°, ${mixedHsl.s}%, ${mixedHsl.l}%` },
              { label: 'CMYK', val: `${mixedCmyk.c}, ${mixedCmyk.m}, ${mixedCmyk.y}, ${mixedCmyk.k}` },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle"
              >
                <div>
                  <span className="font-label text-label-sm text-text-muted block">{row.label}</span>
                  <span className="font-mono text-mono-sm text-pure-white tabular-nums">{row.val}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(row.val, row.label)}
                  className="px-gutter-sm py-gutter-xs rounded bg-surface-glass text-cyan hover:text-pure-white font-label text-label-sm uppercase"
                >
                  Copy
                </button>
              </div>
            ))}
          </div>

          {/* Output Actions */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-subtle">
            <button
              type="button"
              onClick={handleSaveToPalette}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-primary text-on-primary border border-electric-violet/50 shadow-[0_0_24px_rgba(139,92,246,0.35)] hover:bg-electric-violet transition-all"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                bookmark_add
              </span>
              <span className="font-label text-label-lg">Save to Palette</span>
            </button>
            <button
              type="button"
              onClick={handleAddToLibrary}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-surface-glass/75 text-on-surface border border-pure-white/15 hover:border-cyan/55 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                library_add
              </span>
              <span className="font-label text-label-md uppercase">Add to Color Library</span>
            </button>
            <button
              type="button"
              onClick={handleExportColorInfo}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-transparent text-text-secondary border border-outline-subtle hover:text-pure-white hover:border-pure-white/25 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                ios_share
              </span>
              <span className="font-label text-label-md uppercase">Export Color Info</span>
            </button>
          </div>
        </aside>
      </div>

      {/* BOTTOM — COLOR HISTORY & SAVED PALETTES */}
      <section className="relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)]">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
          <div className="flex items-center gap-gutter-lg">
            <span className="font-label text-label-md uppercase text-pure-white">
              Color History &amp; Saved Palettes
            </span>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-glass border border-pure-white/12 text-text-secondary hover:text-pure-white"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  undo
                </span>
                <span className="font-label text-label-sm uppercase">Undo</span>
              </button>
              <button
                type="button"
                onClick={handleRedo}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-glass border border-pure-white/12 text-text-secondary hover:text-pure-white"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  redo
                </span>
                <span className="font-label text-label-sm uppercase">Redo</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
          <div>
            <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-sm">
              Recent Colors
            </span>
            <div className="flex flex-wrap gap-gutter-sm">
              {recentColors.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setActiveColor(hexToRgb(hex))}
                  className="w-10 h-10 rounded border border-pure-white/20 hover:scale-105 transition-transform"
                  style={{ backgroundColor: hex }}
                  title={`Load ${hex} into Source ${activeSrc}`}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-sm">
              Saved Palettes
            </span>
            <div className="flex flex-col gap-gutter-sm">
              {savedPalettes.slice(0, 2).map((pal) => (
                <div
                  key={pal.id}
                  className="flex items-center justify-between p-gutter-xs rounded bg-deep-black/70 border border-outline-subtle"
                >
                  <span className="font-body text-body-md text-pure-white px-gutter-xs truncate">
                    {pal.name}
                  </span>
                  <div className="flex gap-1 shrink-0">
                    {pal.colors.slice(0, 3).map((c, idx) => (
                      <span
                        key={`${c}-${idx}`}
                        className="w-5 h-5 rounded-sm border border-pure-white/15"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-sm">
              Pinned Comparison
            </span>
            <div className="grid grid-cols-2 gap-gutter-xs h-10 rounded overflow-hidden border border-pure-white/15">
              <div className="flex items-center justify-center" style={{ backgroundColor: hexA }}>
                <span className="px-gutter-sm py-0.5 rounded bg-deep-black/85 font-mono text-mono-sm text-pure-white">
                  {hexA}
                </span>
              </div>
              <div className="flex items-center justify-center" style={{ backgroundColor: mixedHex }}>
                <span className="px-gutter-sm py-0.5 rounded bg-deep-black/85 font-mono text-mono-sm text-pure-white">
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
