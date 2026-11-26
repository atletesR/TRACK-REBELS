import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AccountUser, TabType } from './types';
import { fetchCurrentUser } from './services/api';
import { HeaderNav } from './components/HeaderNav';
import { HomeScreen } from './components/HomeScreen';
import { EventsScreen } from './components/EventsScreen';
import { CommunitiesScreen } from './components/CommunitiesScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { AdminScreen } from './components/AdminScreen';
import { getSupabaseClient, hasSupabaseConfig } from './services/supabase';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('communities');
  const [user, setUser] = useState<AccountUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authCheckError, setAuthCheckError] = useState('');
  const [hasAuthSession, setHasAuthSession] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  useEffect(() => {
    let active = true;
    let requestId = 0;
    if (!hasSupabaseConfig()) {
      setAuthCheckError('Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en frontend/.env.local para habilitar las cuentas.');
      setAuthLoading(false);
      return () => { active = false; };
    }

    const syncSession = async (session: import('@supabase/supabase-js').Session | null) => {
      const currentRequest = ++requestId;
      if (!active) return;
      setHasAuthSession(Boolean(session));
      setAuthEmail(session?.user.email ?? '');
      setAuthCheckError('');
      if (!session) {
        setUser(null);
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      try {
        const account = await fetchCurrentUser();
        if (active && currentRequest === requestId) setUser(account);
      } catch {
        if (active && currentRequest === requestId) {
          setAuthCheckError('No se pudo comprobar el perfil. Revisa que el backend esté conectado a Supabase.');
          setUser(null);
        }
      } finally {
        if (active && currentRequest === requestId) setAuthLoading(false);
      }
    };

    const supabase = getSupabaseClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => { void syncSession(session); }, 0);
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      return syncSession(data.session);
    }).catch(() => {
      if (active) {
        setAuthCheckError('No se pudo comprobar tu sesión de Supabase.');
        setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const requireAuth = () => {
    setShowAuthPrompt(true);
  };

  const handleAuthChange = (account: AccountUser | null) => {
    setUser(account);
    setAuthCheckError('');
  };

  const renderActiveScreen = () => {
    switch (currentTab) {
      case 'home':
        return <HomeScreen onNavigate={setCurrentTab} user={user} onRequireAuth={requireAuth} />;
      case 'events':
        return <EventsScreen user={user} onRequireAuth={requireAuth} />;
      case 'communities':
        return <CommunitiesScreen user={user} onRequireAuth={requireAuth} />;
      case 'profile':
        return (
          <ProfileScreen
            user={user}
            authLoading={authLoading}
            authCheckError={authCheckError}
            hasAuthSession={hasAuthSession}
            authEmail={authEmail}
            onAuthChange={handleAuthChange}
          />
        );
      case 'admin':
        return user?.role === 'ADMIN'
          ? <AdminScreen />
          : <section className="px-4 py-12 text-center"><h1 className="text-xl font-bold">Acceso restringido</h1><p className="mt-2 text-sm text-[#6f6f6a]">Esta sección es solo para administradores.</p></section>;
      default:
        return <HomeScreen onNavigate={setCurrentTab} user={user} onRequireAuth={requireAuth} />;
    }
  };

  return (
    <div className="app-shell min-h-screen bg-[#f5f5f1]">
      <HeaderNav
        currentTab={currentTab}
        user={user}
        onTabChange={(tab) => {
          setCurrentTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="app-main relative mx-auto min-h-[700px] w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            {renderActiveScreen()}
          </motion.div>
        </AnimatePresence>
      </main>
      {showAuthPrompt && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171717]/45 p-4"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setShowAuthPrompt(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-prompt-title"
            className="surface-card w-full max-w-sm p-6"
          >
            <h2 id="auth-prompt-title" className="text-xl font-bold text-[#171717]">
              Inicia sesión para continuar
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6f6f6a]">
              Puedes explorar el contenido. Para participar, reaccionar o inscribirte necesitas una cuenta.
            </p>
            <div className="mt-6 grid gap-2">
              <button
                onClick={() => {
                  setShowAuthPrompt(false);
                  setCurrentTab('profile');
                }}
                className="rounded-sm bg-[#0157a2] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#034579] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2"
              >
                Iniciar sesión o registrarme
              </button>
              <button
                onClick={() => setShowAuthPrompt(false)}
                className="rounded-sm px-4 py-3 text-sm font-semibold text-[#6f6f6a] transition-colors hover:bg-[#e8f1f8] hover:text-[#0157a2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
              >
                Seguir explorando
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
