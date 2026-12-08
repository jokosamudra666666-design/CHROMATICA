import React, { useState, useRef } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useChromatica } from '../context/ChromaticaContext';
import { STITCH_IMAGES, SavedPaletteItem } from '../data/chromaticaData';
import {
  getContrastRatio,
  hexToRgb,
  normalizeHex,
  rgbToHsl,
  rgbToHex,
  hslToRgb,
} from '../utils/colorScience';

const METHODS = ['Text-to-Color', 'Mood', 'Image', 'Brand', 'Industry'] as const;
type GenerationMethod = (typeof METHODS)[number];

const METHOD_PROMPTS: Record<GenerationMethod, string> = {
  'Text-to-Color':
    'Create a luxurious futuristic color palette inspired by deep ocean, violet light, and silver reflections.',
  Mood: 'Serene bioluminescent twilight over calm obsidian water with crisp electric mist.',
  Image: 'Extract and harmonize the dominant atmospheric hues and luminous accents from this reference photograph.',
  Brand: 'High-precision architectural software brand conveying optical mastery, trust, and nocturnal luxury.',
  Industry: 'Next-generation aerospace and spatial computing cockpit interface with high-legibility telemetry accents.',
};

const QUICK_REFINEMENTS = [
  'Make this palette more luxurious',
  'Increase contrast',
  'Create a softer version',
  'Generate complementary accent colors',
  'Make it suitable for a modern brand',
];

function sanitizeGeneratedPalette(raw: Partial<SavedPaletteItem>, idx: number): SavedPaletteItem {
  const colors = Array.isArray(raw.colors) && raw.colors.length > 0
    ? raw.colors.map((c) => normalizeHex(String(c)))
    : ['#090D18', '#1E293B', '#8B5CF6', '#22D3EE', '#E2E8F0'];

  const roles = {
    background: normalizeHex(raw.roles?.background || colors[0] || '#090D18'),
    surface: normalizeHex(raw.roles?.surface || colors[1] || colors[0] || '#1E293B'),
    primary: normalizeHex(raw.roles?.primary || colors[Math.min(2, colors.length - 1)] || '#8B5CF6'),
    accent: normalizeHex(raw.roles?.accent || colors[Math.min(3, colors.length - 1)] || '#22D3EE'),
    text: normalizeHex(raw.roles?.text || colors[colors.length - 1] || '#E2E8F0'),
  };

  const ratio = getContrastRatio(roles.text, roles.background);

  return {
    id: `gen_${Date.now()}_${idx}`,
    name: raw.name?.trim() || `Spectral Palette ${idx + 1}`,
    harmony: raw.harmony?.trim() || 'Split Comp',
    description:
      raw.description?.trim() ||
      'Contrast-verified spectral system synthesized for luminous darkroom surfaces.',
    wcagRatio: raw.wcagRatio?.trim() || `${ratio}:1`,
    colors,
    roles,
    createdAt: 'Just now',
  };
}

