import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  INITIAL_COLORS,
  INITIAL_PALETTES,
  SavedColorItem,
  SavedPaletteItem,
} from '../data/chromaticaData';

export type StudioRoute =
  | 'home'
  | 'digital-mixing'
  | 'pigment-mixing'
  | 'ai-generator'
  | 'ai-application'
  | 'color-harmony'
  | 'color-library'
  | 'admin'
  | 'admin-ai';

export interface SavedPigmentRecipe {
  id: string;
  name: string;
  hex: string;
  pigments: { id: string; ml: number }[];
  createdAt: string;
}

export interface AiLogEntry {
  id: string;
  provider: string;
  feature: string;
  latencyMs: number;
  status: 'Success' | 'Error' | 'Sample';
  timestamp: string;
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  time: string;
}

export interface PromptTemplate {
  id: string;
  name: string;
  status: 'Default' | 'Active';
  content: string;
}

interface ChromaticaContextValue {
  route: StudioRoute;
  navigate: (r: StudioRoute) => void;
  savedColors: SavedColorItem[];
  addColor: (c: Omit<SavedColorItem, 'id' | 'createdAt' | 'usageCount'>) => void;
  toggleColorFavorite: (id: string) => void;
  savedPalettes: SavedPaletteItem[];
  addPalette: (p: Omit<SavedPaletteItem, 'id' | 'createdAt'>) => void;
  savedRecipes: SavedPigmentRecipe[];
  addRecipe: (r: Omit<SavedPigmentRecipe, 'id' | 'createdAt'>) => void;
  aiLogs: AiLogEntry[];
  logAiRequest: (entry: Omit<AiLogEntry, 'id' | 'timestamp'>) => void;
  auditLogs: AuditEntry[];
  addAuditLog: (action: string) => void;
  promptTemplates: PromptTemplate[];
  updatePromptTemplate: (id: string, content: string) => void;
  addPromptTemplate: (name: string, content: string) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  aiConfigured: boolean | null;
  refreshAiHealth: () => Promise<boolean>;
}

const ChromaticaContext = createContext<ChromaticaContextValue | null>(null);

const STORAGE_KEY = 'chromatica_studio_state_v1';

const ROUTE_LIST: StudioRoute[] = [
  'home',
  'digital-mixing',
  'pigment-mixing',
  'ai-generator',
  'ai-application',
  'color-harmony',
  'color-library',
  'admin',
  'admin-ai',
];

function getInitialRoute(): StudioRoute {
  const hash = window.location.hash.replace('#', '') as StudioRoute;
  return ROUTE_LIST.includes(hash) ? hash : 'home';
}

