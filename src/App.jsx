import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';

// Electron loads the renderer from a local file path. BrowserRouter would treat
// that filesystem path as an application route and render PageNotFound.
// Use hash-based routing only for the desktop file:// build; keep normal URLs
// for the web/PWA and native Capacitor builds.
const Router = window.location.protocol === 'file:' ? HashRouter : BrowserRouter;
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
// Add page imports here
import Home from '@/pages/Home';
import PWAInstallPrompt from '@/components/voice/PWAInstallPrompt';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin, isOffline } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (!isOffline && (isLoadingPublicSettings || isLoadingAuth)) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError && !isOffline) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      {/* Add your page Route elements here */}
      <Route path="/" element={<Home />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function OfflineStatus() {
  const { isOffline } = useAuth();
  if (!isOffline) return null;
  return (
    <div className="fixed bottom-3 left-1/2 z-[100] -translate-x-1/2 rounded-full border border-amber-400/30 bg-slate-950/95 px-3 py-1.5 text-[11px] font-medium text-amber-200 shadow-lg pointer-events-none">
      Offline mode · local audio and saved presets available
    </div>
  );
}

function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
        <PWAInstallPrompt />
        <OfflineStatus />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App