import React, { useState, useMemo } from 'react';
import { ChromaticaLogo } from '../components/ChromaticaLogo';
import { useChromatica } from '../context/ChromaticaContext';
import { CURATED_COLLECTIONS, PIGMENTS } from '../data/chromaticaData';
import { normalizeHex } from '../utils/colorScience';

type AdminSection =
  | 'overview'
  | 'analytics'
  | 'activity'
  | 'colors'
  | 'categories'
  | 'palettes'
  | 'pigments'
  | 'cms'
  | 'users'
  | 'settings'
  | 'security';

export const AdminControlCenter: React.FC = () => {
  const {
    navigate,
    savedColors,
    addColor,
    savedPalettes,
    savedRecipes,
    aiLogs,
    auditLogs,
    addAuditLog,
    aiConfigured,
    showToast,
  } = useChromatica();

  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');
  const [dateRange, setDateRange] = useState('Last 30 Days');

  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [quickName, setQuickName] = useState('Obsidian Cyan');
  const [quickHex, setQuickHex] = useState('#22D3EE');
  const [quickCollection, setQuickCollection] = useState('Spectral');

  const filteredColors = useMemo(() => {
    if (!adminSearch.trim()) return savedColors;
    const q = adminSearch.toLowerCase();
    return savedColors.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.hex.toLowerCase().includes(q) ||
        c.collection.toLowerCase().includes(q)
    );
  }, [savedColors, adminSearch]);

  const totalColorsDisplay = 2474 + savedColors.length;
  const totalPalettesDisplay = 639 + savedPalettes.length;
  const totalAiRequests = 18400 + aiLogs.length;

  const handleExportReport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      range: dateRange,
      aiConnected: aiConfigured,
      totals: {
        colors: totalColorsDisplay,
        palettes: totalPalettesDisplay,
        pigmentRecipes: savedRecipes.length,
        aiRequests: totalAiRequests,
      },
      recentAuditLogs: auditLogs,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chromatica-admin-telemetry-report.json';
    a.click();
    URL.revokeObjectURL(url);
    addAuditLog('Exported Enterprise Telemetry Report');
    showToast('Exported Admin Telemetry Report JSON');
  };

  const handleQuickCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeHex(quickHex);
    addColor({
      name: quickName.trim() || norm,
      hex: norm,
      collection: quickCollection.trim() || 'Spectral',
      tags: ['admin-created'],
      favorite: false,
    });
    setShowQuickCreate(false);
    showToast(`Created "${quickName.trim() || norm}"`);
  };

  const selectSection = (sec: AdminSection) => {
    setActiveSection(sec);
    setMobileDrawerOpen(false);
  };

  const renderSidebarNav = () => (
    <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-gutter-md py-gutter-md flex flex-col gap-gutter-lg">
      {/* OVERVIEW */}
      <div className="flex flex-col gap-1">
        <span className="px-gutter-sm font-label text-label-sm uppercase text-text-muted">
          Overview
        </span>
        {(
          [
            ['overview', 'dashboard', 'Dashboard Overview'],
            ['analytics', 'monitoring', 'Analytics'],
            ['activity', 'history', 'Activity Center'],
          ] as const
        ).map(([id, icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => selectSection(id)}
            className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded font-body text-body-md text-left transition-colors ${
              activeSection === id
                ? 'bg-primary/25 border border-cyan/40 text-pure-white'
                : 'text-text-secondary hover:text-pure-white hover:bg-surface-glass/50'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[18px] ${
                activeSection === id ? 'text-cyan' : ''
              }`}
              aria-hidden="true"
            >
              {icon}
            </span>
            {label}
          </button>
        ))}
      </div>

      {/* COLOR MANAGEMENT */}
      <div className="flex flex-col gap-1">
        <span className="px-gutter-sm font-label text-label-sm uppercase text-text-muted">
          Color Management
        </span>
        <button
          type="button"
          onClick={() => selectSection('colors')}
          className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded font-body text-body-md text-left ${
            activeSection === 'colors'
              ? 'bg-primary/25 border border-cyan/40 text-pure-white'
              : 'text-text-secondary hover:text-pure-white hover:bg-surface-glass/50'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            palette
          </span>
          All Colors ({savedColors.length})
        </button>
        <button
          type="button"
          onClick={() => setShowQuickCreate(true)}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-text-secondary hover:text-pure-white hover:bg-surface-glass/50 font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add_circle
          </span>
          Add New Color
        </button>
        <button
          type="button"
          onClick={() => selectSection('categories')}
          className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded font-body text-body-md text-left ${
            activeSection === 'categories'
              ? 'bg-primary/25 border border-cyan/40 text-pure-white'
              : 'text-text-secondary hover:text-pure-white hover:bg-surface-glass/50'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            category
          </span>
          Categories, Tags &amp; Harmony
        </button>
      </div>

      {/* PALETTE & PIGMENT MANAGEMENT */}
      <div className="flex flex-col gap-1">
        <span className="px-gutter-sm font-label text-label-sm uppercase text-text-muted">
          Palettes &amp; Pigments
        </span>
        <button
          type="button"
          onClick={() => selectSection('palettes')}
          className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded font-body text-body-md text-left ${
            activeSection === 'palettes'
              ? 'bg-primary/25 border border-cyan/40 text-pure-white'
              : 'text-text-secondary hover:text-pure-white hover:bg-surface-glass/50'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            view_carousel
          </span>
          Palettes &amp; Collections
        </button>
        <button
          type="button"
          onClick={() => selectSection('pigments')}
          className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded font-body text-body-md text-left ${
            activeSection === 'pigments'
              ? 'bg-primary/25 border border-cyan/40 text-pure-white'
              : 'text-text-secondary hover:text-pure-white hover:bg-surface-glass/50'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            science
          </span>
          Pigment Library &amp; Recipes
        </button>
      </div>

      {/* AI MANAGEMENT */}
      <div className="flex flex-col gap-1">
        <span className="px-gutter-sm font-label text-label-sm uppercase text-cyan">
          AI Management
        </span>
        <button
          type="button"
          onClick={() => navigate('admin-ai')}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-pure-white hover:bg-surface-glass/60 font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-electric-violet text-[18px]" aria-hidden="true">
            neurology
          </span>
          AI Control Center
        </button>
        <button
          type="button"
          onClick={() => navigate('admin-ai')}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-text-secondary hover:text-pure-white hover:bg-surface-glass/50 font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            key
          </span>
          Providers &amp; Vault Status
        </button>
        <button
          type="button"
          onClick={() => navigate('admin-ai')}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-text-secondary hover:text-pure-white hover:bg-surface-glass/50 font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            tune
          </span>
          Models, Prompts &amp; Logs
        </button>
      </div>

      {/* CONTENT & USER MANAGEMENT */}
      <div className="flex flex-col gap-1">
        <span className="px-gutter-sm font-label text-label-sm uppercase text-text-muted">
          CMS &amp; Users
        </span>
        <button
          type="button"
          onClick={() => selectSection('cms')}
          className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded font-body text-body-md text-left ${
            activeSection === 'cms'
              ? 'bg-primary/25 border border-cyan/40 text-pure-white'
              : 'text-text-secondary hover:text-pure-white hover:bg-surface-glass/50'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            web
          </span>
          Homepage, Pages &amp; Media
        </button>
        <button
          type="button"
          onClick={() => selectSection('users')}
          className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded font-body text-body-md text-left ${
            activeSection === 'users'
              ? 'bg-primary/25 border border-cyan/40 text-pure-white'
              : 'text-text-secondary hover:text-pure-white hover:bg-surface-glass/50'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            group
          </span>
          Users, Roles &amp; Permissions
        </button>
      </div>

      {/* SYSTEM MANAGEMENT */}
      <div className="flex flex-col gap-1">
        <span className="px-gutter-sm font-label text-label-sm uppercase text-text-muted">
          System Management
        </span>
        <button
          type="button"
          onClick={() => selectSection('settings')}
          className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded font-body text-body-md text-left ${
            activeSection === 'settings'
              ? 'bg-primary/25 border border-cyan/40 text-pure-white'
              : 'text-text-secondary hover:text-pure-white hover:bg-surface-glass/50'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            settings
          </span>
          General, Branding &amp; Theme
        </button>
        <button
          type="button"
          onClick={() => selectSection('security')}
          className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded font-body text-body-md text-left ${
            activeSection === 'security'
              ? 'bg-primary/25 border border-cyan/40 text-pure-white'
              : 'text-text-secondary hover:text-pure-white hover:bg-surface-glass/50'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            shield_lock
          </span>
          Security, Backups &amp; Audit
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* LEFT SIDEBAR (PERSISTENT ENTERPRISE NAVIGATION) */}
      <aside className="hidden lg:flex lg:w-72 shrink-0 flex-col bg-surface-elevated/85 backdrop-blur-2xl border-r border-pure-white/10 min-h-screen">
        <div className="px-gutter-lg py-gutter-md border-b border-pure-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-gutter-sm text-left"
          >
            <ChromaticaLogo />
            <div>
              <span className="font-headline text-title-md tracking-wide block leading-tight">
                <span className="text-pure-white font-semibold">CHROMA</span>
                <span className="text-cyan font-semibold">TICA</span>
              </span>
              <span className="font-label text-label-sm uppercase text-text-muted block">
                Admin Control
              </span>
            </div>
          </button>
          <span className="px-2 py-0.5 rounded bg-primary/25 border border-electric-violet/40 font-mono text-mono-sm text-violet-80">
            Enterprise
          </span>
        </div>
        {renderSidebarNav()}
      </aside>

      {/* MOBILE DRAWER */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-surface-elevated border-r border-pure-white/15 flex flex-col h-full">
            <div className="px-gutter-lg py-gutter-md border-b border-pure-white/10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="flex items-center gap-gutter-sm text-left"
              >
                <ChromaticaLogo />
                <span className="font-headline text-title-md text-pure-white">CHROMATICA</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="text-text-secondary hover:text-pure-white"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            {renderSidebarNav()}
          </div>
          <div
            className="flex-1 bg-deep-black/70"
            onClick={() => setMobileDrawerOpen(false)}
          />
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP HEADER */}
        <header className="sticky top-0 z-40 bg-deep-black/80 backdrop-blur-2xl border-b border-pure-white/10 px-gutter-lg md:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Toggle admin navigation"
              className="lg:hidden p-gutter-xs rounded bg-surface-glass border border-pure-white/15 text-pure-white"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>
            <div>
              <span className="font-label text-label-sm uppercase text-cyan block">
                Chromatica Admin / {activeSection}
              </span>
              <h1 className="font-headline text-title-lg text-pure-white">Master Control Center</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="hidden sm:flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded bg-deep-black/80 border border-outline-subtle">
              <span className="material-symbols-outlined text-text-muted text-[16px]" aria-hidden="true">
                search
              </span>
              <input
                type="search"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="Global admin search..."
                className="bg-transparent border-0 text-body-md text-pure-white placeholder:text-text-muted focus:ring-0 p-0 w-44"
              />
            </div>

            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full border font-mono text-mono-sm ${
                aiConfigured
                  ? 'bg-success/15 border-success/35 text-success'
                  : 'bg-warning/15 border-warning/35 text-warning'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${aiConfigured ? 'bg-success' : 'bg-warning'}`}
              />
              {aiConfigured ? 'Gemini Connected' : 'Sample Telemetry'}
            </span>

            <button
              type="button"
              onClick={() => setShowQuickCreate(true)}
              className="inline-flex items-center gap-1 px-gutter-md py-1.5 rounded text-on-primary shadow-[0_0_18px_rgba(139,92,246,0.35)] hover:brightness-110"
              style={{ background: 'linear-gradient(135deg, #6D3BD7 0%, #B4136D 100%)' }}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span className="font-label text-label-sm uppercase">Quick Create</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('home')}
              className="px-gutter-sm py-1.5 rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-text-secondary hover:text-pure-white"
            >
              Studio Home
            </button>

            <div className="flex items-center gap-gutter-xs pl-1 pr-gutter-sm py-1 rounded-full bg-surface-glass border border-pure-white/12">
              <span className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-sm">
                EV
              </span>
              <span className="hidden sm:inline font-body text-body-md text-pure-white">
                Super Admin
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-xl">
          {/* TELEMETRY FILTER BAR */}
          <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 px-panel-pad py-gutter-md">
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-title-md text-pure-white">
                Enterprise Telemetry &amp; Operations
              </span>
              <span className="font-body text-body-md text-text-secondary">
                Live studio color, palette, pigment recipe, and Gemini request telemetry synchronized across your session.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <select
                aria-label="Date range"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="rounded bg-deep-black/80 border border-outline-subtle font-body text-body-md text-pure-white px-gutter-sm py-1.5"
              >
                <option>Last 30 Days</option>
                <option>Last 7 Days</option>
                <option>Quarter to Date</option>
              </select>
              <button
                type="button"
                onClick={handleExportReport}
                className="px-gutter-md py-1.5 rounded bg-cyan/15 border border-cyan/40 font-label text-label-sm uppercase text-cyan hover:bg-cyan/25"
              >
                Export Report
              </button>
            </div>
          </section>

          {activeSection === 'colors' && (
            <section className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-pure-white">
                  Registered Color Specimens ({filteredColors.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('color-library')}
                  className="font-label text-label-sm uppercase text-cyan"
                >
                  Open Color Library →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-mono-sm tabular-nums">
                  <thead className="text-text-muted border-b border-pure-white/10">
                    <tr>
                      <th className="py-2 pr-4">Swatch</th>
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">HEX</th>
                      <th className="py-2 pr-4">Collection</th>
                      <th className="py-2">Usage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-pure-white/10 text-pure-white">
                    {filteredColors.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 pr-4">
                          <span
                            className="inline-block w-6 h-6 rounded border border-pure-white/20"
                            style={{ backgroundColor: c.hex }}
                          />
                        </td>
                        <td className="py-2 pr-4 font-body text-body-md">{c.name}</td>
                        <td className="py-2 pr-4 text-cyan">{c.hex}</td>
                        <td className="py-2 pr-4 text-text-secondary">{c.collection}</td>
                        <td className="py-2">{c.usageCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeSection === 'palettes' && (
            <section className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <h2 className="font-headline text-title-lg text-pure-white">
                Palettes ({savedPalettes.length}) &amp; Curated Collections ({CURATED_COLLECTIONS.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {savedPalettes.map((p) => (
                  <div
                    key={p.id}
                    className="p-gutter-md rounded bg-surface-glass/50 border border-pure-white/10 flex flex-col gap-2"
                  >
                    <div className="flex justify-between">
                      <span className="font-title text-title-md text-pure-white">{p.name}</span>
                      <span className="font-mono text-mono-sm text-cyan">{p.harmony}</span>
                    </div>
                    <div className="flex h-6 rounded overflow-hidden">
                      {p.colors.map((c, idx) => (
                        <div key={idx} className="flex-1" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeSection === 'pigments' && (
            <section className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <h2 className="font-headline text-title-lg text-pure-white">
                Verified Pigments ({PIGMENTS.length}) &amp; Saved Recipes ({savedRecipes.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                {PIGMENTS.map((p) => (
                  <div
                    key={p.id}
                    className="p-gutter-sm rounded bg-surface-glass/50 border border-pure-white/10 flex items-center gap-2"
                  >
                    <span
                      className="w-6 h-6 rounded shrink-0"
                      style={{ backgroundColor: p.hex }}
                    />
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-pure-white truncate">{p.name}</p>
                      <p className="font-mono text-mono-sm text-text-muted">
                        {p.id} · {p.cat}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(activeSection === 'cms' ||
            activeSection === 'users' ||
            activeSection === 'settings' ||
            activeSection === 'security' ||
            activeSection === 'categories') && (
            <section className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <h2 className="font-headline text-title-lg text-pure-white capitalize">
                {activeSection} Configuration &amp; Governance
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md font-mono text-mono-sm">
                <div className="p-gutter-md rounded bg-surface-glass/50 border border-pure-white/10">
                  <span className="text-cyan block mb-1">Active Environment</span>
                  <span className="text-pure-white">Chromatica Studio Darkroom v2.4</span>
                </div>
                <div className="p-gutter-md rounded bg-surface-glass/50 border border-pure-white/10">
                  <span className="text-cyan block mb-1">Primary Operator</span>
                  <span className="text-pure-white">Elena V. · Super Admin</span>
                </div>
                <div className="p-gutter-md rounded bg-surface-glass/50 border border-pure-white/10">
                  <span className="text-cyan block mb-1">Security Policy</span>
                  <span className="text-success">Server-Side Secrets Enforced</span>
                </div>
              </div>
            </section>
          )}

          {/* 10 STATISTIC CARDS */}
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md">
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Total Colors
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">
                {totalColorsDisplay.toLocaleString()}
              </span>
              <span className="font-mono text-mono-sm text-cyan">
                {savedColors.length} in Active Library
              </span>
            </div>
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Total Palettes
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">
                {totalPalettesDisplay.toLocaleString()}
              </span>
              <span className="font-mono text-mono-sm text-cyan">
                {savedPalettes.length} Active Sets
              </span>
            </div>
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Total Pigments
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">
                {116 + PIGMENTS.length}
              </span>
              <span className="font-mono text-mono-sm text-text-muted">
                {savedRecipes.length} Saved Recipes
              </span>
            </div>
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Collections
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">24</span>
              <span className="font-mono text-mono-sm text-text-muted">10 Curated</span>
            </div>
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Gallery Assets
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">
                394
              </span>
              <span className="font-mono text-mono-sm text-text-muted">Media Store</span>
            </div>
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Registered Users
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">
                4,120
              </span>
              <span className="font-mono text-mono-sm text-text-muted">Enterprise Tier</span>
            </div>
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Active Users
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">
                812
              </span>
              <span className="font-mono text-mono-sm text-success">24h Telemetry</span>
            </div>
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                AI Requests
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">
                {totalAiRequests.toLocaleString()}
              </span>
              <span className="font-mono text-mono-sm text-violet-80">
                {aiLogs.length} Session Logs
              </span>
            </div>
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                AI Success Rate
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">
                98.4%
              </span>
              <span className="font-mono text-mono-sm text-text-muted">SLA Verified</span>
            </div>
            <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                API Consumption
              </span>
              <span className="font-headline text-headline-md text-pure-white tabular-nums">
                $342.10
              </span>
              <span className="font-mono text-mono-sm text-text-muted">Est. Monthly</span>
            </div>
          </section>

          {/* ANALYTICS CHARTS */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-7 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md uppercase text-pure-white">
                  AI Request Volume &amp; Creation Trends
                </span>
                <span className="font-mono text-mono-sm text-cyan">{dateRange}</span>
              </div>
              <svg viewBox="0 0 600 180" className="w-full h-44" aria-label="Analytics trend chart">
                <defs>
                  <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <line
                  x1="0"
                  y1="40"
                  x2="600"
                  y2="40"
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="4 4"
                />
                <line
                  x1="0"
                  y1="90"
                  x2="600"
                  y2="90"
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="4 4"
                />
                <line
                  x1="0"
                  y1="140"
                  x2="600"
                  y2="140"
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="4 4"
                />
                <path
                  d="M0,145 C80,130 140,115 210,100 C280,85 350,95 420,62 C490,32 540,42 600,24 L600,180 L0,180 Z"
                  fill="url(#chart-fill)"
                />
                <path
                  d="M0,145 C80,130 140,115 210,100 C280,85 350,95 420,62 C490,32 540,42 600,24"
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="2.5"
                />
                <path
                  d="M0,160 C90,150 160,138 240,124 C320,110 400,112 480,84 C530,68 570,74 600,58"
                  fill="none"
                  stroke="#8B5CF6"
                  strokeWidth="2"
                />
              </svg>
              <div className="flex flex-wrap gap-gutter-lg font-mono text-mono-sm text-text-secondary">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan" />
                  AI Requests
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-electric-violet" />
                  Color &amp; Palette Creations
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <span className="font-label text-label-md uppercase text-pure-white">
                Feature Usage &amp; Provider Status
              </span>
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between font-mono text-mono-sm">
                    <span className="text-pure-white">AI Color Generator</span>
                    <span className="text-cyan tabular-nums">42%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                    <div className="h-full bg-cyan" style={{ width: '42%' }} />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between font-mono text-mono-sm">
                    <span className="text-pure-white">AI Color Application</span>
                    <span className="text-electric-violet tabular-nums">28%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                    <div className="h-full bg-electric-violet" style={{ width: '28%' }} />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between font-mono text-mono-sm">
                    <span className="text-pure-white">Pigment &amp; Digital Mixing</span>
                    <span className="text-magenta tabular-nums">19%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                    <div className="h-full bg-magenta" style={{ width: '19%' }} />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between font-mono text-mono-sm">
                    <span className="text-pure-white">Color Harmony &amp; Library</span>
                    <span className="text-text-secondary tabular-nums">11%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                    <div className="h-full bg-navy-70" style={{ width: '11%' }} />
                  </div>
                </div>
              </div>

              <div className="pt-gutter-sm border-t border-pure-white/10 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-text-muted">
                  Provider Connection Status
                </span>
                <div className="flex items-center justify-between font-mono text-mono-sm">
                  <span className="text-pure-white">Google Gemini (Server SDK)</span>
                  <button
                    type="button"
                    onClick={() => navigate('admin-ai')}
                    className={`px-2 py-0.5 rounded ${
                      aiConfigured
                        ? 'bg-success/15 text-success'
                        : 'bg-warning/15 text-warning'
                    }`}
                  >
                    {aiConfigured ? 'Connected' : 'Configure in Secrets'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* DASHBOARD WIDGETS: POPULAR COLORS & AUDIT */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-6 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <span className="font-label text-label-md uppercase text-pure-white">
                Popular Colors &amp; Recently Added
              </span>
              <div className="grid grid-cols-2 gap-gutter-sm">
                {filteredColors.slice(0, 4).map((col) => (
                  <div
                    key={col.id}
                    className="p-gutter-sm rounded bg-surface-glass/55 border border-pure-white/10 flex items-center gap-gutter-sm"
                  >
                    <span
                      className="w-8 h-8 rounded shrink-0"
                      style={{ backgroundColor: col.hex }}
                    />
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-pure-white truncate">{col.name}</p>
                      <p className="font-mono text-mono-sm text-cyan tabular-nums">{col.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <span className="font-label text-label-md uppercase text-pure-white">
                Latest Administrative Actions (Live Audit)
              </span>
              <div className="flex flex-col gap-gutter-xs font-mono text-mono-sm">
                {auditLogs.slice(0, 5).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-gutter-sm rounded bg-surface-glass/50 border border-pure-white/10 gap-2"
                  >
                    <span className="text-pure-white truncate">
                      {entry.actor} · {entry.action}
                    </span>
                    <span className="text-text-muted shrink-0">{entry.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* QUICK CREATE MODAL */}
      {showQuickCreate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Create Color"
          className="fixed inset-0 z-50 bg-deep-black/80 backdrop-blur-md flex items-center justify-center p-gutter-lg"
        >
          <form
            onSubmit={handleQuickCreateSubmit}
            className="w-full max-w-md rounded-xl bg-surface-elevated border border-pure-white/15 p-panel-pad flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-pure-white">Quick Create Specimen</h2>
              <button
                type="button"
                onClick={() => setShowQuickCreate(false)}
                className="text-text-secondary hover:text-pure-white"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">Name</span>
              <input
                type="text"
                required
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                className="rounded bg-deep-black/80 border border-outline-subtle text-body-md text-pure-white px-gutter-sm py-2"
              />
            </label>
            <div className="flex items-center gap-gutter-md">
              <input
                type="color"
                value={normalizeHex(quickHex)}
                onChange={(e) => setQuickHex(e.target.value.toUpperCase())}
                className="w-12 h-12 rounded border border-pure-white/25 bg-transparent cursor-pointer"
              />
              <label className="flex-1 flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-text-secondary">HEX</span>
                <input
                  type="text"
                  value={quickHex}
                  onChange={(e) => setQuickHex(e.target.value)}
                  className="rounded bg-deep-black/80 border border-outline-subtle font-mono text-mono-md text-pure-white px-gutter-sm py-1.5"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-text-secondary">
                Collection
              </span>
              <input
                type="text"
                value={quickCollection}
                onChange={(e) => setQuickCollection(e.target.value)}
                className="rounded bg-deep-black/80 border border-outline-subtle text-body-md text-pure-white px-gutter-sm py-2"
              />
            </label>
            <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-pure-white/10">
              <button
                type="button"
                onClick={() => setShowQuickCreate(false)}
                className="px-gutter-md py-1.5 rounded bg-surface-glass text-text-secondary font-label text-label-sm uppercase"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-gutter-lg py-1.5 rounded text-on-primary font-label text-label-sm uppercase"
                style={{ background: 'linear-gradient(135deg, #6D3BD7 0%, #B4136D 100%)' }}
              >
                Create Specimen
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
