import React, { useState } from 'react';
import { ChromaticaLogo } from './ChromaticaLogo';
import { StudioRoute, useChromatica } from '../context/ChromaticaContext';

const NAV_ITEMS: { route: StudioRoute; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'digital-mixing', label: 'Digital Mixing' },
  { route: 'pigment-mixing', label: 'Pigment Mixing' },
  { route: 'ai-generator', label: 'AI Color Generator' },
  { route: 'ai-application', label: 'AI Color Application' },
  { route: 'color-harmony', label: 'Color Harmony' },
  { route: 'color-library', label: 'Color Library' },
];

export const TopNav: React.FC = () => {
  const { route, navigate } = useChromatica();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (r: StudioRoute) => {
    setMobileOpen(false);
    navigate(r);
  };

  return (
    <header className="sticky top-0 z-50 bg-deep-black/80 backdrop-blur-2xl border-b border-pure-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
      <div className="max-w-[1440px] mx-auto px-gutter-lg md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-lg">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-gutter-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan rounded text-left"
          aria-label="Chromatica Home"
        >
          <ChromaticaLogo />
          <span className="font-headline text-title-md tracking-wide whitespace-nowrap">
            <span className="text-pure-white font-semibold">CHROMA</span>
            <span className="text-cyan font-semibold">TICA</span>
          </span>
        </button>

        <nav aria-label="Studio navigation" className="hidden xl:flex items-center gap-gutter-lg">
          {NAV_ITEMS.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`font-body text-body-md whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'text-cyan font-medium border-b-2 border-cyan pb-gutter-xs'
                    : 'text-text-secondary hover:text-pure-white pb-gutter-xs border-b-2 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="hidden sm:inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded bg-surface-glass/70 border border-pure-white/15 font-label text-label-sm uppercase text-text-secondary hover:text-cyan hover:border-cyan/50 transition-colors whitespace-nowrap shrink-0"
            title="Protected Admin Control Center"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              shield_lock
            </span>
            <span>Admin</span>
          </button>

          {route === 'home' ? (
            <button
              type="button"
              onClick={() => handleNav('digital-mixing')}
              className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary border border-electric-violet/50 shadow-[0_0_24px_rgba(139,92,246,0.35),inset_0_1px_0_rgba(255,255,255,0.22)] hover:bg-electric-violet hover:shadow-[0_0_32px_rgba(139,92,246,0.55)] transition-all whitespace-nowrap shrink-0"
            >
              <span className="font-label text-label-lg">Start Creating</span>
            </button>
          ) : (
            <div className="flex items-center gap-gutter-sm pl-gutter-xs pr-gutter-md py-gutter-xs rounded-full bg-surface-glass/75 border border-pure-white/12">
              <span className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-sm">
                EV
              </span>
              <span className="hidden sm:inline font-body text-body-md text-pure-white whitespace-nowrap">
                Elena V.
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="xl:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-surface-glass/75 border border-pure-white/15 text-pure-white"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="xl:hidden border-t border-pure-white/10 bg-surface-elevated/95 backdrop-blur-2xl px-gutter-lg py-gutter-lg">
          <nav className="flex flex-col gap-gutter-md" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`text-left font-body text-body-md ${
                  route === item.route ? 'text-cyan font-medium' : 'text-text-secondary hover:text-pure-white'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="text-left font-body text-body-md text-violet-80 hover:text-pure-white pt-gutter-xs border-t border-pure-white/10"
            >
              Admin Control Center
            </button>
            <button
              type="button"
              onClick={() => handleNav('admin-ai')}
              className="text-left font-body text-body-md text-violet-80 hover:text-pure-white"
            >
              Admin AI Control Center
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
