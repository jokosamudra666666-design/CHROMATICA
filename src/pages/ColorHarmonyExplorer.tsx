import React, { useState, useMemo, useRef, useEffect } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useChromatica } from '../context/ChromaticaContext';
import { STITCH_IMAGES } from '../data/chromaticaData';
import {
  HarmonyMode,
  clamp,
  deltaE,
  generateHarmonyNodes,
  generateTintsAndShades,
  getContrastRatio,
  getTemperatureLabel,
  hexToRgb,
  hslToRgb,
  rgbToCmyk,
  rgbToHex,
} from '../utils/colorScience';

const HARMONY_MODES: HarmonyMode[] = [
  'Complementary',
  'Analogous',
  'Triadic',
  'Split Complementary',
  'Tetradic',
  'Square',
  'Monochromatic',
];

export const ColorHarmonyExplorer: React.FC = () => {
  const { addPalette, savedPalettes, showToast } = useChromatica();

  const [hue, setHue] = useState(258);
  const [saturation, setSaturation] = useState(90);
  const [brightness, setBrightness] = useState(66);
  const [mode, setMode] = useState<HarmonyMode>('Triadic');

  // 3D Orbit & View State
  const [viewMode, setViewMode] = useState<'3d-live' | 'render'>('3d-live');
  const [yaw, setYaw] = useState(0.6);
  const [pitch, setPitch] = useState(0.32);
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [panActive, setPanActive] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  const rgb = useMemo(() => hslToRgb(hue, saturation, brightness), [hue, saturation, brightness]);
  const hex = useMemo(() => rgbToHex(rgb), [rgb]);
  const cmyk = useMemo(() => rgbToCmyk(rgb.r, rgb.g, rgb.b), [rgb]);
  const tempLabel = useMemo(() => getTemperatureLabel(rgb), [rgb]);

  const harmonyNodes = useMemo(
    () => generateHarmonyNodes(hue, saturation, brightness, mode),
    [hue, saturation, brightness, mode]
  );

  const tints = useMemo(() => generateTintsAndShades(hex), [hex]);
  const complementHex = useMemo(
    () => rgbToHex(hslToRgb((hue + 180) % 360, saturation, brightness)),
    [hue, saturation, brightness]
  );
  const splitCompHex = useMemo(
    () => rgbToHex(hslToRgb((hue + 150) % 360, saturation, brightness)),
    [hue, saturation, brightness]
  );
  const similarHexes = useMemo(
    () => [
      rgbToHex(hslToRgb((hue - 14 + 360) % 360, saturation, Math.max(25, brightness - 10))),
      rgbToHex(hslToRgb((hue + 12) % 360, Math.max(40, saturation - 15), Math.min(82, brightness + 10))),
      rgbToHex(hslToRgb((hue - 6 + 360) % 360, saturation, Math.max(20, brightness - 16))),
      rgbToHex(hslToRgb((hue + 22) % 360, Math.max(45, saturation - 10), Math.min(84, brightness + 8))),
    ],
    [hue, saturation, brightness]
  );

  const darkContrast = useMemo(() => getContrastRatio(hex, '#050505'), [hex]);
  const lightContrast = useMemo(() => getContrastRatio(hex, '#F3F4F6'), [hex]);
  const compDeltaE = useMemo(() => deltaE(rgb, hexToRgb(complementHex)), [rgb, complementHex]);

  // SVG Harmony Polygon coordinates on a 240x240 wheel (radius 96)
  const wheelVertices = useMemo(() => {
    const cx = 120;
    const cy = 120;
    const r = 96;
    const uniqueAngles = Array.from(new Set(harmonyNodes.map((n) => (hue + n.angleOffset) % 360)));
    return uniqueAngles.map((ang, i) => {
      const rad = ((ang - 90) * Math.PI) / 180;
      return {
        x: Math.round(cx + r * Math.cos(rad)),
        y: Math.round(cy + r * Math.sin(rad)),
        hex: harmonyNodes[i]?.hex ?? hex,
      };
    });
  }, [harmonyNodes, hue, hex]);

  // Interactive 3D Chromatic Sphere Canvas Renderer
  useEffect(() => {
    if (viewMode !== '3d-live') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2 + panOffset.x;
    const cy = h / 2 + panOffset.y;
    const radius = Math.min(w, h) * 0.34 * zoom;

    // Subtle ambient darkroom glow
    const bgGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.45);
    bgGlow.addColorStop(0, `${hex}38`);
    bgGlow.addColorStop(0.55, 'rgba(34, 211, 238, 0.08)');
    bgGlow.addColorStop(1, 'rgba(5, 5, 5, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, w, h);

    const project = (x: number, y: number, z: number) => {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;

      const perspective = 3.2 / (3.2 - z2);
      return {
        sx: cx + x1 * radius * perspective,
        sy: cy - y2 * radius * perspective,
        z: z2,
        scale: perspective,
      };
    };

    // Draw meridian wireframe rings
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let ring = -1; ring <= 1; ring += 1) {
      ctx.beginPath();
      const yLat = ring * 0.5;
      const rLat = Math.sqrt(1 - yLat * yLat);
      for (let step = 0; step <= 48; step++) {
        const a = (step / 48) * Math.PI * 2;
        const p = project(Math.cos(a) * rLat, yLat, Math.sin(a) * rLat);
        if (step === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
    }

    // Generate 3D spectral particle lattice
    const particles: { x: number; y: number; z: number; color: string; r: number }[] = [];
    for (let latIdx = -3; latIdx <= 3; latIdx++) {
      const phi = (latIdx / 4) * (Math.PI / 2);
      const l = clamp(Math.round(50 + (latIdx / 3) * 38), 12, 92);
      const count = 16 - Math.abs(latIdx) * 2;
      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2;
        const hDeg = Math.round((i / count) * 360);
        const pRgb = hslToRgb(hDeg, 88, l);
        particles.push({
          x: Math.cos(phi) * Math.cos(theta),
          y: Math.sin(phi),
          z: Math.cos(phi) * Math.sin(theta),
          color: rgbToHex(pRgb),
          r: 3.2,
        });
      }
    }

    // Add active harmony satellite nodes
    const activeNodes3d = harmonyNodes.map((node, idx) => {
      const aRad = (((hue + node.angleOffset) % 360) * Math.PI) / 180;
      const elev = ((brightness - 50) / 50) * 0.75;
      const satR = (saturation / 100) * Math.sqrt(Math.max(0.15, 1 - elev * elev));
      return {
        x: satR * Math.cos(aRad),
        y: elev,
        z: satR * Math.sin(aRad),
        color: node.hex,
        isPrimary: idx === 0,
      };
    });

    const projectedParticles = particles
      .map((pt) => ({ ...pt, ...project(pt.x, pt.y, pt.z) }))
      .sort((a, b) => a.z - b.z);

    projectedParticles.forEach((pt) => {
      const alpha = clamp(0.25 + (pt.z + 1) * 0.35, 0.15, 0.95);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, pt.r * pt.scale, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Draw harmony connector lines in 3D space
    const projNodes = activeNodes3d.map((n) => ({ ...n, ...project(n.x, n.y, n.z) }));
    if (projNodes.length > 1) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      projNodes.forEach((n, idx) => {
        if (idx === 0) ctx.moveTo(n.sx, n.sy);
        else ctx.lineTo(n.sx, n.sy);
      });
      ctx.closePath();
      ctx.stroke();
    }

    // Draw glowing harmony satellite spheres
    projNodes.forEach((n) => {
      const rad = (n.isPrimary ? 11 : 7) * n.scale;
      ctx.shadowColor = n.color;
      ctx.shadowBlur = n.isPrimary ? 18 : 10;
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.sx, n.sy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = n.isPrimary ? 2.2 : 1.5;
      ctx.stroke();
    });
  }, [viewMode, yaw, pitch, zoom, panOffset, hue, saturation, brightness, hex, harmonyNodes]);

  const handleRandomDiscovery = () => {
    const nextH = Math.floor(Math.random() * 360);
    const nextS = 68 + Math.floor(Math.random() * 28);
    const nextL = 48 + Math.floor(Math.random() * 24);
    setHue(nextH);
    setSaturation(nextS);
    setBrightness(nextL);
    showToast('Discovered new chromatic harmony');
  };

  const handleSaveHarmony = () => {
    addPalette({
      name: `${mode} ${hex}`,
      harmony: mode,
      description: `${mode} harmony anchored at ${hex} (Hue ${hue}°).`,
      wcagRatio: `${darkContrast}:1`,
      colors: harmonyNodes.map((n) => n.hex),
    });
    showToast(`Saved ${mode} harmony to Palette Library`);
  };

  const handleExportPalette = () => {
    const data = {
      name: `${mode} ${hex}`,
      harmony: mode,
      anchor: { hex, hue, saturation, brightness, cmyk },
      swatches: harmonyNodes,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chromatica-harmony-${hex.slice(1)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported harmony palette JSON');
  };

  const copyHex = (val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    showToast(`Copied ${val}`);
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg md:px-gutter-xl py-gutter-lg flex flex-col gap-gutter-xl">
      {/* HERO / STUDIO HEADER */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 px-panel-pad py-gutter-md shadow-[0_18px_45px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.1)]">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-label text-label-sm uppercase text-cyan">CHROMATIC SCIENCE &amp; GEOMETRY</span>
            <span className="px-gutter-sm py-0.5 rounded-full bg-electric-violet/20 border border-electric-violet/35 font-mono text-mono-sm text-violet-80">
              Interactive 3D Gamut Explorer
            </span>
          </div>
          <h1 className="font-headline text-headline-md md:text-headline-lg text-pure-white text-balance">
            Color Harmony &amp; <span className="font-editorial italic font-normal text-cyan">3D Color Explorer</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleRandomDiscovery}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-glass border border-pure-white/15 text-pure-white hover:border-cyan transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-cyan" aria-hidden="true">
              shuffle
            </span>
            <span className="font-label text-label-sm uppercase">Random Discovery</span>
          </button>
          <button
            type="button"
            onClick={handleSaveHarmony}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded text-on-primary shadow-[0_0_20px_rgba(139,92,246,0.35)] hover:brightness-110 transition-all"
            style={{ background: 'linear-gradient(135deg, #6D3BD7 0%, #B4136D 100%)' }}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              bookmark_add
            </span>
            <span className="font-label text-label-sm uppercase">Save Harmony</span>
          </button>
        </div>
      </section>

      {/* TOP LABORATORY GRID */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* LEFT: COLOR HARMONY WORKSPACE */}
        <div className="lg:col-span-5 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md uppercase text-pure-white">Color Harmony Wheel</span>
            <span className="font-mono text-mono-sm text-cyan">Primary · Secondary · Tertiary</span>
          </div>

          <div className="relative mx-auto w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
            <div
              className="w-full h-full rounded-full p-3 shadow-[0_0_40px_rgba(139,92,246,0.22)]"
              style={{
                background:
                  'conic-gradient(from 0deg, #EC4899, #F97316, #FBBF24, #10B981, #22D3EE, #3B82F6, #8B5CF6, #EC4899)',
              }}
            >
              <div className="w-full h-full rounded-full bg-deep-black/90 border border-pure-white/15 relative flex items-center justify-center">
                <svg viewBox="0 0 240 240" className="w-full h-full" aria-label="Interactive color harmony geometry">
                  <circle
                    cx="120"
                    cy="120"
                    r="96"
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                  <circle cx="120" cy="120" r="64" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                  {wheelVertices.length >= 2 && (
                    <polygon
                      points={wheelVertices.map((v) => `${v.x},${v.y}`).join(' ')}
                      fill="rgba(139,92,246,0.12)"
                      stroke="#22D3EE"
                      strokeWidth="1.8"
                    />
                  )}
                  {wheelVertices.map((v, i) => (
                    <circle
                      key={`${v.x}-${v.y}-${i}`}
                      cx={v.x}
                      cy={v.y}
                      r={i === 0 ? 9 : 7.5}
                      fill={v.hex}
                      stroke="#FFFFFF"
                      strokeWidth={i === 0 ? 2.5 : 2}
                    />
                  ))}
                </svg>

                <div
                  className="absolute w-20 h-20 rounded-full border-2 border-pure-white/30 flex flex-col items-center justify-center text-center"
                  style={{
                    background: `radial-gradient(circle at 35% 30%, ${hex}, #090D18 90%)`,
                    boxShadow: `0 0 24px ${hex}77`,
                  }}
                >
                  <span className="font-mono text-mono-sm text-pure-white font-semibold">{hex}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Hue, Saturation, Brightness Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <div className="flex justify-between font-label text-label-sm uppercase text-text-secondary">
                <span>Hue</span>
                <span className="font-mono text-mono-sm text-cyan tabular-nums">{hue}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={hue}
                onChange={(e) => setHue(Number(e.target.value))}
                className="chromatica-slider"
                style={{
                  background: 'linear-gradient(90deg, #EC4899, #F59E0B, #10B981, #22D3EE, #8B5CF6, #EC4899)',
                  borderRadius: '9999px',
                  height: '6px',
                }}
              />
            </label>
            <label className="flex flex-col gap-1">
              <div className="flex justify-between font-label text-label-sm uppercase text-text-secondary">
                <span>Saturation</span>
                <span className="font-mono text-mono-sm text-pure-white tabular-nums">{saturation}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={saturation}
                onChange={(e) => setSaturation(Number(e.target.value))}
                className="chromatica-slider"
                style={{
                  background: `linear-gradient(90deg, #434653, ${hex})`,
                  borderRadius: '9999px',
                  height: '6px',
                }}
              />
            </label>
            <label className="flex flex-col gap-1">
              <div className="flex justify-between font-label text-label-sm uppercase text-text-secondary">
                <span>Brightness</span>
                <span className="font-mono text-mono-sm text-pure-white tabular-nums">{brightness}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={92}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="chromatica-slider"
                style={{
                  background: 'linear-gradient(90deg, #050505, #FFFFFF)',
                  borderRadius: '9999px',
                  height: '6px',
                }}
              />
            </label>
          </div>

          {/* HARMONY GENERATOR MODES */}
          <div className="pt-gutter-md border-t border-pure-white/10 flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm uppercase text-text-secondary">Harmony Generator Mode</span>
            <div className="flex flex-wrap gap-gutter-xs">
              {HARMONY_MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`px-gutter-sm py-1.5 rounded-sm font-label text-label-sm uppercase border transition-colors ${
                    mode === m
                      ? 'bg-primary text-on-primary border-electric-violet'
                      : 'bg-surface-glass border-pure-white/10 text-text-secondary hover:text-pure-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER: 3D COLOR EXPLORER */}
        <div className="lg:col-span-4 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md uppercase text-pure-white">3D Color Explorer</span>
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === '3d-live' ? 'render' : '3d-live'))}
              className="px-gutter-sm py-0.5 rounded-full bg-cyan/15 border border-cyan/35 font-mono text-mono-sm text-cyan hover:bg-cyan/25 transition-colors"
            >
              {viewMode === '3d-live' ? 'Live 3D Sphere' : 'Studio Render'}
            </button>
          </div>

          {/* 3D Visualization Stage */}
          <div
            onPointerDown={(e) => {
              dragRef.current = { active: true, x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.x;
              const dy = e.clientY - dragRef.current.y;
              dragRef.current = { active: true, x: e.clientX, y: e.clientY };
              if (panActive) {
                setPanOffset((p) => ({ x: p.x + dx, y: p.y + dy }));
              } else {
                setYaw((prev) => prev + dx * 0.01);
                setPitch((prev) => Math.max(-1.2, Math.min(1.2, prev + dy * 0.01)));
              }
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
            }}
            className="relative rounded-lg overflow-hidden border border-pure-white/15 bg-deep-black aspect-[4/3] cursor-grab active:cursor-grabbing select-none"
          >
            {viewMode === '3d-live' ? (
              <canvas ref={canvasRef} width={520} height={390} className="w-full h-full block" />
            ) : (
              <SafeImage
                src={STITCH_IMAGES.colorSphere3d}
                alt="3D scientific color sphere with floating chromatic particles"
                className="w-full h-full object-cover transition-transform duration-300"
                style={{
                  transform: `scale(${zoom}) rotate(${Math.round(yaw * 20)}deg) translate(${panOffset.x}px, ${panOffset.y}px)`,
                }}
              />
            )}

            <div className="pointer-events-none absolute top-gutter-sm left-gutter-sm px-gutter-sm py-1 rounded bg-deep-black/80 backdrop-blur-md border border-pure-white/15 font-mono text-mono-sm text-cyan tabular-nums">
              X: {hue}° · Y: {saturation}% · Z: {brightness}%
            </div>

            <div className="absolute bottom-gutter-sm inset-x-gutter-sm flex items-center justify-between gap-gutter-xs">
              <span className="px-gutter-sm py-1 rounded bg-deep-black/80 backdrop-blur-md border border-pure-white/15 font-label text-label-sm uppercase text-pure-white">
                {viewMode === '3d-live' ? 'Drag to Orbit 3D' : 'Studio 3D Spectrum'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setYaw((y) => y + 0.45)}
                  aria-label="Rotate 3D sphere"
                  className="p-1.5 rounded bg-deep-black/80 border border-pure-white/15 text-pure-white hover:border-cyan"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    3d_rotation
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                  aria-label="Zoom in 3D view"
                  className="p-1.5 rounded bg-deep-black/80 border border-pure-white/15 text-pure-white hover:border-cyan"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    zoom_in
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out 3D view"
                  className="p-1.5 rounded bg-deep-black/80 border border-pure-white/15 text-pure-white hover:border-cyan"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    zoom_out
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPanActive((p) => !p)}
                  aria-label="Pan 3D view"
                  className={`p-1.5 rounded border ${
                    panActive
                      ? 'bg-primary text-pure-white border-cyan'
                      : 'bg-deep-black/80 border-pure-white/15 text-pure-white hover:border-cyan'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    pan_tool
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 3D Dimension Controls */}
          <div className="rounded-md bg-surface-glass/55 border border-pure-white/10 p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm uppercase text-text-secondary">Spatial Color Axes</span>
              <button
                type="button"
                onClick={() => {
                  setYaw(0.6);
                  setPitch(0.32);
                  setZoom(1);
                  setPanOffset({ x: 0, y: 0 });
                }}
                className="font-mono text-mono-sm text-cyan hover:underline"
              >
                Reset Camera
              </button>
            </div>
            <div className="grid grid-cols-3 gap-gutter-xs text-center">
              <div className="p-gutter-xs rounded bg-deep-black/70 border border-pure-white/10">
                <span className="block font-label text-label-sm uppercase text-text-muted">Azimuth</span>
                <span className="font-mono text-mono-sm text-cyan tabular-nums">{hue}.0°</span>
              </div>
              <div className="p-gutter-xs rounded bg-deep-black/70 border border-pure-white/10">
                <span className="block font-label text-label-sm uppercase text-text-muted">Radius</span>
                <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                  {(saturation / 100).toFixed(2)}
                </span>
              </div>
              <div className="p-gutter-xs rounded bg-deep-black/70 border border-pure-white/10">
                <span className="block font-label text-label-sm uppercase text-text-muted">Elevation</span>
                <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                  +{(brightness / 100).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: COLOR DETAIL PANEL */}
        <div className="lg:col-span-3 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <span className="font-label text-label-md uppercase text-pure-white">Color Detail Panel</span>

          <div
            className="rounded-md p-gutter-md border border-pure-white/15 flex items-center justify-between"
            style={{ background: `linear-gradient(135deg, #090D18 0%, ${hex} 100%)` }}
          >
            <div>
              <span className="font-label text-label-sm uppercase text-pure-white/85 block">Active Specimen</span>
              <span className="font-mono text-mono-md text-pure-white font-semibold tabular-nums">{hex}</span>
            </div>
            <button
              type="button"
              onClick={() => copyHex(hex)}
              className="px-gutter-sm py-1 rounded bg-deep-black/75 border border-pure-white/20 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
            >
              Copy
            </button>
          </div>

          <div className="grid grid-cols-2 gap-gutter-xs font-mono text-mono-sm tabular-nums">
            <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
              <span className="block font-label text-label-sm uppercase text-text-muted">RGB</span>
              <span className="text-pure-white">
                {rgb.r}, {rgb.g}, {rgb.b}
              </span>
            </div>
            <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
              <span className="block font-label text-label-sm uppercase text-text-muted">HSL</span>
              <span className="text-pure-white">
                {hue}°, {saturation}%, {brightness}%
              </span>
            </div>
            <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
              <span className="block font-label text-label-sm uppercase text-text-muted">CMYK</span>
              <span className="text-pure-white">
                {cmyk.c}, {cmyk.m}, {cmyk.y}, {cmyk.k}
              </span>
            </div>
            <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
              <span className="block font-label text-label-sm uppercase text-text-muted">Temp</span>
              <span className="text-cyan">{tempLabel}</span>
            </div>
            <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
              <span className="block font-label text-label-sm uppercase text-text-muted">Brightness</span>
              <span className="text-pure-white">{brightness}%</span>
            </div>
            <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
              <span className="block font-label text-label-sm uppercase text-text-muted">Saturation</span>
              <span className="text-pure-white">{saturation}%</span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-text-secondary">Complementary Colors</span>
            <div className="grid grid-cols-2 gap-gutter-xs">
              {[complementHex, splitCompHex].map((cHex) => (
                <button
                  key={cHex}
                  type="button"
                  onClick={() => copyHex(cHex)}
                  className="flex items-center gap-gutter-xs p-1.5 rounded bg-surface-glass/50 border border-pure-white/10 hover:border-cyan/50 text-left"
                >
                  <span className="w-5 h-5 rounded shrink-0" style={{ backgroundColor: cHex }} />
                  <span className="font-mono text-mono-sm text-pure-white">{cHex}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-text-secondary">Similar Colors</span>
            <div className="grid grid-cols-4 gap-gutter-xs">
              {similarHexes.map((sHex) => (
                <button
                  key={sHex}
                  type="button"
                  onClick={() => copyHex(sHex)}
                  className="h-6 rounded border border-pure-white/15 hover:scale-105 transition-transform"
                  style={{ backgroundColor: sHex }}
                  title={sHex}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PALETTE COMPOSITION & COLOR ACCESSIBILITY */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <div className="lg:col-span-7 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <span className="font-label text-label-md uppercase text-pure-white block">Palette Composition</span>
              <span className="font-mono text-mono-sm text-cyan">
                {mode} Harmony · {harmonyNodes.length} Roles
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={handleSaveHarmony}
                className="px-gutter-sm py-1.5 rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
              >
                Save Palette
              </button>
              <button
                type="button"
                onClick={handleExportPalette}
                className="px-gutter-sm py-1.5 rounded bg-cyan/15 border border-cyan/40 font-label text-label-sm uppercase text-cyan hover:bg-cyan/25"
              >
                Export Palette
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
            {harmonyNodes.map((node) => (
              <div
                key={node.role}
                className="rounded-md overflow-hidden bg-surface-glass/60 border border-pure-white/12 flex flex-col"
              >
                <div className="h-24" style={{ backgroundColor: node.hex }} />
                <div className="p-gutter-sm flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase text-cyan">{node.role}</span>
                  <span className="font-title text-title-md text-pure-white truncate">{node.name}</span>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-mono-sm text-text-secondary">{node.hex}</span>
                    <button
                      type="button"
                      onClick={() => copyHex(node.hex)}
                      className="text-text-secondary hover:text-pure-white"
                      aria-label={`Copy ${node.hex}`}
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        content_copy
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md uppercase text-pure-white">Color Accessibility (WCAG)</span>
            <span className="px-gutter-sm py-0.5 rounded-full bg-success/20 border border-success/40 font-mono text-mono-sm text-success tabular-nums">
              {darkContrast}:1 {darkContrast >= 7 ? 'AAA' : darkContrast >= 4.5 ? 'AA' : 'Large'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm flex-1">
            <div className="rounded-md p-gutter-md bg-deep-black border border-pure-white/15 flex flex-col justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-label-sm uppercase text-cyan">Dark Surface</span>
                <p className="font-title text-title-md mt-1" style={{ color: hex }}>
                  Chromatic Specimen
                </p>
                <p className="font-body text-body-md text-light-gray">High-legibility darkroom contrast.</p>
              </div>
              <div className="flex items-center justify-between pt-gutter-xs border-t border-pure-white/10">
                <span className="font-mono text-mono-sm text-success tabular-nums">{darkContrast}:1</span>
                <span className="font-label text-label-sm uppercase text-success">
                  {darkContrast >= 7 ? 'AAA Pass' : darkContrast >= 4.5 ? 'AA Pass' : 'AA Large'}
                </span>
              </div>
            </div>

            <div className="rounded-md p-gutter-md bg-light-gray border border-pure-white/20 flex flex-col justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-label-sm uppercase text-violet-20">Light Surface</span>
                <p className="font-title text-title-md mt-1" style={{ color: hex }}>
                  Chromatic Specimen
                </p>
                <p className="font-body text-body-md text-dark-navy">Editorial print contrast check.</p>
              </div>
              <div className="flex items-center justify-between pt-gutter-xs border-t border-deep-black/15">
                <span className="font-mono text-mono-sm text-violet-20 tabular-nums">{lightContrast}:1</span>
                <span className="font-label text-label-sm uppercase text-violet-20">
                  {lightContrast >= 7 ? 'AAA Pass' : lightContrast >= 4.5 ? 'AA Pass' : 'Low Contrast'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COLOR EXPLORATION TOOLS & SAVED EXPLORATIONS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-8 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <span className="font-label text-label-md uppercase text-pure-white">Color Exploration Tools</span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm uppercase text-cyan">Gradient Generator</span>
                <span className="font-mono text-mono-sm text-text-muted">135° Linear</span>
              </div>
              <div
                className="h-10 rounded border border-pure-white/15"
                style={{
                  background: `linear-gradient(135deg, ${harmonyNodes[0]?.hex ?? hex} 0%, ${
                    harmonyNodes[1]?.hex ?? '#22D3EE'
                  } 55%, ${harmonyNodes[2]?.hex ?? '#EC4899'} 100%)`,
                }}
              />
            </div>

            <div className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm uppercase text-cyan">Tint &amp; Shade Explorer</span>
                <span className="font-mono text-mono-sm text-text-muted">5-Step Ramp</span>
              </div>
              <div className="grid grid-cols-5 h-10 rounded overflow-hidden border border-pure-white/15">
                {tints.map((tHex, idx) => (
                  <span key={`${tHex}-${idx}`} style={{ backgroundColor: tHex }} title={tHex} />
                ))}
              </div>
            </div>

            <div className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-cyan">Temperature Comparison</span>
              <div className="grid grid-cols-2 gap-gutter-xs">
                <div className="p-gutter-xs rounded bg-deep-black/70 border border-pure-white/10 flex items-center gap-gutter-xs">
                  <span className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: '#F97316' }} />
                  <span className="font-mono text-mono-sm text-pure-white">Warm 3200K</span>
                </div>
                <div className="p-gutter-xs rounded bg-deep-black/70 border border-pure-white/10 flex items-center gap-gutter-xs">
                  <span className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: '#22D3EE' }} />
                  <span className="font-mono text-mono-sm text-pure-white">Cool 7400K</span>
                </div>
              </div>
            </div>

            <div className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-cyan">Relationship &amp; Comparison</span>
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-body text-body-md text-pure-white">Delta-E Distance</span>
                <span className="font-mono text-mono-sm text-cyan tabular-nums">ΔE {compDeltaE} · Distinct</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <span className="font-label text-label-md uppercase text-pure-white">Saved Explorations</span>
          <div className="flex flex-col gap-gutter-sm">
            {savedPalettes.slice(0, 3).map((pal) => (
              <div
                key={pal.id}
                className="p-gutter-sm rounded-md bg-surface-glass/55 border border-pure-white/10 flex items-center justify-between gap-gutter-sm"
              >
                <div className="min-w-0">
                  <p className="font-title text-title-md text-pure-white truncate">{pal.name}</p>
                  <p className="font-mono text-mono-sm text-text-muted">{pal.harmony}</p>
                </div>
                <div className="flex -space-x-1 shrink-0">
                  {pal.colors.slice(0, 3).map((c, idx) => (
                    <span
                      key={`${c}-${idx}`}
                      className="w-5 h-5 rounded-full border border-deep-black"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};
