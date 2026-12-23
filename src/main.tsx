import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppRouter } from './app/AppRouter';
import { I18nProvider } from './i18n';
import { DebugPanel } from './shared/logging/DebugPanel';
import { ErrorBoundary } from './shared/logging/ErrorBoundary';
import { initClientLogging } from './shared/logging/logger';
import { RouteLogger } from './shared/logging/RouteLogger';
import { ThemeProvider } from './theme/ThemeProvider';
import './styles.css';

initClientLogging();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <ErrorBoundary>
        <ThemeProvider>
          <BrowserRouter>
            <RouteLogger />
            <AppRouter />
          </BrowserRouter>
        </ThemeProvider>
      </ErrorBoundary>
      <DebugPanel />
    </I18nProvider>
  </StrictMode>
);
