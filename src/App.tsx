/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ChromaticaProvider, useChromatica } from './context/ChromaticaContext';
import { TopNav } from './components/TopNav';
import { Toast } from './components/Toast';
import { Homepage } from './pages/Homepage';
import { DigitalMixingStudio } from './pages/DigitalMixingStudio';
import { PigmentMixingStudio } from './pages/PigmentMixingStudio';
import { ColorHarmonyExplorer } from './pages/ColorHarmonyExplorer';
import { AIColorGenerator } from './pages/AIColorGenerator';
import { AIColorApplicationStudio } from './pages/AIColorApplicationStudio';
import { ColorLibraryGallery } from './pages/ColorLibraryGallery';
import { AdminControlCenter } from './pages/AdminControlCenter';
import { AdminAIControlCenter } from './pages/AdminAIControlCenter';

const StudioRouter: React.FC = () => {
  const { route } = useChromatica();
  const isAdminRoute = route === 'admin' || route === 'admin-ai';

  const renderPage = () => {
    switch (route) {
      case 'home':
        return <Homepage />;
      case 'digital-mixing':
        return <DigitalMixingStudio />;
      case 'pigment-mixing':
        return <PigmentMixingStudio />;
      case 'color-harmony':
        return <ColorHarmonyExplorer />;
      case 'ai-generator':
        return <AIColorGenerator />;
      case 'ai-application':
        return <AIColorApplicationStudio />;
      case 'color-library':
        return <ColorLibraryGallery />;
      case 'admin':
        return <AdminControlCenter />;
      case 'admin-ai':
        return <AdminAIControlCenter />;
      default:
        return <Homepage />;
    }
  };

  if (isAdminRoute) {
    return (
      <>
        {renderPage()}
        <Toast />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav />
      {renderPage()}
      <Toast />
    </div>
  );
};

export default function App() {
  return (
    <ChromaticaProvider>
      <StudioRouter />
    </ChromaticaProvider>
  );
}
