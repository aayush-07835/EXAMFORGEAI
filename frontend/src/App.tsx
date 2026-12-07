import React from 'react';
import { MotionConfig } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';
import { ToastContainer } from './components/common/ToastContainer';
import { AppLayout } from './layouts/AppLayout';
const LandingPage = React.lazy(() =>
  import('./pages/Landing/LandingPage').then((module) => ({ default: module.LandingPage })),
);
const LoginPage = React.lazy(() =>
  import('./pages/Login/LoginPage').then((module) => ({ default: module.LoginPage })),
);
const RegisterPage = React.lazy(() =>
  import('./pages/Register/RegisterPage').then((module) => ({ default: module.RegisterPage })),
);
const DashboardPage = React.lazy(() =>
  import('./pages/Dashboard/DashboardPage').then((module) => ({ default: module.DashboardPage })),
);
const GeneratorPage = React.lazy(() =>
  import('./pages/Generator/GeneratorPage').then((module) => ({ default: module.GeneratorPage })),
);
const LibraryPage = React.lazy(() =>
  import('./pages/Library/LibraryPage').then((module) => ({ default: module.LibraryPage })),
);
const PracticePage = React.lazy(() =>
  import('./pages/Practice/PracticePage').then((module) => ({ default: module.PracticePage })),
);
const SettingsPage = React.lazy(() =>
  import('./pages/Settings/SettingsPage').then((module) => ({ default: module.SettingsPage })),
);

function AppRouter() {
  const { route, isAuthenticated, preferences } = useApp();

  const renderContent = () => {
    if (route === '/') {
      return <LandingPage />;
    }
    if (route === '/login') {
      return isAuthenticated ? (
        <AppLayout>
          <DashboardPage />
        </AppLayout>
      ) : (
        <LoginPage />
      );
    }
    if (route === '/register') {
      return isAuthenticated ? (
        <AppLayout>
          <DashboardPage />
        </AppLayout>
      ) : (
        <RegisterPage />
      );
    }

    if (!isAuthenticated) {
      return <LoginPage />;
    }

    return (
      <AppLayout>
        {route === '/dashboard' && <DashboardPage />}
        {route === '/generate' && <GeneratorPage />}
        {route === '/library' && <LibraryPage />}
        {route === '/practice' && <PracticePage />}
        {route === '/settings' && <SettingsPage />}
      </AppLayout>
    );
  };

  return (
    <MotionConfig reducedMotion={preferences.reducedMotion ? 'always' : 'user'}>
      <React.Suspense fallback={<div className="p-6 text-sm text-slate-500" role="status">Loading page…</div>}>
        {renderContent()}
      </React.Suspense>
      <ToastContainer />
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ToastProvider>
  );
}
