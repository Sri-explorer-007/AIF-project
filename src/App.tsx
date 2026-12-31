import { useCallback, useEffect, useState } from 'react';
import { authFetch, logOut, restoreSession } from './lib/firebase.ts';
import { getCanonicalRole, type CanonicalRole, type PublicBootstrapData, type UserProfile } from './lib/types.ts';
import { LoadingScreen } from './components/ui/LoadingScreen.tsx';
import { ErrorBoundary } from './components/ui/ErrorBoundary.tsx';
import { ToastProvider, useToast } from './components/ui/Toast.tsx';
import { PublicSite, type PublicPageKey } from './components/public/PublicSite.tsx';
import { VisitorRegisterPage } from './components/public/VisitorRegisterPage.tsx';
import { LoginPortal } from './components/auth/LoginPortal.tsx';
import { AdminLogin } from './components/auth/AdminLogin.tsx';
import { RegistrationHub } from './components/forms/RegistrationHub.tsx';
import { StartupApplicationWizard } from './components/forms/StartupApplicationWizard.tsx';
import { PortalShell } from './components/portal/PortalShell.tsx';

type AppView = 'public' | 'login' | 'admin-login' | 'register' | 'startup-apply' | 'visitor-register' | 'portal';

const FALLBACK_PUBLIC_DATA: PublicBootstrapData = {
  facilities: [],
  startups: [],
  mentors: [],
  partners: [],
  events: [],
  gallery: [],
  announcements: [],
  content: [],
  stats: { startupsCount: 0, mentorsCount: 0, facilitiesCount: 0, eventsCount: 0 },
};

const BOOTSTRAP_CACHE_KEY = 'aif_public_bootstrap_v2';

function readCachedBootstrap(): PublicBootstrapData | null {
  try {
    const raw = sessionStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data?: PublicBootstrapData; ts?: number };
    if (parsed?.data && Array.isArray(parsed.data.startups)) return parsed.data;
    return null;
  } catch {
    return null;
  }
}

function getInitialVisitorQrToken(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('visitor_qr') || '').trim();
  } catch {
    return '';
  }
}

