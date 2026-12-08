import React, { useState, useMemo, useRef } from 'react';
import { SafeImage } from '../components/SafeImage';
import { useChromatica } from '../context/ChromaticaContext';
import { CURATED_COLLECTIONS, STITCH_IMAGES, SavedColorItem } from '../data/chromaticaData';
import {
  generateHarmonyNodes,
  generateTintsAndShades,
  getTemperatureLabel,
  hexToRgb,
  normalizeHex,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
} from '../utils/colorScience';

const WORKSPACE_TABS = [
  'My Colors',
  'My Palettes',
  'Favorites',
  'Recently Viewed',
  'Recently Created',
  'Shared',
  'Projects',
] as const;

const FILTER_BAR_PILLS = [
  'All Hues',
  'Warm / Cool',
  'Temperature',
  'Color Families',
  'Harmony',
  'Tags',
] as const;

export const ColorLibraryGallery: React.FC = () => {
  const {
    savedColors,
    addColor,
    toggleColorFavorite,
    savedPalettes,
    addPalette,
    navigate,
    showToast,
  } = useChromatica();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<(typeof WORKSPACE_TABS)[number]>('My Colors');
  const [sortBy, setSortBy] = useState('Newest');
  const [activeFilterPill, setActiveFilterPill] = useState<string>('All Hues');
  const [activeCollection, setActiveCollection] = useState<string | null>(null);
  const [selectedColorId, setSelectedColorId] = useState<string>(savedColors[0]?.id || 'c1');

  const [bulkMode, setBulkMode] = useState(false);
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newColorName, setNewColorName] = useState('Luminous Indigo');
  const [newColorHex, setNewColorHex] = useState('#6D3BD7');
  const [newColorCollection, setNewColorCollection] = useState('Spectral');
  const [newColorTags, setNewColorTags] = useState('violet, studio, ui');

  const imageImportRef = useRef<HTMLInputElement>(null);
  const paletteImportRef = useRef<HTMLInputElement>(null);

  const filteredColors = useMemo(() => {
    let list = [...savedColors];

    if (activeTab === 'Favorites') {
      list = list.filter((c) => c.favorite);
    }

    if (activeCollection) {
      const colLower = activeCollection.toLowerCase();
      list = list.filter(
        (c) =>
          c.collection.toLowerCase().includes(colLower) ||
          c.tags.some((t) => colLower.includes(t.toLowerCase()) || t.toLowerCase().includes(colLower))
      );
    }

    if (activeFilterPill === 'Warm / Cool') {
      list = list.filter((c) => {
        const rgb = hexToRgb(c.hex);
        return rgb.b >= rgb.r; // cool bias spotlight
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.hex.toLowerCase().includes(q) ||
          c.collection.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    switch (sortBy) {
      case 'Oldest':
        list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        break;
      case 'Alphabetical':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'Most Used':
      case 'Most Popular':
        list.sort((a, b) => b.usageCount - a.usageCount);
        break;
      case 'Newest':
      default:
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
    }

    return list;
  }, [savedColors, activeTab, activeCollection, activeFilterPill, searchQuery, sortBy]);

  const selectedColor: SavedColorItem = useMemo(
    () => savedColors.find((c) => c.id === selectedColorId) ?? filteredColors[0] ?? savedColors[0],
    [savedColors, selectedColorId, filteredColors]
  );

  const detailRgb = useMemo(() => hexToRgb(selectedColor.hex), [selectedColor.hex]);
  const detailHsl = useMemo(
    () => rgbToHsl(detailRgb.r, detailRgb.g, detailRgb.b),
    [detailRgb]
  );
  const detailCmyk = useMemo(
    () => rgbToCmyk(detailRgb.r, detailRgb.g, detailRgb.b),
    [detailRgb]
  );
  const detailRamp = useMemo(
    () => generateTintsAndShades(selectedColor.hex),
    [selectedColor.hex]
  );
  const detailPairings = useMemo(
    () => generateHarmonyNodes(detailHsl.h, detailHsl.s, detailHsl.l, 'Triadic').slice(0, 3),
    [detailHsl]
  );

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex);
    showToast(`Copied ${hex} to clipboard`);
  };

  const handleAddNewColor = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeHex(newColorHex);
    addColor({
      name: newColorName.trim() || `Color ${norm}`,
      hex: norm,
      collection: newColorCollection.trim() || 'Spectral',
      tags: newColorTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      favorite: false,
    });
    setShowAddModal(false);
    showToast(`Added "${newColorName.trim() || norm}" to library`);
  };

  const handleBulkFavorite = () => {
    const targets =
      bulkSelectedIds.length > 0 ? bulkSelectedIds : filteredColors.map((c) => c.id);
    targets.forEach((id) => {
      const item = savedColors.find((c) => c.id === id);
      if (item && !item.favorite) toggleColorFavorite(id);
    });
    showToast(`Marked ${targets.length} specimens as favorite`);
  };

  const handleBulkExport = () => {
    const targets =
      bulkSelectedIds.length > 0
        ? savedColors.filter((c) => bulkSelectedIds.includes(c.id))
        : filteredColors;
    const blob = new Blob([JSON.stringify(targets, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chromatica-colors-export.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${targets.length} colors as JSON`);
  };

  const handleImportFromImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const w = 64;
        const h = 64;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const samples = [
          [16, 16],
          [48, 16],
          [16, 48],
          [48, 48],
        ];
        samples.forEach(([sx, sy], idx) => {
          const data = ctx.getImageData(sx, sy, 1, 1).data;
          const hex = rgbToHex({ r: data[0], g: data[1], b: data[2] });
          addColor({
            name: `${file.name.replace(/\.[^.]+$/, '')} #${idx + 1}`,
            hex,
            collection: 'Imported',
            tags: ['image-extract'],
            favorite: false,
          });
        });
        showToast(`Extracted 4 colors from "${file.name}"`);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleUploadPaletteJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const colors: string[] = Array.isArray(parsed.colors)
          ? parsed.colors.map((c: string) => normalizeHex(c))
          : Array.isArray(parsed)
            ? parsed.map((c: string) => normalizeHex(String(c)))
            : [];
        if (colors.length === 0) {
          showToast('JSON did not contain a valid colors array');
          return;
        }
        addPalette({
          name: parsed.name || file.name.replace(/\.[^.]+$/, ''),
          harmony: parsed.harmony || 'Custom',
          description: parsed.description || 'Imported from JSON palette file.',
          wcagRatio: parsed.wcagRatio || '12.0:1',
          colors,
        });
        showToast(`Imported palette "${parsed.name || file.name}"`);
      } catch {
        showToast('Invalid JSON palette file');
      }
    };
    reader.readAsText(file);
  };

  const handleExportPngSheet = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('CHROMATICA — Color Specimen Sheet', 48, 64);

    const list = filteredColors.slice(0, 8);
    list.forEach((c, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const x = 48 + col * 282;
      const y = 110 + row * 260;

      ctx.fillStyle = '#171B27';
      ctx.fillRect(x, y, 258, 232);
      ctx.fillStyle = c.hex;
      ctx.fillRect(x + 12, y + 12, 234, 140);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(c.name, x + 16, y + 184);
      ctx.fillStyle = '#22D3EE';
      ctx.font = '14px monospace';
      ctx.fillText(c.hex, x + 16, y + 210);
    });

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'chromatica-swatch-sheet.png';
    a.click();
    showToast('Exported PNG Swatch Sheet');
  };

  const handleExportCsvBundle = () => {
    const rows = [
      'Name,HEX,Collection,Tags,UsageCount',
      ...filteredColors.map(
        (c) =>
          `"${c.name}",${c.hex},"${c.collection}","${c.tags.join('|')}",${c.usageCount}`
      ),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chromatica-library.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported library CSV table');
  };

  const handleCopyCssVars = () => {
    const css = [
      ':root {',
      ...filteredColors.map(
        (c) =>
          `  --chromatica-${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}: ${c.hex};`
      ),
      '}',
    ].join('\n');
    navigator.clipboard?.writeText(css);
    showToast(`Copied ${filteredColors.length} CSS custom properties`);
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-lg md:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
      {/* LIBRARY HERO SECTION */}
      <section className="relative overflow-hidden rounded-xl bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-gutter-xl md:p-section shadow-[0_28px_72px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.12)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-glass/80 border border-pure-white/12 font-label text-label-sm uppercase text-cyan">
                  THE ULTIMATE COLOR COLLECTION
                </span>
                <span className="px-gutter-md py-gutter-xs rounded-full bg-electric-violet/20 border border-electric-violet/35 font-mono text-mono-sm text-violet-80 tabular-nums">
                  {savedColors.length} Saved Specimens · {savedPalettes.length} Palettes
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded text-on-primary shadow-[0_0_20px_rgba(139,92,246,0.35)] hover:brightness-110 transition-all"
                style={{ background: 'linear-gradient(135deg, #6D3BD7 0%, #B4136D 100%)' }}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add
                </span>
                <span className="font-label text-label-sm uppercase">Add New Color</span>
              </button>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-pure-white text-balance">
              Explore the{' '}
              <span className="font-editorial italic font-normal text-cyan">Universe of Color.</span>
            </h1>
            <p className="font-body text-body-lg text-text-secondary max-w-xl">
              Discover, collect, organize, and manage your creative color universe across curated
              specimens, palettes, and spectral families.
            </p>

            {/* Search Bar */}
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-gutter-sm rounded-md bg-deep-black/80 border border-outline-subtle px-gutter-md py-gutter-sm focus-within:border-cyan">
                <span className="material-symbols-outlined text-cyan text-[20px]" aria-hidden="true">
                  search
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by color name, HEX, mood, or collection..."
                  className="w-full bg-transparent border-0 text-body-md text-pure-white placeholder:text-text-muted focus:ring-0 p-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="font-label text-label-sm uppercase text-cyan shrink-0"
                  >
                    Clear
                  </button>
                )}
                <span className="font-mono text-mono-sm text-text-muted shrink-0 tabular-nums">
                  {filteredColors.length} Results
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-text-muted">
                  Suggestions:
                </span>
                {['Ocean & Sky', 'Electric Violet', 'Luxury', 'Minimalist'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setSearchQuery(chip)}
                    className="px-gutter-sm py-0.5 rounded-full bg-surface-glass/70 border border-pure-white/10 font-mono text-mono-sm text-pure-white hover:border-cyan hover:text-cyan transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-gutter-sm">
            <div className="rounded-lg overflow-hidden border border-pure-white/15 bg-deep-black/80 shadow-[0_20px_50px_rgba(34,211,238,0.18)]">
              <SafeImage
                src={STITCH_IMAGES.featColorLibrary}
                alt="Curated Chromatica 3D color library specimens"
                className="w-full aspect-video object-cover"
              />
            </div>
            <div
              className="h-3 rounded-full border border-pure-white/15"
              style={{
                background:
                  'linear-gradient(90deg, #EC4899 0%, #F97316 20%, #FBBF24 38%, #10B981 56%, #22D3EE 74%, #3B82F6 86%, #8B5CF6 100%)',
              }}
            />
          </div>
        </div>
      </section>

      {/* PERSONAL COLOR WORKSPACE & ADVANCED FILTERING */}
      <section className="rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-sm border-b border-pure-white/10">
          <div className="flex flex-wrap gap-gutter-xs">
            {WORKSPACE_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  showToast(`Workspace view: ${tab}`);
                }}
                className={`px-gutter-sm py-1.5 rounded-sm font-label text-label-sm uppercase transition-colors ${
                  activeTab === tab
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-glass text-text-secondary hover:text-pure-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-text-muted">Sort:</span>
            <select
              aria-label="Sort colors"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded bg-deep-black/80 border border-outline-subtle font-body text-body-md text-pure-white px-gutter-sm py-1"
            >
              <option>Newest</option>
              <option>Oldest</option>
              <option>Alphabetical</option>
              <option>Most Used</option>
              <option>Most Popular</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap gap-gutter-xs">
            {FILTER_BAR_PILLS.map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => {
                  setActiveFilterPill(pill);
                  if (pill === 'All Hues') setActiveCollection(null);
                }}
                className={`px-gutter-sm py-1 rounded bg-surface-glass border font-label text-label-sm uppercase transition-colors ${
                  activeFilterPill === pill
                    ? 'border-cyan/60 text-cyan'
                    : 'border-pure-white/10 text-text-secondary hover:text-pure-white'
                }`}
              >
                {pill}
              </button>
            ))}
            {activeCollection && (
              <button
                type="button"
                onClick={() => setActiveCollection(null)}
                className="px-gutter-sm py-1 rounded bg-electric-violet/20 border border-electric-violet/45 font-mono text-mono-sm text-violet-80"
              >
                Collection: {activeCollection} ×
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-gutter-xs">
            <button
              type="button"
              onClick={() => {
                setBulkMode((b) => !b);
                setBulkSelectedIds([]);
              }}
              className={`px-gutter-sm py-1 rounded border font-label text-label-sm uppercase transition-colors ${
                bulkMode
                  ? 'bg-primary text-on-primary border-cyan'
                  : 'bg-surface-glass border-pure-white/12 text-pure-white hover:border-cyan'
              }`}
            >
              {bulkMode ? `Selected (${bulkSelectedIds.length})` : 'Bulk Select'}
            </button>
            <button
              type="button"
              onClick={handleBulkFavorite}
              className="px-gutter-sm py-1 rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
            >
              Bulk Favorite
            </button>
            <button
              type="button"
              onClick={handleBulkExport}
              className="px-gutter-sm py-1 rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-cyan hover:border-cyan"
            >
              Bulk Export
            </button>
          </div>
        </div>
      </section>

      {/* ADVANCED COLOR LIBRARY + COLOR DETAIL PANEL */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Color Swatch Cards Grid */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
          {filteredColors.length === 0 ? (
            <div className="sm:col-span-2 xl:col-span-3 rounded-lg bg-surface-elevated/60 border border-pure-white/10 p-section text-center flex flex-col items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-cyan text-[32px]" aria-hidden="true">
                palette
              </span>
              <p className="font-title text-title-md text-pure-white">
                No matching color specimens found
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCollection(null);
                  setActiveFilterPill('All Hues');
                  setActiveTab('My Colors');
                }}
                className="px-gutter-md py-1.5 rounded bg-primary text-on-primary font-label text-label-sm uppercase"
              >
                Reset Library Filters
              </button>
            </div>
          ) : (
            filteredColors.map((col) => {
              const rgb = hexToRgb(col.hex);
              const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
              const isSelected = selectedColor?.id === col.id;
              const isBulkChecked = bulkSelectedIds.includes(col.id);
              const isLight = rgb.r * 0.299 + rgb.g * 0.587 + rgb.b * 0.114 > 155;

              return (
                <article
                  key={col.id}
                  onClick={() => {
                    if (bulkMode) {
                      setBulkSelectedIds((prev) =>
                        prev.includes(col.id)
                          ? prev.filter((id) => id !== col.id)
                          : [...prev, col.id]
                      );
                    } else {
                      setSelectedColorId(col.id);
                    }
                  }}
                  className={`rounded-lg overflow-hidden bg-surface-elevated/70 shadow-[0_18px_40px_rgba(0,0,0,0.6)] flex flex-col cursor-pointer transition-colors ${
                    isSelected || isBulkChecked
                      ? 'border-2 border-cyan'
                      : 'border border-pure-white/12 hover:border-electric-violet'
                  }`}
                >
                  <div
                    className="h-32 relative p-gutter-sm flex items-start justify-between"
                    style={{ backgroundColor: col.hex }}
                  >
                    <span className="px-gutter-sm py-0.5 rounded-full bg-deep-black/75 font-label text-label-sm uppercase text-pure-white">
                      {col.collection}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleColorFavorite(col.id);
                      }}
                      aria-label={`Toggle favorite for ${col.name}`}
                      className="p-1 rounded-full hover:bg-deep-black/20"
                    >
                      <span
                        className={`material-symbols-outlined text-[20px] ${
                          isLight ? 'text-deep-black' : 'text-pure-white'
                        }`}
                        style={{
                          fontVariationSettings: col.favorite ? "'FILL' 1" : "'FILL' 0",
                        }}
                      >
                        favorite
                      </span>
                    </button>
                  </div>
                  <div className="p-gutter-md flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-title text-title-md text-pure-white truncate">
                        {col.name}
                      </h2>
                      <span className="font-mono text-mono-sm text-cyan tabular-nums">
                        {col.hex}
                      </span>
                    </div>
                    <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
                      RGB {rgb.r}, {rgb.g}, {rgb.b} · HSL {hsl.h}°, {hsl.s}%, {hsl.l}%
                    </p>
                    <div className="flex items-center gap-gutter-xs pt-gutter-xs border-t border-pure-white/10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyHex(col.hex);
                        }}
                        className="flex-1 py-1 rounded bg-surface-glass font-label text-label-sm uppercase text-pure-white hover:text-cyan"
                      >
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleColorFavorite(col.id);
                          showToast(
                            col.favorite
                              ? `Removed "${col.name}" from Favorites`
                              : `Collected "${col.name}"`
                          );
                        }}
                        className="flex-1 py-1 rounded bg-surface-glass font-label text-label-sm uppercase text-text-secondary hover:text-pure-white"
                      >
                        {col.favorite ? 'Saved' : 'Collect'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* COLOR DETAIL PANEL */}
        {selectedColor && (
          <aside className="lg:col-span-4 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md uppercase text-pure-white">
                Color Detail Panel
              </span>
              <span className="font-mono text-mono-sm text-cyan">Selected Specimen</span>
            </div>

            <div
              className="h-24 rounded-md border border-pure-white/15 p-gutter-md flex items-end justify-between"
              style={{
                background: `linear-gradient(135deg, #090D18 0%, ${selectedColor.hex} 100%)`,
              }}
            >
              <div>
                <span className="font-title text-title-lg text-pure-white block">
                  {selectedColor.name}
                </span>
                <span className="font-mono text-mono-md text-pure-white tabular-nums">
                  {selectedColor.hex}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopyHex(selectedColor.hex)}
                className="px-gutter-sm py-1 rounded bg-deep-black/80 border border-pure-white/20 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
              >
                Copy
              </button>
            </div>

            <div className="grid grid-cols-2 gap-gutter-xs font-mono text-mono-sm tabular-nums">
              <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
                <span className="block font-label text-label-sm uppercase text-text-muted">RGB</span>
                <span className="text-pure-white">
                  {detailRgb.r}, {detailRgb.g}, {detailRgb.b}
                </span>
              </div>
              <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
                <span className="block font-label text-label-sm uppercase text-text-muted">HSL</span>
                <span className="text-pure-white">
                  {detailHsl.h}°, {detailHsl.s}%, {detailHsl.l}%
                </span>
              </div>
              <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
                <span className="block font-label text-label-sm uppercase text-text-muted">
                  CMYK
                </span>
                <span className="text-pure-white">
                  {detailCmyk.c}, {detailCmyk.m}, {detailCmyk.y}, {detailCmyk.k}
                </span>
              </div>
              <div className="p-gutter-sm rounded bg-surface-glass/60 border border-pure-white/10">
                <span className="block font-label text-label-sm uppercase text-text-muted">
                  Temp
                </span>
                <span className="text-cyan">{getTemperatureLabel(detailRgb)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Harmony &amp; Tonal Variations
              </span>
              <div className="grid grid-cols-5 h-7 rounded overflow-hidden border border-pure-white/15">
                {detailRamp.map((hex, i) => (
                  <button
                    key={`${hex}_${i}`}
                    type="button"
                    onClick={() => handleCopyHex(hex)}
                    title={`Copy ${hex}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Suggested Pairings
              </span>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {detailPairings.map((node) => (
                  <button
                    key={node.role}
                    type="button"
                    onClick={() => handleCopyHex(node.hex)}
                    className="p-1.5 rounded bg-surface-glass/50 border border-pure-white/10 hover:border-cyan flex items-center gap-1.5"
                  >
                    <span
                      className="w-4 h-4 rounded shrink-0"
                      style={{ backgroundColor: node.hex }}
                    />
                    <span className="font-mono text-mono-sm text-pure-white tabular-nums">
                      {node.hex}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        )}
      </section>

      {/* CURATED COLOR COLLECTIONS (10 COLLECTIONS) */}
      <section className="rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <span className="font-label text-label-md uppercase text-pure-white block">
              Curated Color Collections
            </span>
            <span className="font-mono text-mono-sm text-text-secondary">
              10 Specialized Chromatic Libraries — click any collection to filter
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-gutter-sm py-1.5 rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-cyan hover:border-cyan"
          >
            Create New Collection Color
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-gutter-sm">
          {CURATED_COLLECTIONS.map((col) => {
            const isActive = activeCollection === col.tag;
            return (
              <button
                key={col.name}
                type="button"
                onClick={() => setActiveCollection(isActive ? null : col.tag)}
                className={`text-left rounded-md overflow-hidden bg-surface-glass/55 border transition-colors ${
                  isActive
                    ? 'border-cyan'
                    : 'border-pure-white/10 hover:border-electric-violet/60'
                }`}
              >
                <div className="h-14" style={{ background: col.gradient }} />
                <div className="p-gutter-sm">
                  <p className="font-title text-title-md text-pure-white truncate">{col.name}</p>
                  <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                    {col.count} colors
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* PALETTE LIBRARY, VISUAL GALLERY & IMPORT/EXPORT */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-7 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <span className="font-label text-label-md uppercase text-pure-white">
            Saved Palette Library
          </span>
          <div className="flex flex-col gap-gutter-sm">
            {savedPalettes.map((pal) => (
              <div
                key={pal.id}
                className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                  <div>
                    <h3 className="font-title text-title-md text-pure-white">{pal.name}</h3>
                    <span className="font-mono text-mono-sm text-cyan">
                      {pal.harmony} · Created {pal.createdAt}
                    </span>
                  </div>
                  <div className="flex gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => navigate('digital-mixing')}
                      className="px-2 py-1 rounded bg-deep-black/70 font-label text-label-sm uppercase text-pure-white hover:text-cyan"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addPalette({
                          name: `${pal.name} (Copy)`,
                          harmony: pal.harmony,
                          description: pal.description,
                          wcagRatio: pal.wcagRatio,
                          colors: pal.colors,
                          roles: pal.roles,
                        });
                        showToast(`Duplicated "${pal.name}"`);
                      }}
                      className="px-2 py-1 rounded bg-deep-black/70 font-label text-label-sm uppercase text-pure-white hover:text-cyan"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([JSON.stringify(pal, null, 2)], {
                          type: 'application/json',
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${pal.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                        showToast(`Exported "${pal.name}" JSON`);
                      }}
                      className="px-2 py-1 rounded bg-cyan/15 font-label text-label-sm uppercase text-cyan"
                    >
                      Export
                    </button>
                  </div>
                </div>
                <div
                  className="grid h-8 rounded overflow-hidden border border-pure-white/15"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(pal.colors.length, 10)}, minmax(0, 1fr))`,
                  }}
                >
                  {pal.colors.map((c, idx) => (
                    <button
                      key={`${pal.id}_${idx}`}
                      type="button"
                      onClick={() => handleCopyHex(c)}
                      title={`Copy ${c}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Import & Export + Editorial Visual Gallery */}
        <div className="lg:col-span-5 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col gap-gutter-md">
          <span className="font-label text-label-md uppercase text-pure-white">
            Import, Export &amp; Visual Gallery
          </span>

          <input
            ref={imageImportRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportFromImage(f);
            }}
          />
          <input
            ref={paletteImportRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUploadPaletteJson(f);
            }}
          />

          <div className="grid grid-cols-2 gap-gutter-xs">
            <button
              type="button"
              onClick={() => imageImportRef.current?.click()}
              className="py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
            >
              Import from Image
            </button>
            <button
              type="button"
              onClick={() => paletteImportRef.current?.click()}
              className="py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
            >
              Upload Palette
            </button>
            <button
              type="button"
              onClick={handleExportPngSheet}
              className="py-gutter-xs px-gutter-sm rounded bg-cyan/15 border border-cyan/40 font-label text-label-sm uppercase text-cyan hover:bg-cyan/25"
            >
              Export PNG Sheet
            </button>
            <button
              type="button"
              onClick={handleExportCsvBundle}
              className="py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/12 font-label text-label-sm uppercase text-pure-white hover:border-cyan"
            >
              JSON / CSV / ASE
            </button>
          </div>
          <button
            type="button"
            onClick={handleCopyCssVars}
            className="w-full py-gutter-xs px-gutter-sm rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-pure-white hover:border-electric-violet"
          >
            Copy CSS Variables
          </button>

          <div className="rounded-md overflow-hidden border border-pure-white/15 bg-deep-black/75">
            <SafeImage
              src={STITCH_IMAGES.introSpectrum}
              alt="Editorial spectral glass composition"
              className="w-full h-32 object-cover"
            />
            <div className="p-gutter-sm flex items-center justify-between">
              <span className="font-title text-title-md text-pure-white">
                Editorial Spectral Study
              </span>
              <span className="font-mono text-mono-sm text-cyan">Gallery Edition</span>
            </div>
          </div>
        </div>
      </section>

      {/* ADD NEW COLOR MODAL */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add New Color"
          className="fixed inset-0 z-50 bg-deep-black/80 backdrop-blur-md flex items-center justify-center p-gutter-lg"
        >
          <form
            onSubmit={handleAddNewColor}
            className="w-full max-w-md rounded-xl bg-surface-elevated border border-pure-white/15 p-panel-pad shadow-[0_28px_72px_rgba(0,0,0,0.9)] flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-pure-white">Add New Color</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-text-secondary hover:text-pure-white"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex items-center gap-gutter-md">
              <input
                type="color"
                value={normalizeHex(newColorHex)}
                onChange={(e) => setNewColorHex(e.target.value.toUpperCase())}
                className="w-14 h-14 rounded border border-pure-white/25 bg-transparent cursor-pointer"
              />
              <label className="flex-1 flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-text-secondary">
                  HEX Value
                </span>
                <input
                  type="text"
                  value={newColorHex}
                  onChange={(e) => setNewColorHex(e.target.value)}
                  className="rounded bg-deep-black/80 border border-outline-subtle font-mono text-mono-md text-pure-white px-gutter-sm py-1.5"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Specimen Name
              </span>
              <input
                type="text"
                required
                value={newColorName}
                onChange={(e) => setNewColorName(e.target.value)}
                className="rounded bg-deep-black/80 border border-outline-subtle text-body-md text-pure-white px-gutter-sm py-2"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Collection
              </span>
              <input
                type="text"
                value={newColorCollection}
                onChange={(e) => setNewColorCollection(e.target.value)}
                className="rounded bg-deep-black/80 border border-outline-subtle text-body-md text-pure-white px-gutter-sm py-2"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Tags (comma-separated)
              </span>
              <input
                type="text"
                value={newColorTags}
                onChange={(e) => setNewColorTags(e.target.value)}
                className="rounded bg-deep-black/80 border border-outline-subtle text-body-md text-pure-white px-gutter-sm py-2"
              />
            </label>

            <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-pure-white/10">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-gutter-md py-1.5 rounded bg-surface-glass text-text-secondary font-label text-label-sm uppercase"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-gutter-lg py-1.5 rounded text-on-primary font-label text-label-sm uppercase"
                style={{ background: 'linear-gradient(135deg, #6D3BD7 0%, #B4136D 100%)' }}
              >
                Save Color
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
