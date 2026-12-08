import React, { useState } from 'react';
import { ChromaticaLogo } from '../components/ChromaticaLogo';
import { useChromatica } from '../context/ChromaticaContext';

export const AdminAIControlCenter: React.FC = () => {
  const {
    navigate,
    aiLogs,
    logAiRequest,
    promptTemplates,
    updatePromptTemplate,
    addPromptTemplate,
    aiConfigured,
    refreshAiHealth,
    addAuditLog,
    showToast,
  } = useChromatica();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('Google Gemini');
  const [endpointUrl, setEndpointUrl] = useState(
    'https://generativelanguage.googleapis.com/v1beta'
  );
  const [projectOrgId, setProjectOrgId] = useState('chromatica-studio-prod');

  const [isTesting, setIsTesting] = useState(false);
  const [diagResult, setDiagResult] = useState<{
    tested: boolean;
    ok: boolean;
    latencyMs: number | null;
    sample: string;
    error?: string;
  }>({
    tested: false,
    ok: false,
    latencyMs: null,
    sample: '',
  });

  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [showNewTemplate, setShowNewTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateContent, setNewTemplateContent] = useState('');

  const geminiLogs = aiLogs.filter((l) => l.provider === 'Google Gemini');
  const geminiErrors = geminiLogs.filter((l) => l.status === 'Error').length;

  const runDiagnostic = async () => {
    setIsTesting(true);
    try {
      const res = await fetch('/api/ai/test', { method: 'POST' });
      const data = await res.json();
      await refreshAiHealth();
      if (res.ok && data.ok) {
        setDiagResult({
          tested: true,
          ok: true,
          latencyMs: data.latencyMs ?? 120,
          sample: data.sample || 'OK',
        });
        logAiRequest({
          provider: 'Google Gemini',
          feature: 'Diagnostic Ping',
          latencyMs: data.latencyMs ?? 120,
          status: 'Success',
        });
        addAuditLog(`Verified Gemini diagnostic (${data.latencyMs}ms)`);
        showToast(`Gemini diagnostic passed in ${data.latencyMs}ms`);
      } else {
        setDiagResult({
          tested: true,
          ok: false,
          latencyMs: data.latencyMs ?? 0,
          sample: '',
          error: data.error || 'Server secret not configured.',
        });
        logAiRequest({
          provider: 'Google Gemini',
          feature: 'Diagnostic Ping',
          latencyMs: data.latencyMs ?? 0,
          status: 'Error',
        });
        showToast('Diagnostic check reported missing or invalid server key');
      }
    } catch (err) {
      setDiagResult({
        tested: true,
        ok: false,
        latencyMs: 0,
        sample: '',
        error: err instanceof Error ? err.message : 'Network error during diagnostic.',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const scrollToSection = (id: string) => {
    setMobileDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const renderSidebar = () => (
    <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-gutter-md py-gutter-md flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-1">
        <span className="px-gutter-sm font-label text-label-sm uppercase text-text-muted">
          Overview
        </span>
        <button
          type="button"
          onClick={() => navigate('admin')}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-text-secondary hover:text-pure-white hover:bg-surface-glass/50 font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            dashboard
          </span>
          Dashboard Overview
        </button>
      </div>

      <div className="flex flex-col gap-1">
        <span className="px-gutter-sm font-label text-label-sm uppercase text-cyan">
          AI Management
        </span>
        <button
          type="button"
          onClick={() => scrollToSection('providers')}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded bg-primary/25 border border-cyan/40 text-pure-white font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-cyan text-[18px]" aria-hidden="true">
            neurology
          </span>
          AI Provider Management
        </button>
        <button
          type="button"
          onClick={() => scrollToSection('api-config')}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-text-secondary hover:text-pure-white hover:bg-surface-glass/50 font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            key
          </span>
          Server Vault Configuration
        </button>
        <button
          type="button"
          onClick={() => scrollToSection('features')}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-text-secondary hover:text-pure-white hover:bg-surface-glass/50 font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            hub
          </span>
          AI Feature Assignment
        </button>
        <button
          type="button"
          onClick={() => scrollToSection('prompts')}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-text-secondary hover:text-pure-white hover:bg-surface-glass/50 font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            description
          </span>
          Prompt Templates
        </button>
        <button
          type="button"
          onClick={() => scrollToSection('logs')}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-text-secondary hover:text-pure-white hover:bg-surface-glass/50 font-body text-body-md text-left"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            receipt_long
          </span>
          AI Usage, Billing &amp; Logs
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* LEFT SIDEBAR */}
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
        {renderSidebar()}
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
            {renderSidebar()}
          </div>
          <div
            className="flex-1 bg-deep-black/70"
            onClick={() => setMobileDrawerOpen(false)}
          />
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0">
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
                Chromatica Admin / AI Management
              </span>
              <h1 className="font-headline text-title-lg text-pure-white">
                AI Intelligence Control Center
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span
              className={`inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full border font-mono text-mono-sm ${
                aiConfigured
                  ? 'bg-success/15 border-success/35 text-success'
                  : 'bg-warning/15 border-warning/35 text-warning'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${aiConfigured ? 'bg-success' : 'bg-warning'}`}
              />
              {aiConfigured
                ? 'Server Secret Vault Active'
                : 'Backend Secret Storage Required'}
            </span>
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
          {/* PROVIDER DASHBOARD */}
          <section id="providers" className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-pure-white">
                  AI Provider Management
                </h2>
                <p className="font-body text-body-md text-text-secondary">
                  Server-managed AI providers. Credentials reside strictly in server-side Secrets and are never exposed in frontend source or localStorage.
                </p>
              </div>
              <button
                type="button"
                onClick={runDiagnostic}
                disabled={isTesting}
                className="px-gutter-md py-1.5 rounded bg-cyan/15 border border-cyan/40 font-label text-label-sm uppercase text-cyan hover:bg-cyan/25"
              >
                {isTesting ? 'Verifying...' : 'Ping Active Provider'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
              {/* Google Gemini */}
              <div className="rounded-lg bg-surface-elevated/65 border border-cyan/40 p-panel-pad flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-pure-white">Google Gemini</span>
                  <span
                    className={`px-2 py-0.5 rounded font-mono text-mono-sm ${
                      aiConfigured
                        ? 'bg-success/15 text-success'
                        : 'bg-warning/15 text-warning'
                    }`}
                  >
                    {aiConfigured ? 'Connected' : 'Not Configured'}
                  </span>
                </div>
                <p className="font-mono text-mono-sm text-text-secondary">
                  Model: gemini-4-hydrogen
                </p>
                <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                  Requests: {geminiLogs.length} · Errors: {geminiErrors}
                </p>
                <div className="grid grid-cols-2 gap-gutter-xs pt-gutter-xs border-t border-pure-white/10">
                  <button
                    type="button"
                    onClick={() => setSelectedProvider('Google Gemini')}
                    className="py-1 rounded bg-primary/30 border border-electric-violet/40 font-label text-label-sm uppercase text-pure-white"
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    disabled={isTesting}
                    onClick={runDiagnostic}
                    className="py-1 rounded bg-surface-glass border border-pure-white/10 font-label text-label-sm uppercase text-cyan hover:border-cyan"
                  >
                    Test
                  </button>
                </div>
              </div>

              {/* OpenAI */}
              <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-pure-white">OpenAI</span>
                  <span className="px-2 py-0.5 rounded bg-surface-glass font-mono text-mono-sm text-text-muted">
                    Standby
                  </span>
                </div>
                <p className="font-mono text-mono-sm text-text-secondary">
                  Model: gpt-4o (Template)
                </p>
                <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                  Requests: 0 · Errors: 0
                </p>
                <div className="grid grid-cols-2 gap-gutter-xs pt-gutter-xs border-t border-pure-white/10">
                  <button
                    type="button"
                    onClick={() => setSelectedProvider('OpenAI')}
                    className="py-1 rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-pure-white"
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      showToast('Primary inference is routed through server Google Gemini SDK.')
                    }
                    className="py-1 rounded bg-surface-glass border border-pure-white/10 font-label text-label-sm uppercase text-text-secondary"
                  >
                    Standby
                  </button>
                </div>
              </div>

              {/* Anthropic Claude */}
              <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-pure-white">Anthropic Claude</span>
                  <span className="px-2 py-0.5 rounded bg-surface-glass font-mono text-mono-sm text-text-muted">
                    Standby
                  </span>
                </div>
                <p className="font-mono text-mono-sm text-text-secondary">
                  Model: claude-3-7-sonnet
                </p>
                <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                  Requests: 0 · Errors: 0
                </p>
                <div className="grid grid-cols-2 gap-gutter-xs pt-gutter-xs border-t border-pure-white/10">
                  <button
                    type="button"
                    onClick={() => setSelectedProvider('Anthropic Claude')}
                    className="py-1 rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-pure-white"
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      showToast('Primary inference is routed through server Google Gemini SDK.')
                    }
                    className="py-1 rounded bg-surface-glass border border-pure-white/10 font-label text-label-sm uppercase text-text-secondary"
                  >
                    Standby
                  </button>
                </div>
              </div>

              {/* Compatible API */}
              <div className="rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-pure-white">Compatible API</span>
                  <span className="px-2 py-0.5 rounded bg-surface-glass font-mono text-mono-sm text-text-muted">
                    Disabled
                  </span>
                </div>
                <p className="font-mono text-mono-sm text-text-secondary">
                  Custom OpenAI-Compatible
                </p>
                <p className="font-mono text-mono-sm text-text-muted tabular-nums">
                  Requests: 0 · Errors: 0
                </p>
                <div className="grid grid-cols-2 gap-gutter-xs pt-gutter-xs border-t border-pure-white/10">
                  <button
                    type="button"
                    onClick={() => setSelectedProvider('Custom Endpoint')}
                    className="py-1 rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-pure-white"
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast('Custom endpoint routing requires backend deploy config.')}
                    className="py-1 rounded bg-surface-glass border border-pure-white/10 font-label text-label-sm uppercase text-text-secondary"
                  >
                    Disabled
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* SERVER VAULT ENVIRONMENT & CONNECTION TEST CENTER */}
          <section
            id="api-config"
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start"
          >
            <div className="lg:col-span-7 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md uppercase text-pure-white">
                  Server Provider &amp; Secret Vault Environment
                </span>
                <span className="font-mono text-mono-sm text-cyan">Server-Side Secrets Only</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase text-text-secondary">
                    Active Provider
                  </span>
                  <select
                    value={selectedProvider}
                    onChange={(e) => setSelectedProvider(e.target.value)}
                    className="rounded bg-deep-black/80 border border-outline-subtle font-body text-body-md text-pure-white px-gutter-sm py-2"
                  >
                    <option>Google Gemini</option>
                    <option>OpenAI</option>
                    <option>Anthropic Claude</option>
                    <option>Custom Endpoint</option>
                  </select>
                </label>

                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase text-text-secondary">
                    Vault Secret Status
                  </span>
                  <div className="flex items-center justify-between rounded bg-deep-black/80 border border-outline-subtle px-gutter-sm py-2 font-mono text-mono-sm">
                    <span className={aiConfigured ? 'text-success' : 'text-warning'}>
                      {aiConfigured
                        ? 'GEMINI_API_KEY Active'
                        : 'Set GEMINI_API_KEY in Settings > Secrets'}
                    </span>
                    <span className="material-symbols-outlined text-cyan text-[16px]" aria-hidden="true">
                      verified_user
                    </span>
                  </div>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase text-text-secondary">
                    API Endpoint
                  </span>
                  <input
                    type="text"
                    value={endpointUrl}
                    onChange={(e) => setEndpointUrl(e.target.value)}
                    className="rounded bg-deep-black/80 border border-outline-subtle font-mono text-mono-sm text-pure-white px-gutter-sm py-2"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase text-text-secondary">
                    Project / Org ID
                  </span>
                  <input
                    type="text"
                    value={projectOrgId}
                    onChange={(e) => setProjectOrgId(e.target.value)}
                    className="rounded bg-deep-black/80 border border-outline-subtle font-mono text-mono-sm text-pure-white px-gutter-sm py-2"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-pure-white/10">
                <span className="font-mono text-mono-sm text-text-muted">
                  Keys are injected exclusively into server process.env via platform Secrets
                </span>
                <div className="flex gap-gutter-xs">
                  <button
                    type="button"
                    disabled={isTesting}
                    onClick={runDiagnostic}
                    className="px-gutter-md py-1.5 rounded bg-surface-glass border border-pure-white/15 font-label text-label-sm uppercase text-cyan hover:border-cyan"
                  >
                    Test Connection
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addAuditLog(`Updated routing metadata for ${selectedProvider}`);
                      showToast('Saved provider routing metadata');
                    }}
                    className="px-gutter-md py-1.5 rounded text-on-primary font-label text-label-sm uppercase"
                    style={{ background: 'linear-gradient(135deg, #6D3BD7 0%, #B4136D 100%)' }}
                  >
                    Save Metadata
                  </button>
                </div>
              </div>
            </div>

            {/* CONNECTION TEST CENTER */}
            <div className="lg:col-span-5 rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md">
              <span className="font-label text-label-md uppercase text-pure-white">
                Connection Test Center
              </span>
              <div className="p-gutter-md rounded-md bg-deep-black/75 border border-pure-white/10 font-mono text-mono-sm flex flex-col gap-gutter-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Auth Check:</span>
                  <span className={aiConfigured ? 'text-success' : 'text-warning'}>
                    {aiConfigured ? 'Server Secret Present' : 'Missing GEMINI_API_KEY'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Endpoint Verify:</span>
                  <span
                    className={
                      !diagResult.tested
                        ? 'text-text-muted'
                        : diagResult.ok
                          ? 'text-success'
                          : 'text-error'
                    }
                  >
                    {!diagResult.tested
                      ? 'Not Tested'
                      : diagResult.ok
                        ? `OK (${diagResult.sample})`
                        : 'Failed'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Model Availability:</span>
                  <span className="text-pure-white">gemini-4-hydrogen</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Measured Latency:</span>
                  <span className="text-cyan">
                    {diagResult.latencyMs !== null ? `${diagResult.latencyMs} ms` : '— ms'}
                  </span>
                </div>
                {diagResult.error && (
                  <p className="text-error pt-1 border-t border-pure-white/10">
                    {diagResult.error}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={isTesting}
                onClick={runDiagnostic}
                className="w-full py-gutter-sm rounded bg-cyan/15 border border-cyan/40 font-label text-label-sm uppercase text-cyan hover:bg-cyan/25 disabled:opacity-60"
              >
                {isTesting ? 'Running Diagnostic...' : 'Run Diagnostic Request'}
              </button>
            </div>
          </section>

          {/* AI FEATURE ASSIGNMENT (5 SERVICES) */}
          <section
            id="features"
            className="rounded-lg bg-surface-elevated/65 backdrop-blur-2xl border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-md"
          >
            <span className="font-label text-label-md uppercase text-pure-white">
              AI Feature Assignment &amp; Routing
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-gutter-sm">
              <div className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-cyan">
                  A. AI Color Generator
                </span>
                <p className="font-mono text-mono-sm text-pure-white">Gemini 4 · Max 10</p>
                <span className="font-mono text-mono-sm text-text-muted">Text + Image Ref</span>
              </div>
              <div className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-cyan">
                  B. AI Color Application
                </span>
                <p className="font-mono text-mono-sm text-pure-white">Vision + Seg + Edit</p>
                <span className="font-mono text-mono-sm text-text-muted">Max 25 MB Image</span>
              </div>
              <div className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-cyan">
                  C. Color Assistant
                </span>
                <p className="font-mono text-mono-sm text-pure-white">Gemini 4 Refiner</p>
                <span className="font-mono text-mono-sm text-text-muted">System Prompt v2.4</span>
              </div>
              <div className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-cyan">
                  D. Pigment Intelligence
                </span>
                <p className="font-mono text-mono-sm text-pure-white">Kubelka-Munk Engine</p>
                <span className="font-mono text-mono-sm text-text-muted">12 CI Pigments</span>
              </div>
              <div className="p-gutter-md rounded-md bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-cyan">
                  E. Harmony Assistant
                </span>
                <p className="font-mono text-mono-sm text-pure-white">OKLCH + 3D Gamut</p>
                <span className="font-mono text-mono-sm text-text-muted">7 Geometry Modes</span>
              </div>
            </div>
          </section>

          {/* PROMPT TEMPLATES & AI LOGS */}
          <section id="logs" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div
              id="prompts"
              className="lg:col-span-5 rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md uppercase text-pure-white">
                  Prompt Template Center
                </span>
                <button
                  type="button"
                  onClick={() => setShowNewTemplate((s) => !s)}
                  className="font-label text-label-sm uppercase text-cyan"
                >
                  + New Template
                </button>
              </div>

              {showNewTemplate && (
                <div className="p-gutter-sm rounded bg-deep-black/80 border border-cyan/40 flex flex-col gap-2">
                  <input
                    type="text"
                    value={newTemplateName}
                    onChange={(e) => setNewTemplateName(e.target.value)}
                    placeholder="Template name..."
                    className="rounded bg-surface-glass border border-outline-subtle text-body-md text-pure-white px-2 py-1"
                  />
                  <textarea
                    rows={2}
                    value={newTemplateContent}
                    onChange={(e) => setNewTemplateContent(e.target.value)}
                    placeholder="System prompt content..."
                    className="rounded bg-surface-glass border border-outline-subtle text-body-md text-pure-white px-2 py-1"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewTemplate(false)}
                      className="font-label text-label-sm uppercase text-text-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (newTemplateName.trim() && newTemplateContent.trim()) {
                          addPromptTemplate(newTemplateName.trim(), newTemplateContent.trim());
                          setNewTemplateName('');
                          setNewTemplateContent('');
                          setShowNewTemplate(false);
                          showToast('Added prompt template');
                        }
                      }}
                      className="px-2 py-1 rounded bg-primary text-on-primary font-label text-label-sm uppercase"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-gutter-xs font-mono text-mono-sm">
                {promptTemplates.map((pt) => {
                  const isEditing = editingTemplateId === pt.id;
                  return (
                    <div
                      key={pt.id}
                      className="p-gutter-sm rounded bg-surface-glass/55 border border-pure-white/10 flex flex-col gap-2"
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-pure-white">{pt.name}</span>
                        <div className="flex items-center gap-2">
                          <span
                            className={
                              pt.status === 'Default' ? 'text-cyan' : 'text-text-muted'
                            }
                          >
                            {pt.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                updatePromptTemplate(pt.id, editingDraft);
                                setEditingTemplateId(null);
                                showToast(`Saved "${pt.name}"`);
                              } else {
                                setEditingTemplateId(pt.id);
                                setEditingDraft(pt.content);
                              }
                            }}
                            className="font-label text-label-sm uppercase text-cyan"
                          >
                            {isEditing ? 'Save' : 'Edit'}
                          </button>
                        </div>
                      </div>
                      {isEditing ? (
                        <textarea
                          rows={3}
                          value={editingDraft}
                          onChange={(e) => setEditingDraft(e.target.value)}
                          className="w-full rounded bg-deep-black/80 border border-cyan/50 text-body-md text-pure-white p-2 font-body"
                        />
                      ) : (
                        <p className="font-body text-body-md text-text-secondary line-clamp-2">
                          {pt.content}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-lg bg-surface-elevated/65 border border-pure-white/12 p-panel-pad flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md uppercase text-pure-white">
                  AI Usage &amp; Request Logs
                </span>
                <span className="font-mono text-mono-sm text-text-muted">No Secrets Logged</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-mono-sm tabular-nums">
                  <thead className="text-text-muted border-b border-pure-white/10">
                    <tr>
                      <th className="py-1.5 pr-3">Request ID</th>
                      <th className="py-1.5 pr-3">Provider</th>
                      <th className="py-1.5 pr-3">Feature</th>
                      <th className="py-1.5 pr-3">Latency</th>
                      <th className="py-1.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-pure-white/10 text-pure-white">
                    {aiLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2 pr-3 text-cyan">{log.id}</td>
                        <td className="py-2 pr-3">{log.provider}</td>
                        <td className="py-2 pr-3">{log.feature}</td>
                        <td className="py-2 pr-3">{log.latencyMs} ms</td>
                        <td
                          className={`py-2 ${
                            log.status === 'Success'
                              ? 'text-success'
                              : log.status === 'Error'
                                ? 'text-error'
                                : 'text-text-muted'
                          }`}
                        >
                          {log.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