function AifApplication() {
  const { notify } = useToast();

  const [initialVisitorQr] = useState<string>(() => getInitialVisitorQrToken());
  const [authReady, setAuthReady] = useState(false);
  const [bootstrapReady, setBootstrapReady] = useState<boolean>(() => Boolean(readCachedBootstrap()));
  const [bootstrapLoading, setBootstrapLoading] = useState<boolean>(() => !readCachedBootstrap());
  const [bootstrapError, setBootstrapError] = useState<string>('');
  const [fontsReady, setFontsReady] = useState(false);
  const [loaderRevealing, setLoaderRevealing] = useState(false);
  const [loaderDismissed, setLoaderDismissed] = useState<boolean>(() => Boolean(getInitialVisitorQrToken()));

  const [view, setView] = useState<AppView>(() => (getInitialVisitorQrToken() ? 'visitor-register' : 'public'));
  const [portalInitialMode, setPortalInitialMode] = useState<CanonicalRole | undefined>(undefined);
  const [publicPage, setPublicPage] = useState<PublicPageKey>('home');
  const [registerCategory, setRegisterCategory] = useState<string | undefined>(undefined);
  const [publicData, setPublicData] = useState<PublicBootstrapData>(
    () => readCachedBootstrap() || FALLBACK_PUBLIC_DATA,
  );
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  const fetchPublicBootstrap = useCallback(async () => {
    setBootstrapError('');
    try {
      const res = await fetch('/api/public/bootstrap');
      if (res.ok) {
        const fresh = (await res.json()) as PublicBootstrapData;
        setPublicData(fresh);
        try {
          sessionStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify({ data: fresh, ts: Date.now() }));
        } catch {
          // Ignore quota errors cleanly
        }
      } else {
        setBootstrapError('Unable to load the latest updates from the server.');
      }
    } catch {
      setBootstrapError('Connection issue while refreshing content. Showing saved data.');
    } finally {
      setBootstrapLoading(false);
      setBootstrapReady(true);
    }
  }, []);

  const syncUserProfile = useCallback(async () => {
    try {
      const res = await authFetch('/api/me');
      if (res.ok) {
        const json = await res.json();
        setCurrentUser(json.user);
        return json.user as UserProfile;
      }
    } catch {
      // User not signed in or network unavailable
    }
    setCurrentUser(null);
    return null;
  }, []);

  useEffect(() => {
    fetchPublicBootstrap();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => setFontsReady(true)).catch(() => setFontsReady(true));
    } else {
      setFontsReady(true);
    }

    let active = true;
    restoreSession()
      .then((user) => {
        if (!active) return;
        setCurrentUser(user);
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });

    return () => {
      active = false;
    };
  }, [fetchPublicBootstrap]);

  const openCommonLogin = () => {
    setView('login');
    window.scrollTo({ top: 0 });
  };

  const openAdminLogin = () => {
    setView('admin-login');
    window.scrollTo({ top: 0 });
  };

  const openVisitorRegister = () => {
    setView('visitor-register');
    window.scrollTo({ top: 0 });
  };

  const openIncubatorApply = () => {
    setView('startup-apply');
    window.scrollTo({ top: 0 });
  };

  const openPortalForUser = (user: UserProfile | null, preferredMode?: CanonicalRole) => {
    if (!user) {
      openCommonLogin();
      return;
    }
    const role = preferredMode || getCanonicalRole(user.roles);
    setPortalInitialMode(role);
    setView('portal');
    window.scrollTo({ top: 0 });
  };

  const handleSignOut = async () => {
    await logOut();
    setCurrentUser(null);
    setPortalInitialMode(undefined);
    setView('public');
    setPublicPage('home');
    notify('Signed out successfully.', 'info');
  };

  const isAppReady = authReady && bootstrapReady && fontsReady;

  return (
    <>
      {!loaderDismissed && (
        <LoadingScreen
          isReady={isAppReady}
          onStartReveal={() => setLoaderRevealing(true)}
          onFadeComplete={() => setLoaderDismissed(true)}
        />
      )}

      <div
        aria-hidden={!loaderRevealing && !loaderDismissed}
        className={`transition-opacity duration-700 ease-out ${
          loaderRevealing || loaderDismissed
            ? 'opacity-100'
            : 'opacity-0 pointer-events-none select-none'
        } ${!loaderDismissed ? 'pointer-events-none select-none' : ''}`}
      >
        {view === 'public' && (
          <PublicSite
            data={publicData}
            loading={bootstrapLoading}
            loadError={bootstrapError}
            onRetryLoad={fetchPublicBootstrap}
            currentUser={currentUser}
            activePage={publicPage}
            onNavigate={setPublicPage}
            onOpenRegister={(cat) => {
              if (cat === 'visitor') {
                openVisitorRegister();
                return;
              }
              setRegisterCategory(cat);
              setView('startup-apply');
              window.scrollTo({ top: 0 });
            }}
            onOpenStartupApply={openIncubatorApply}
            onOpenPortal={() => openPortalForUser(currentUser)}
            onSignIn={openCommonLogin}
            onOpenAdminLogin={openAdminLogin}
          />
        )}

        {view === 'login' && (
          <LoginPortal
            currentUser={currentUser}
            onAuthenticated={async () => {
              const u = await syncUserProfile();
              if (u) openPortalForUser(u);
              return u;
            }}
            onOpenIncubatorApply={openIncubatorApply}
            onOpenVisitorRegister={openVisitorRegister}
            onOpenAdminLogin={openAdminLogin}
            onOpenPortal={() => openPortalForUser(currentUser)}
            onBack={() => {
              setView('public');
              window.scrollTo({ top: 0 });
            }}
          />
        )}

        {view === 'admin-login' && (
          <AdminLogin
            onAuthenticated={syncUserProfile}
            onAdminApproved={() => {
              setPortalInitialMode('admin');
              setView('portal');
              window.scrollTo({ top: 0 });
            }}
            onGoUserPortal={openCommonLogin}
            onBackHome={() => {
              setView('public');
              window.scrollTo({ top: 0 });
            }}
          />
        )}

        {view === 'visitor-register' && (
          <VisitorRegisterPage
            qrCodeToken={initialVisitorQr}
            onBack={() => {
              try {
                if (window.location.search.includes('visitor_qr=')) {
                  window.history.replaceState({}, '', window.location.pathname);
                }
              } catch {
                // ignore
              }
              setView('public');
              window.scrollTo({ top: 0 });
            }}
            onOpenLogin={openCommonLogin}
          />
        )}

        {view === 'register' && (
          <RegistrationHub
            initialCategory={registerCategory}
            currentUser={currentUser}
            onBack={() => {
              setView('public');
              window.scrollTo({ top: 0 });
            }}
            onSignIn={openCommonLogin}
            onSuccessPortal={() => openPortalForUser(currentUser)}
          />
        )}

        {view === 'startup-apply' && (
          <StartupApplicationWizard
            currentUser={currentUser}
            onBack={() => {
              setView(currentUser ? 'portal' : 'public');
              window.scrollTo({ top: 0 });
            }}
            onSignIn={openCommonLogin}
            onSubmitted={() => openPortalForUser(currentUser, 'incubator')}
          />
        )}

        {view === 'portal' && currentUser && (
          <PortalShell
            user={currentUser}
            initialMode={portalInitialMode}
            onProfileUpdated={setCurrentUser}
            onBackHome={() => {
              fetchPublicBootstrap();
              setView('public');
              setPublicPage('home');
              window.scrollTo({ top: 0 });
            }}
            onSignOut={handleSignOut}
            onOpenStartupApply={openIncubatorApply}
          />
        )}

        {view === 'portal' && !currentUser && (
          <LoginPortal
            currentUser={null}
            onAuthenticated={async () => {
              const u = await syncUserProfile();
              if (u) openPortalForUser(u);
              return u;
            }}
            onOpenIncubatorApply={openIncubatorApply}
            onOpenVisitorRegister={openVisitorRegister}
            onOpenAdminLogin={openAdminLogin}
            onOpenPortal={openCommonLogin}
            onBack={() => setView('public')}
          />
        )}
      </div>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AifApplication />
      </ToastProvider>
    </ErrorBoundary>
  );
}