export const ChromaticaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<StudioRoute>(getInitialRoute);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  const [savedColors, setSavedColors] = useState<SavedColorItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.savedColors)) return parsed.savedColors;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_COLORS;
  });

  const [savedPalettes, setSavedPalettes] = useState<SavedPaletteItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.savedPalettes)) return parsed.savedPalettes;
      }
    } catch {
      // ignore
    }
    return INITIAL_PALETTES;
  });

  const [savedRecipes, setSavedRecipes] = useState<SavedPigmentRecipe[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.savedRecipes)) return parsed.savedRecipes;
      }
    } catch {
      // ignore
    }
    return [
      {
        id: 'r1',
        name: 'Veridian Mineral Mix',
        hex: '#2E6F5E',
        pigments: [
          { id: 'PB29', ml: 20 },
          { id: 'PY74', ml: 15 },
          { id: 'PW6', ml: 10 },
        ],
        createdAt: 'Dec 08',
      },
    ];
  });

  const [aiLogs, setAiLogs] = useState<AiLogEntry[]>([
    {
      id: 'req_init_01',
      provider: 'Google Gemini',
      feature: 'Palette Generator',
      latencyMs: 640,
      status: 'Sample',
      timestamp: '12m ago',
    },
    {
      id: 'req_init_02',
      provider: 'Google Gemini',
      feature: 'Object Detection',
      latencyMs: 810,
      status: 'Sample',
      timestamp: '35m ago',
    },
  ]);

  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([
    { id: 'a1', actor: 'Elena V.', action: 'Updated Homepage Hero', time: '12m ago' },
    { id: 'a2', actor: 'Marcus K.', action: 'Published Pigment #PB29', time: '48m ago' },
    { id: 'a3', actor: 'System', action: 'Scheduled Backup Check', time: '2h ago' },
  ]);

  const [promptTemplates, setPromptTemplates] = useState<PromptTemplate[]>([
    {
      id: 'pt1',
      name: 'Palette Synthesis v2.4',
      status: 'Default',
      content:
        'You are Chromatica AI, an expert optical color scientist and luxury digital palette designer. Return balanced, WCAG-verified HEX palettes.',
    },
    {
      id: 'pt2',
      name: 'Material Recolor Prompt',
      status: 'Active',
      content:
        'You are a computer vision material segmentation engine for Chromatica AI Color Application Studio.',
    },
    {
      id: 'pt3',
      name: 'Color Assistant Refiner',
      status: 'Active',
      content:
        'You are Chromatica Color Assistant. Refine palettes while preserving chromatic balance and contrast.',
    },
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ savedColors, savedPalettes, savedRecipes })
      );
    } catch {
      // ignore
    }
  }, [savedColors, savedPalettes, savedRecipes]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const refreshAiHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/ai/health');
      const data = await res.json();
      const ok = Boolean(data.configured);
      setAiConfigured(ok);
      return ok;
    } catch {
      setAiConfigured(false);
      return false;
    }
  }, []);

  useEffect(() => {
    refreshAiHealth();
  }, [refreshAiHealth]);

  const navigate = useCallback((r: StudioRoute) => {
    setRoute(r);
    window.location.hash = r;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const addAuditLog = useCallback((action: string) => {
    setAuditLogs((prev) => [
      { id: 'aud_' + Date.now(), actor: 'Elena V.', action, time: 'Just now' },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const addColor = useCallback(
    (c: Omit<SavedColorItem, 'id' | 'createdAt' | 'usageCount'>) => {
      const newItem: SavedColorItem = {
        ...c,
        id: 'col_' + Date.now(),
        createdAt: new Date().toISOString().slice(0, 10),
        usageCount: 1,
      };
      setSavedColors((prev) => [newItem, ...prev]);
      addAuditLog(`Added color ${c.name} (${c.hex})`);
    },
    [addAuditLog]
  );

  const toggleColorFavorite = useCallback((id: string) => {
    setSavedColors((prev) =>
      prev.map((c) => (c.id === id ? { ...c, favorite: !c.favorite } : c))
    );
  }, []);

  const addPalette = useCallback(
    (p: Omit<SavedPaletteItem, 'id' | 'createdAt'>) => {
      const newPal: SavedPaletteItem = {
        ...p,
        id: 'pal_' + Date.now(),
        createdAt: 'Today',
      };
      setSavedPalettes((prev) => [newPal, ...prev]);
      addAuditLog(`Saved palette "${p.name}"`);
    },
    [addAuditLog]
  );

  const addRecipe = useCallback(
    (r: Omit<SavedPigmentRecipe, 'id' | 'createdAt'>) => {
      const newRec: SavedPigmentRecipe = {
        ...r,
        id: 'rec_' + Date.now(),
        createdAt: 'Today',
      };
      setSavedRecipes((prev) => [newRec, ...prev]);
      addAuditLog(`Saved pigment mixture "${r.name}" (${r.hex})`);
    },
    [addAuditLog]
  );

  const logAiRequest = useCallback((entry: Omit<AiLogEntry, 'id' | 'timestamp'>) => {
    setAiLogs((prev) => [
      {
        ...entry,
        id: 'req_' + Math.random().toString(36).slice(2, 8),
        timestamp: 'Just now',
      },
      ...prev.slice(0, 19),
    ]);
  }, []);

  const updatePromptTemplate = useCallback(
    (id: string, content: string) => {
      setPromptTemplates((prev) =>
        prev.map((pt) => (pt.id === id ? { ...pt, content } : pt))
      );
      addAuditLog(`Updated AI prompt template ${id}`);
    },
    [addAuditLog]
  );

  const addPromptTemplate = useCallback(
    (name: string, content: string) => {
      setPromptTemplates((prev) => [
        ...prev,
        { id: 'pt_' + Date.now(), name, status: 'Active', content },
      ]);
      addAuditLog(`Created prompt template "${name}"`);
    },
    [addAuditLog]
  );

  return (
    <ChromaticaContext.Provider
      value={{
        route,
        navigate,
        savedColors,
        addColor,
        toggleColorFavorite,
        savedPalettes,
        addPalette,
        savedRecipes,
        addRecipe,
        aiLogs,
        logAiRequest,
        auditLogs,
        addAuditLog,
        promptTemplates,
        updatePromptTemplate,
        addPromptTemplate,
        toastMessage,
        showToast,
        aiConfigured,
        refreshAiHealth,
      }}
    >
      {children}
    </ChromaticaContext.Provider>
  );
};

export function useChromatica(): ChromaticaContextValue {
  const ctx = useContext(ChromaticaContext);
  if (!ctx) {
    throw new Error('useChromatica must be used inside ChromaticaProvider');
  }
  return ctx;
}