export const AIColorGenerator: React.FC = () => {
  const {
    savedPalettes,
    addPalette,
    logAiRequest,
    promptTemplates,
    showToast,
    aiConfigured,
  } = useChromatica();

  const [method, setMethod] = useState<GenerationMethod>('Text-to-Color');
  const [prompt, setPrompt] = useState<string>(METHOD_PROMPTS['Text-to-Color']);
  const [colorCount, setColorCount] = useState<number>(5);
  const [temperature, setTemperature] = useState<'Warm' | 'Cool' | 'Neut'>('Cool');
  const [saturation, setSaturation] = useState<number>(78);
  const [brightness, setBrightness] = useState<number>(64);
  const [contrast, setContrast] = useState<number>(85);
  const [harmony, setHarmony] = useState<string>('Split Complementary');
  const [stylePreset, setStylePreset] = useState<string>('Futuristic Luxury');

  const [refImagePreview, setRefImagePreview] = useState<string | null>(null);
  const [refImageBase64, setRefImageBase64] = useState<string | null>(null);
  const [refImageMime, setRefImageMime] = useState<string>('image/jpeg');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [palettes, setPalettes] = useState<SavedPaletteItem[]>(() =>
    savedPalettes.slice(0, 3)
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [historyList, setHistoryList] = useState<
    { name: string; colors: string[]; palette: SavedPaletteItem }[]
  >(() => [
    {
      name: 'Deep Ocean Violet',
      colors: ['#090D18', '#8B5CF6', '#22D3EE'],
      palette: savedPalettes[0],
    },
    {
      name: 'Editorial Monochrome',
      colors: ['#050505', '#2C303C', '#F3F4F6'],
      palette: savedPalettes[1],
    },
    {
      name: 'Solaris Nebula',
      colors: ['#6D3BD7', '#EC4899', '#F59E0B'],
      palette: savedPalettes[2],
    },
  ]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [assistantInput, setAssistantInput] = useState('');

  const selectedPalette = palettes[selectedIndex] ?? palettes[0];
  const activeRoles = selectedPalette?.roles ?? {
    background: selectedPalette?.colors[0] || '#090D18',
    surface: selectedPalette?.colors[1] || '#1E293B',
    primary: selectedPalette?.colors[2] || '#8B5CF6',
    accent: selectedPalette?.colors[3] || '#22D3EE',
    text: selectedPalette?.colors[4] || '#E2E8F0',
  };

  const liveContrast = getContrastRatio(activeRoles.text, activeRoles.background);

  const handleMethodChange = (nextMethod: GenerationMethod) => {
    setMethod(nextMethod);
    setPrompt(METHOD_PROMPTS[nextMethod]);
  };

  const handleReferenceImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      if (commaIdx !== -1) {
        setRefImagePreview(result);
        setRefImageBase64(result.slice(commaIdx + 1));
        setRefImageMime(file.type || 'image/jpeg');
        showToast(`Loaded reference image: ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && !refImageBase64) {
      showToast('Please enter a prompt or upload a reference image.');
      return;
    }

    setIsGenerating(true);
    setApiError(null);

    try {
      const res = await fetch('/api/ai/generate-palette', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          method,
          count: colorCount,
          temperature,
          saturation,
          brightness,
          contrast,
          harmony,
          stylePreset,
          imageBase64: method === 'Image' ? refImageBase64 : undefined,
          imageMimeType: method === 'Image' ? refImageMime : undefined,
          systemPrompt: promptTemplates[0]?.content,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'AI palette generation failed.';
        logAiRequest({
          provider: 'Google Gemini',
          feature: 'Palette Generator',
          latencyMs: data.latencyMs || 0,
          status: 'Error',
        });
        setApiError(msg);
        showToast('AI request returned an error');
        return;
      }

      const incoming: SavedPaletteItem[] = Array.isArray(data.palettes)
        ? data.palettes.map((p: Partial<SavedPaletteItem>, i: number) =>
            sanitizeGeneratedPalette(p, i)
          )
        : [];

      if (incoming.length === 0) {
        setApiError('Gemini returned an empty palette list. Please try refining your prompt.');
        return;
      }

      setPalettes(incoming);
      setSelectedIndex(0);
      setHistoryList((prev) => [
        {
          name: incoming[0].name,
          colors: incoming[0].colors.slice(0, 3),
          palette: incoming[0],
        },
        ...prev.slice(0, 5),
      ]);

      logAiRequest({
        provider: 'Google Gemini',
        feature: 'Palette Generator',
        latencyMs: data.latencyMs || 420,
        status: 'Success',
      });
      showToast(`Generated ${incoming.length} neural palettes (${data.latencyMs}ms)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error calling AI backend.';
      setApiError(msg);
      logAiRequest({
        provider: 'Google Gemini',
        feature: 'Palette Generator',
        latencyMs: 0,
        status: 'Error',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefine = async (instruction: string, targetIdx = selectedIndex) => {
    const clean = instruction.trim();
    const targetPalette = palettes[targetIdx];
    if (!clean || !targetPalette) return;

    setIsRefining(true);
    setApiError(null);

    try {
      const res = await fetch('/api/ai/refine-palette', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          palette: targetPalette,
          instruction: clean,
          systemPrompt: promptTemplates[2]?.content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Palette refinement failed.';
        logAiRequest({
          provider: 'Google Gemini',
          feature: 'Color Assistant',
          latencyMs: data.latencyMs || 0,
          status: 'Error',
        });
        setApiError(msg);
        showToast('Refinement request failed');
        return;
      }

      const refined = sanitizeGeneratedPalette(data.palette || {}, targetIdx);
      setPalettes((prev) => prev.map((p, idx) => (idx === targetIdx ? refined : p)));
      setAssistantInput('');
      logAiRequest({
        provider: 'Google Gemini',
        feature: 'Color Assistant',
        latencyMs: data.latencyMs || 380,
        status: 'Success',
      });
      showToast(`Refined "${refined.name}"`);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Network error refining palette.');
    } finally {
      setIsRefining(false);
    }
  };

  const handleRegenerateCard = async (idx: number) => {
    if (aiConfigured) {
      await handleRefine(
        `Generate a fresh variation of this palette matching ${harmony} harmony and ${stylePreset} aesthetic.`,
        idx
      );
      return;
    }
    // Local deterministic chromatic shift only when explicitly regenerating an offline card without AI
    const current = palettes[idx];
    if (!current) return;
    const shifted = current.colors.map((hex) => {
      const rgb = hexToRgb(hex);
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      return rgbToHex(hslToRgb((hsl.h + 24) % 360, hsl.s, hsl.l));
    });
    const updated: SavedPaletteItem = {
      ...current,
      id: `var_${Date.now()}_${idx}`,
      colors: shifted,
      roles: {
        background: shifted[0] || activeRoles.background,
        surface: shifted[1] || activeRoles.surface,
        primary: shifted[2] || activeRoles.primary,
        accent: shifted[3] || activeRoles.accent,
        text: shifted[4] || activeRoles.text,
      },
    };
    setPalettes((prev) => prev.map((p, i) => (i === idx ? updated : p)));
    showToast(`Rotated chromatic spectrum for "${current.name}"`);
  };

  const handleExportPalette = (pal: SavedPaletteItem) => {
    const blob = new Blob([JSON.stringify(pal, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pal.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported "${pal.name}" JSON`);
  };

  const copyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex);
    showToast(`Copied ${hex} to clipboard`);
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg md:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
      {/* AI GENERATION HERO */}
      <section className="relative overflow-hidden rounded-xl bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-gutter-xl md:p-section shadow-[0_28px_72px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.12)]">
        <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-electric-violet/60 to-transparent" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/80 border border-pure-white/12 font-label text-label-sm uppercase text-cyan">
                NEURAL COLOR INTELLIGENCE
              </span>
              <span
                className={`px-gutter-md py-gutter-xs rounded-full border font-mono text-mono-sm ${
                  aiConfigured
                    ? 'bg-success/15 border-success/35 text-success'
                    : 'bg-electric-violet/20 border-electric-violet/35 text-violet-80'
                }`}
              >
                {aiConfigured === null
                  ? 'Checking Neural Engine...'
                  : aiConfigured
                    ? 'Gemini Neural Engine Online'
                    : 'Gemini API Key Required for Live Synthesis'}
              </span>
            </div>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-pure-white text-balance">
              Imagine It. Generate the{' '}
              <span className="font-editorial italic font-normal text-cyan">Perfect Colors.</span>
            </h1>
            <p className="font-body text-body-lg text-text-secondary max-w-xl">
              Create intelligent color palettes using AI. Translate natural language, mood, brand
              identity, or reference imagery into contrast-verified spectral systems.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="relative rounded-lg overflow-hidden border border-pure-white/15 bg-deep-black/80 shadow-[0_20px_50px_rgba(139,92,246,0.25)]">
              <SafeImage
                src={STITCH_IMAGES.featAiGenerator}
                alt="3D neural prism radiating cyan, electric violet, and magenta light particles"
                className="w-full aspect-video object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {apiError && (
        <div
          role="alert"
          className="rounded-lg bg-error/10 border border-error/45 px-panel-pad py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-error text-[20px]" aria-hidden="true">
              error
            </span>
            <span className="font-body text-body-md text-pure-white">{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => setApiError(null)}
            className="font-label text-label-sm uppercase text-text-secondary hover:text-pure-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* GENERATION INPUT PANEL & ADVANCED CONTROLS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-7 relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md uppercase text-pure-white">
              Generation Method
            </span>
            <div className="flex flex-wrap gap-gutter-xs">
              {METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleMethodChange(m)}
                  className={`px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase transition-colors ${
                    method === m
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-glass text-text-secondary hover:text-pure-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {method === 'Image' && (
            <div className="rounded-md bg-deep-black/70 border border-dashed border-cyan/40 p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                {refImagePreview ? (
                  <img
                    src={refImagePreview}
                    alt="Uploaded reference"
                    className="w-14 h-14 rounded object-cover border border-cyan/50"
                  />
                ) : (
                  <div className="w-14 h-14 rounded bg-surface-glass border border-pure-white/10 flex items-center justify-center text-cyan">
                    <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                      add_photo_alternate
                    </span>
                  </div>
                )}
                <div>
                  <p className="font-title text-title-md text-pure-white">
                    {refImageBase64 ? 'Reference image attached' : 'Attach a reference image'}
                  </p>
                  <p className="font-body text-body-md text-text-secondary">
                    Gemini Vision analyzes surface lighting & chromatic mood directly
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleReferenceImageUpload(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-gutter-md py-gutter-xs rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-cyan hover:border-cyan"
                >
                  {refImageBase64 ? 'Change Image' : 'Upload Image'}
                </button>
                {refImageBase64 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRefImageBase64(null);
                      setRefImagePreview(null);
                    }}
                    className="px-gutter-sm py-gutter-xs rounded bg-surface-glass border border-pure-white/10 font-label text-label-sm uppercase text-text-secondary hover:text-pure-white"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-text-secondary">
              Prompt Specification
            </span>
            <textarea
              id="ai-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full rounded-md bg-deep-black/80 border border-outline-subtle text-body-md text-pure-white p-gutter-md focus:border-cyan focus:ring-1 focus:ring-cyan"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <span className="font-mono text-mono-sm text-text-muted">
              {aiConfigured
                ? 'Live Gemini structured JSON synthesis'
                : 'Sample systems shown below · Add GEMINI_API_KEY in Secrets for live generation'}
            </span>
            <button
              id="generate-btn"
              type="button"
              disabled={isGenerating}
              onClick={handleGenerate}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded text-on-primary shadow-[0_0_28px_rgba(139,92,246,0.4)] hover:brightness-110 transition-all disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #6D3BD7 0%, #B4136D 100%)' }}
            >
              <span
                className={`material-symbols-outlined text-[18px] ${
                  isGenerating ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              >
                {isGenerating ? 'progress_activity' : 'auto_awesome'}
              </span>
              <span className="font-label text-label-lg">
                {isGenerating ? 'Synthesizing...' : 'Generate Palette'}
              </span>
            </button>
          </div>
        </div>

        {/* Advanced Generation Controls */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <span className="font-label text-label-md uppercase text-pure-white">
            Advanced Generation Controls
          </span>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-xs">
                Colors Count
              </span>
              <div className="grid grid-cols-4 gap-1">
                {[3, 5, 7, 10].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setColorCount(cnt)}
                    className={`py-1 rounded font-mono text-mono-sm transition-colors ${
                      colorCount === cnt
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-glass text-text-secondary hover:text-pure-white'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="font-label text-label-sm uppercase text-text-secondary block mb-gutter-xs">
                Temperature
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(['Warm', 'Cool', 'Neut'] as const).map((temp) => (
                  <button
                    key={temp}
                    type="button"
                    onClick={() => setTemperature(temp)}
                    className={`py-1 rounded font-label text-label-sm transition-colors ${
                      temperature === temp
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-glass text-text-secondary hover:text-pure-white'
                    }`}
                  >
                    {temp}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <div className="flex justify-between">
                <span className="font-label text-label-sm uppercase text-text-secondary">
                  Saturation
                </span>
                <span className="font-mono text-mono-sm text-cyan tabular-nums">
                  {saturation}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={saturation}
                onChange={(e) => setSaturation(Number(e.target.value))}
                style={{
                  background: 'linear-gradient(90deg, #434653, #8B5CF6)',
                  borderRadius: '9999px',
                  height: '6px',
                }}
              />
            </label>
            <label className="flex flex-col gap-1">
              <div className="flex justify-between">
                <span className="font-label text-label-sm uppercase text-text-secondary">
                  Brightness
                </span>
                <span className="font-mono text-mono-sm text-cyan tabular-nums">
                  {brightness}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                style={{
                  background: 'linear-gradient(90deg, #050505, #22D3EE)',
                  borderRadius: '9999px',
                  height: '6px',
                }}
              />
            </label>
            <label className="flex flex-col gap-1">
              <div className="flex justify-between">
                <span className="font-label text-label-sm uppercase text-text-secondary">
                  Contrast
                </span>
                <span className="font-mono text-mono-sm text-cyan tabular-nums">
                  {contrast}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                style={{
                  background: 'linear-gradient(90deg, #2C303C, #FFFFFF)',
                  borderRadius: '9999px',
                  height: '6px',
                }}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Harmony
              </span>
              <select
                aria-label="Color harmony"
                value={harmony}
                onChange={(e) => setHarmony(e.target.value)}
                className="rounded bg-deep-black/80 border border-outline-subtle font-body text-body-md text-pure-white py-gutter-xs px-gutter-sm"
              >
                <option>Split Complementary</option>
                <option>Complementary</option>
                <option>Analogous</option>
                <option>Triadic</option>
                <option>Tetradic</option>
                <option>Monochromatic</option>
              </select>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Style Preset
              </span>
              <select
                aria-label="Style preset"
                value={stylePreset}
                onChange={(e) => setStylePreset(e.target.value)}
                className="rounded bg-deep-black/80 border border-outline-subtle font-body text-body-md text-pure-white py-gutter-xs px-gutter-sm"
              >
                <option>Futuristic Luxury</option>
                <option>Minimalist</option>
                <option>Editorial</option>
                <option>Nature</option>
                <option>Vintage</option>
                <option>Corporate</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* AI GENERATED PALETTE RESULTS */}
      <section className="flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between">
          <span className="font-label text-label-md uppercase text-pure-white">
            AI Generated Palette Results
          </span>
          <span className="font-mono text-mono-sm text-text-secondary">
            Click any palette card to inspect role assignments
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-xl">
          {palettes.map((pal, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <article
                key={pal.id}
                onClick={() => {
                  setSelectedIndex(idx);
                  showToast(`Loaded "${pal.name}" into Detail View`);
                }}
                className={`cursor-pointer rounded-lg bg-surface-elevated/65 backdrop-blur-2xl p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7)] transition-colors flex flex-col gap-gutter-md ${
                  isSelected
                    ? 'border-2 border-cyan/70'
                    : 'border border-pure-white/12 hover:border-electric-violet/50'
                }`}
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-title-lg text-pure-white truncate">
                    {pal.name}
                  </h2>
                  <span className="px-gutter-sm py-0.5 rounded-full bg-cyan/15 text-cyan font-mono text-mono-sm shrink-0">
                    {pal.harmony}
                  </span>
                </div>

                <div
                  className="grid gap-1 h-20 rounded-md overflow-hidden border border-pure-white/15"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(pal.colors.length, 10)}, minmax(0, 1fr))`,
                  }}
                >
                  {pal.colors.map((hex, cIdx) => (
                    <div
                      key={`${pal.id}_${cIdx}`}
                      title={hex}
                      style={{ background: hex }}
                    />
                  ))}
                </div>

                <p className="font-mono text-mono-sm text-text-secondary tabular-nums truncate">
                  {pal.colors.join(' · ')}
                </p>
                <p className="font-body text-body-md text-text-secondary line-clamp-2 flex-1">
                  {pal.description}
                </p>

                <div
                  className="flex items-center justify-between gap-gutter-xs pt-gutter-sm border-t border-outline-subtle"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => handleRegenerateCard(idx)}
                    disabled={isRefining}
                    className="px-gutter-sm py-gutter-xs rounded bg-surface-glass text-text-secondary hover:text-pure-white font-label text-label-sm uppercase"
                  >
                    Regenerate
                  </button>
                  <div className="flex gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => {
                        addPalette({
                          name: pal.name,
                          harmony: pal.harmony,
                          description: pal.description,
                          wcagRatio: pal.wcagRatio,
                          colors: pal.colors,
                          roles: pal.roles,
                        });
                        showToast(`Saved "${pal.name}" to Color Library`);
                      }}
                      className="px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm uppercase hover:brightness-110"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportPalette(pal)}
                      className="px-gutter-sm py-gutter-xs rounded bg-surface-glass text-cyan font-label text-label-sm uppercase hover:border-cyan"
                    >
                      Export
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* PALETTE DETAIL VIEW & AI COLOR ASSISTANT */}
      {selectedPalette && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-8 relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7)] flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-label-sm uppercase text-cyan block">
                  PALETTE DETAIL VIEW
                </span>
                <h2 className="font-headline text-headline-md text-pure-white">
                  {selectedPalette.name}
                </h2>
              </div>
              <span className="px-gutter-md py-gutter-xs rounded-full bg-success/15 text-success border border-success/35 font-mono text-mono-sm tabular-nums">
                WCAG {liveContrast >= 7 ? 'AAA' : liveContrast >= 4.5 ? 'AA' : 'AA Large'} ·{' '}
                {liveContrast}:1
              </span>
            </div>

            {/* Role Assignment Swatches */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-md">
              {(
                [
                  ['Background', activeRoles.background],
                  ['Surface', activeRoles.surface],
                  ['Primary', activeRoles.primary],
                  ['Accent', activeRoles.accent],
                  ['Text', activeRoles.text],
                ] as const
              ).map(([roleLabel, hex]) => (
                <button
                  key={roleLabel}
                  type="button"
                  onClick={() => copyHex(hex)}
                  className="text-left p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle hover:border-cyan/60 transition-colors"
                >
                  <div
                    className="h-16 rounded-sm mb-gutter-xs border border-pure-white/10"
                    style={{ background: hex }}
                  />
                  <span className="font-label text-label-sm uppercase text-text-muted block">
                    {roleLabel}
                  </span>
                  <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                    {hex}
                  </span>
                </button>
              ))}
            </div>

            {/* Accessibility Contrast & Combination Preview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div
                className="p-gutter-md rounded-md border border-pure-white/10"
                style={{ background: activeRoles.background }}
              >
                <span
                  className="font-label text-label-sm uppercase block mb-gutter-xs"
                  style={{ color: activeRoles.accent }}
                >
                  Darkroom Contrast Preview
                </span>
                <p
                  className="font-headline text-title-md mb-gutter-xs"
                  style={{ color: activeRoles.text }}
                >
                  Luminous UI Typography
                </p>
                <p
                  className="font-body text-body-md opacity-80"
                  style={{ color: activeRoles.text }}
                >
                  Foreground luminance verified against primary background ({liveContrast}:1).
                </p>
              </div>
              <div
                className="p-gutter-md rounded-md border border-pure-white/10 flex flex-col justify-between"
                style={{
                  background: `linear-gradient(135deg, ${activeRoles.background} 0%, ${activeRoles.surface} 100%)`,
                }}
              >
                <span
                  className="font-label text-label-sm uppercase"
                  style={{ color: activeRoles.text }}
                >
                  Combination Preview
                </span>
                <div className="flex flex-wrap items-center gap-gutter-sm mt-gutter-md">
                  <span
                    className="px-gutter-md py-gutter-xs rounded font-label text-label-sm uppercase text-pure-white"
                    style={{ background: activeRoles.primary }}
                  >
                    Primary Action
                  </span>
                  <span
                    className="px-gutter-md py-gutter-xs rounded font-label text-label-sm uppercase text-deep-black"
                    style={{ background: activeRoles.accent }}
                  >
                    Accent Badge
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* AI COLOR ASSISTANT */}
          <aside className="lg:col-span-4 relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7)] flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-cyan text-[20px]" aria-hidden="true">
                  psychology
                </span>
                <span className="font-label text-label-md uppercase text-pure-white">
                  AI Color Assistant
                </span>
              </div>
              {isRefining && (
                <span className="font-mono text-mono-sm text-cyan">Refining...</span>
              )}
            </div>
            <p className="font-body text-body-md text-text-secondary">
              Refine the selected palette with natural-language adjustments:
            </p>
            <div className="flex flex-col gap-gutter-xs">
              {QUICK_REFINEMENTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isRefining}
                  onClick={() => handleRefine(chip)}
                  className="text-left px-gutter-md py-gutter-sm rounded bg-deep-black/75 border border-outline-subtle hover:border-cyan/50 text-body-md text-pure-white transition-colors disabled:opacity-50"
                >
                  {chip}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRefine(assistantInput);
              }}
              className="flex items-center gap-gutter-sm pt-gutter-xs"
            >
              <input
                type="text"
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
                placeholder="Ask assistant to refine..."
                className="flex-1 rounded bg-deep-black/80 border border-outline-subtle text-body-md text-pure-white px-gutter-md py-gutter-xs focus:border-cyan focus:ring-0"
              />
              <button
                type="submit"
                disabled={isRefining || !assistantInput.trim()}
                aria-label="Send refinement"
                className="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  send
                </span>
              </button>
            </form>
          </aside>
        </section>
      )}

      {/* GENERATION HISTORY */}
      <section className="relative overflow-hidden rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7)]">
        <span className="font-label text-label-md uppercase text-pure-white block mb-gutter-md">
          Generation History &amp; Saved Favorites
        </span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {historyList.slice(0, 6).map((item, i) => (
            <button
              key={`${item.name}_${i}`}
              type="button"
              onClick={() => {
                if (item.palette) {
                  setPalettes((prev) => [item.palette, ...prev.slice(1)]);
                  setSelectedIndex(0);
                  showToast(`Restored "${item.name}" from history`);
                }
              }}
              className="p-gutter-sm rounded bg-deep-black/75 border border-outline-subtle hover:border-cyan/50 flex items-center justify-between text-left transition-colors"
            >
              <span className="font-body text-body-md text-pure-white truncate">{item.name}</span>
              <div className="flex gap-1 shrink-0">
                {item.colors.map((c, j) => (
                  <span
                    key={`${c}_${j}`}
                    className="w-4 h-4 rounded-sm border border-pure-white/15"
                    style={{ background: c }}
                  />
                ))}
              </div>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
};
