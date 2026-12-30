import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { applyAccessibilityClasses, useSettings } from './hooks/useSettings';
import { DashboardPage } from './pages/DashboardPage';
import { GamesPage } from './pages/GamesPage';
import { InstructionsPage } from './pages/InstructionsPage';
import { LandingPage } from './pages/LandingPage';
import { SettingsPage } from './pages/SettingsPage';

// Lazy-load heavy MediaPipe / Phaser / Analytics routes for faster initial page load
const HandTrackerPage = lazy(() =>
  import('./pages/HandTrackerPage').then((m) => ({ default: m.HandTrackerPage }))
);
const GamePlayPage = lazy(() =>
  import('./pages/GamePlayPage').then((m) => ({ default: m.GamePlayPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-slate-300">
      <Loader2 className="h-7 w-7 animate-spin text-purple-400" />
      <p className="text-xs font-medium tracking-wide text-slate-400">Loading module…</p>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function AccessibilitySync() {
  const { settings } = useSettings();
  useEffect(() => {
    applyAccessibilityClasses(settings.accessibility);
  }, [settings.accessibility]);
  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <AccessibilitySync />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/dashboard"
            element={
              <AppShell>
                <DashboardPage />
              </AppShell>
            }
          />
          <Route
            path="/games"
            element={
              <AppShell>
                <GamesPage />
              </AppShell>
            }
          />
          <Route
            path="/play/:gameId"
            element={
              <AppShell>
                <Suspense fallback={<RouteLoadingFallback />}>
                  <GamePlayPage />
                </Suspense>
              </AppShell>
            }
          />
          <Route
            path="/hand-tracker"
            element={
              <AppShell>
                <Suspense fallback={<RouteLoadingFallback />}>
                  <HandTrackerPage />
                </Suspense>
              </AppShell>
            }
          />
          <Route path="/pose-tracker" element={<Navigate to="/hand-tracker" replace />} />
          <Route
            path="/analytics"
            element={
              <AppShell>
                <Suspense fallback={<RouteLoadingFallback />}>
                  <AnalyticsPage />
                </Suspense>
              </AppShell>
            }
          />
          <Route
            path="/instructions"
            element={
              <AppShell>
                <InstructionsPage />
              </AppShell>
            }
          />
          <Route
            path="/settings"
            element={
              <AppShell>
                <SettingsPage />
              </AppShell>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
