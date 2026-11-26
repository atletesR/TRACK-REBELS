import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  CircleUserRound,
  Clock3,
  Edit3,
  FileCheck2,
  LogIn,
  LogOut,
  ShieldCheck,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  createAccountProfile,
  fetchMyCoachApplication,
  fetchCoachEnrollments,
  fetchCoaches,
  fetchCurrentUser,
  fetchEvents,
  fetchMyCourses,
  logout,
  submitCoachApplication,
} from '../services/api';
import { getSupabaseClient } from '../services/supabase';
import { AccountUser, Coach, CoachApplication, Course, SportsEvent } from '../types';

interface ProfileScreenProps {
  user: AccountUser | null;
  authLoading: boolean;
  authCheckError: string;
  hasAuthSession: boolean;
  authEmail: string;
  onAuthChange: (user: AccountUser | null) => void;
}

type AuthMode = 'login' | 'register' | 'verify' | 'complete-profile';

const MAX_COACH_EVIDENCE_SIZE = 10 * 1024 * 1024;
const COACH_EVIDENCE_TYPES = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const COACH_DISCIPLINES = [
  'Atletismo',
  'Running',
  'Ciclismo',
  'Natación',
  'Fútbol',
  'Gimnasio',
  'Trail Running',
  'Otros deportes',
];

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  authLoading,
  authCheckError,
  hasAuthSession,
  authEmail,
  onAuthChange,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [authError, setAuthError] = useState('');
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [prefilledName, setPrefilledName] = useState('');
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState(user?.name ?? '');
  const [isEditingName, setIsEditingName] = useState(false);
  const [profileCourses, setProfileCourses] = useState<Course[]>([]);
  const [profileEvents, setProfileEvents] = useState<SportsEvent[]>([]);
  const [coachEnrollments, setCoachEnrollments] = useState<Course[]>([]);
  const [coachProfile, setCoachProfile] = useState<Coach | null>(null);
  const [coachApplication, setCoachApplication] = useState<CoachApplication | null>(null);
  const [showCoachApplicationForm, setShowCoachApplicationForm] = useState(false);
  const [applicationSpecialty, setApplicationSpecialty] = useState('');
  const [applicationExperience, setApplicationExperience] = useState('');
  const [applicationDisciplines, setApplicationDisciplines] = useState<string[]>([]);
  const [applicationBio, setApplicationBio] = useState('');
  const [applicationEvidence, setApplicationEvidence] = useState<File | null>(null);
  const [applicationSaving, setApplicationSaving] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileLoadError, setProfileLoadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (authCheckError) {
      if (authMode === 'complete-profile') setAuthMode(null);
      return;
    }
    if (hasAuthSession && !user && !authLoading) {
      setPendingEmail(authEmail);
      setAuthMode('complete-profile');
    }
  }, [authCheckError, authEmail, authLoading, authMode, hasAuthSession, user]);

  useEffect(() => {
    if (!hasAuthSession) {
      setPrefilledName('');
      return;
    }

    getSupabaseClient().auth.getSession().then(({ data }) => {
      const metadataName = data.session?.user?.user_metadata?.full_name
        ?? data.session?.user?.user_metadata?.name
        ?? '';
      setPrefilledName(String(metadataName).trim());
    }).catch(() => setPrefilledName(''));
  }, [hasAuthSession]);

  useEffect(() => {
    if (!user) {
      setNameDraft('');
      setProfilePhoto(null);
      setProfileCourses([]);
      setProfileEvents([]);
      setCoachEnrollments([]);
      setCoachProfile(null);
      setCoachApplication(null);
      return;
    }

    const storedPhoto = localStorage.getItem('trackrebels.profile.photo');
    const storedLastEdited = Number(localStorage.getItem('trackrebels.profile.nameLastEdited') ?? '0');

    setNameDraft(user.name);
    setProfilePhoto(storedPhoto ?? null);

    if (storedLastEdited > 0 && Date.now() - storedLastEdited > 30 * 24 * 60 * 60 * 1000) {
      localStorage.removeItem('trackrebels.profile.nameLastEdited');
    }

    setProfileLoading(true);
    setProfileLoadError('');
    const coursesRequest = user.role === 'COACH' ? fetchCoachEnrollments() : fetchMyCourses();
    const coachesRequest = user.role === 'COACH' ? fetchCoaches() : Promise.resolve([]);
    Promise.all([coursesRequest, fetchEvents(), coachesRequest])
      .then(([courses, events, coaches]) => {
        setProfileCourses(user.role === 'COACH' ? [] : courses);
        setProfileEvents(events.filter(event => event.isInscribed));
        setCoachEnrollments(user.role === 'COACH' ? courses : []);
        setCoachProfile(user.role === 'COACH'
          ? coaches.find(coach => coach.id === user.coachId) ?? null
          : null);
      })
      .catch(failure => {
        setProfileCourses([]);
        setProfileEvents([]);
        setCoachEnrollments([]);
        setProfileLoadError(failure instanceof Error ? failure.message : 'No se pudo cargar el panel del perfil.');
      })
      .finally(() => setProfileLoading(false));

    if (user.role === 'USER') {
      fetchMyCoachApplication()
        .then(setCoachApplication)
        .catch(failure => setProfileLoadError(
          failure instanceof Error ? failure.message : 'No se pudo consultar la solicitud de entrenador.',
        ));
    } else {
      setCoachApplication(null);
    }
  }, [user]);

  const canEditName = () => {
    const lastEdited = Number(localStorage.getItem('trackrebels.profile.nameLastEdited') ?? '0');
    if (!lastEdited) return true;
    return Date.now() - lastEdited > 30 * 24 * 60 * 60 * 1000;
  };

  const handleNameSave = async () => {
    const trimmedName = nameDraft.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setAuthError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (!canEditName()) {
      setAuthError('Ya editaste tu nombre en este mes. Inténtalo de nuevo más tarde.');
      return;
    }

    setWorking(true);
    setAuthError('');
    try {
      const updatedUser = await createAccountProfile(trimmedName);
      onAuthChange(updatedUser);
      localStorage.setItem('trackrebels.profile.nameLastEdited', String(Date.now()));
      setNotice(`Tu nombre se actualizó a ${updatedUser.name}.`);
      setIsEditingName(false);
    } catch (failure) {
      setAuthError(failure instanceof Error ? failure.message : 'No se pudo actualizar tu nombre.');
    } finally {
      setWorking(false);
    }
  };

  const handleProfilePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) return;
      setProfilePhoto(result);
      localStorage.setItem('trackrebels.profile.photo', result);
      setNotice('Foto de perfil guardada.');
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleCoachEvidenceChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;
    if (!COACH_EVIDENCE_TYPES.has(file.type)) {
      setAuthError('Adjunta una foto JPG/PNG o un documento PDF.');
      return;
    }
    if (file.size > MAX_COACH_EVIDENCE_SIZE) {
      setAuthError('El documento debe pesar hasta 10 MB.');
      return;
    }
    setAuthError('');
    setApplicationEvidence(file);
  };

  const handleCoachApplicationSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!applicationEvidence) {
      setAuthError('Adjunta una foto o PDF que acredite tu experiencia como entrenador.');
      return;
    }
    if (!applicationDisciplines.length) {
      setAuthError('Selecciona al menos una disciplina deportiva.');
      return;
    }

    setApplicationSaving(true);
    setAuthError('');
    setNotice('');
    try {
      const application = await submitCoachApplication({
        specialty: applicationSpecialty.trim(),
        experienceYears: Number(applicationExperience),
        disciplines: applicationDisciplines,
        bio: applicationBio.trim(),
      }, applicationEvidence);
      setCoachApplication(application);
      setShowCoachApplicationForm(false);
      setApplicationEvidence(null);
      setNotice('Tu solicitud de entrenador se envió para revisión.');
    } catch (failure) {
      setAuthError(failure instanceof Error ? failure.message : 'No se pudo enviar la solicitud.');
    } finally {
      setApplicationSaving(false);
    }
  };

  const handleAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    setNotice('');
    setWorking(true);
    const form = new FormData(event.currentTarget);

    try {
      if (authMode === 'register') {
        const email = String(form.get('email') ?? '').trim().toLowerCase();
        const password = String(form.get('password') ?? '');
        const { data, error } = await getSupabaseClient().auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.user) throw new Error('Supabase no devolvió la cuenta creada.');
        if (data.session) {
          await getSupabaseClient().auth.signOut();
          throw new Error('La confirmación por correo está desactivada. Activa la confirmación y configura la plantilla OTP en Supabase.');
        }
        setPendingEmail(email);
        setAuthMode('verify');
        setNotice(`Enviamos un código de verificación a ${email}.`);
        return;
      }

      if (authMode === 'login') {
        const email = String(form.get('email') ?? '').trim().toLowerCase();
        const password = String(form.get('password') ?? '');
        const { error } = await getSupabaseClient().auth.signInWithPassword({ email, password });
        if (error) throw error;
        const account = await fetchCurrentUser();
        if (account) {
          onAuthChange(account);
          setAuthMode(null);
          setNotice(`Hola, ${account.name}. Tu sesión está iniciada.`);
        } else {
          setPendingEmail(email);
          setAuthMode('complete-profile');
        }
        return;
      }

      if (authMode === 'verify') {
        const token = String(form.get('token') ?? '').trim();
        const { data, error } = await getSupabaseClient().auth.verifyOtp({
          email: pendingEmail,
          token,
          type: 'email',
        });
        if (error) throw error;
        if (!data.session) throw new Error('El código se validó, pero no se creó una sesión. Inténtalo otra vez.');
        setAuthMode('complete-profile');
        setNotice('Correo verificado. Completa tu perfil para terminar el registro.');
        return;
      }

      if (authMode === 'complete-profile') {
        const name = String(form.get('name') ?? '').trim();
        const account = await createAccountProfile(name);
        onAuthChange(account);
        setAuthMode(null);
        setNotice(`¡Bienvenido a Track Rebels, ${account.name}!`);
      }
    } catch (failure) {
      setAuthError(failure instanceof Error ? failure.message : 'No se pudo completar el acceso.');
    } finally {
      setWorking(false);
    }
  };

  const resendCode = async () => {
    setAuthError('');
    setNotice('');
    setWorking(true);
    try {
      const { error } = await getSupabaseClient().auth.resend({ type: 'signup', email: pendingEmail });
      if (error) throw error;
      setNotice(`Enviamos otro código a ${pendingEmail}.`);
    } catch (failure) {
      setAuthError(failure instanceof Error ? failure.message : 'No se pudo reenviar el código.');
    } finally {
      setWorking(false);
    }
  };

  const handleLogout = async () => {
    setAuthError('');
    setNotice('');
    setWorking(true);
    try {
      await logout();
      onAuthChange(null);
      setAuthMode(null);
      setNotice('Has cerrado sesión.');
    } catch (failure) {
      setAuthError(failure instanceof Error ? failure.message : 'No se pudo cerrar la sesión.');
    } finally {
      setWorking(false);
    }
  };

  const modeTitle = authMode === 'login'
    ? 'Inicia sesión'
    : authMode === 'register'
      ? 'Crea tu cuenta'
      : authMode === 'verify'
        ? 'Verifica tu correo'
        : 'Completa tu perfil';

  return (
    <div className="mx-auto w-full max-w-3xl space-y-7 px-4 pb-24 pt-7 sm:px-6">
      <section className="surface-card flex items-center gap-4 p-5 sm:p-7">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#deded8] bg-[#f5f5f1] text-[#6f6f6a]">
          {user ? (
            <span className="text-xl font-bold text-[#0157a2]" aria-hidden="true">
              {user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}
            </span>
          ) : (
            <CircleUserRound className="h-9 w-9" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#171717]">Mi perfil</h1>
          {authLoading ? (
            <p className="mt-1 text-sm text-[#6f6f6a]" role="status">Comprobando sesión...</p>
          ) : user ? (
            <>
              <p className="mt-1 truncate text-sm font-semibold text-[#171717]">{user.name}</p>
              <p className="truncate text-sm text-[#6f6f6a]">{user.email}</p>
            </>
          ) : hasAuthSession ? (
            <p className="mt-1 truncate text-sm text-[#6f6f6a]">{authEmail}</p>
          ) : (
            <p className="mt-1 text-sm text-[#6f6f6a]">Inicia sesión o crea una cuenta para participar.</p>
          )}
        </div>
        {hasAuthSession && (
          <button
            onClick={handleLogout}
            disabled={working}
            className="flex h-10 shrink-0 items-center gap-2 rounded-sm border border-[#deded8] px-3 text-sm font-semibold text-[#6f6f6a] transition-colors hover:border-[#0157a2] hover:bg-[#e8f1f8] hover:text-[#0157a2] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
          >
            <LogOut className="h-4 w-4" />
            <span>Cerrar sesión</span>
          </button>
        )}
      </section>

      {authCheckError && (
        <p role="alert" className="rounded-sm border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {authCheckError}
        </p>
      )}
      {authError && (
        <p role="alert" className="rounded-sm border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {authError}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-sm border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      {!authLoading && !user && (
        <section className="surface-card p-5 sm:p-7">
          {authMode ? (
            <form onSubmit={handleAuth} className="mx-auto max-w-md space-y-4">
              <div>
                <h2 className="text-xl font-bold text-[#171717]">{modeTitle}</h2>
                <p className="mt-1 text-sm text-[#6f6f6a]">
                  {authMode === 'login' && 'Accede para participar en la comunidad.'}
                  {authMode === 'register' && 'Primero verificaremos tu correo electrónico.'}
                  {authMode === 'verify' && `Escribe el código de 6 dígitos que enviamos a ${pendingEmail}.`}
                  {authMode === 'complete-profile' && 'Ya verificamos tu correo. Añade tu nombre para terminar.'}
                </p>
              </div>

              {(authMode === 'login' || authMode === 'register') && (
                <>
                  <label className="block space-y-1.5 text-sm font-semibold text-[#3f3f3b]">
                    Correo electrónico
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      defaultValue={pendingEmail}
                      className="w-full rounded-sm border border-[#deded8] bg-white px-3 py-3 text-sm font-normal text-[#171717] outline-none focus:border-[#0157a2] focus:ring-2 focus:ring-[#0157a2]/20"
                    />
                  </label>
                  <label className="block space-y-1.5 text-sm font-semibold text-[#3f3f3b]">
                    Contraseña
                    <input
                      name="password"
                      type="password"
                      autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                      minLength={authMode === 'register' ? 8 : undefined}
                      required
                      className="w-full rounded-sm border border-[#deded8] bg-white px-3 py-3 text-sm font-normal text-[#171717] outline-none focus:border-[#0157a2] focus:ring-2 focus:ring-[#0157a2]/20"
                    />
                    {authMode === 'register' && (
                      <span className="block text-xs font-normal text-[#6f6f6a]">Usa al menos 8 caracteres.</span>
                    )}
                  </label>
                </>
              )}

              {authMode === 'verify' && (
                <label className="block space-y-1.5 text-sm font-semibold text-[#3f3f3b]">
                  Código de verificación
                  <input
                    name="token"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    className="w-full rounded-sm border border-[#deded8] bg-white px-3 py-3 text-center text-lg tracking-[0.3em] text-[#171717] outline-none focus:border-[#0157a2] focus:ring-2 focus:ring-[#0157a2]/20"
                  />
                </label>
              )}

              {authMode === 'complete-profile' && (
                <label className="block space-y-1.5 text-sm font-semibold text-[#3f3f3b]">
                  Nombre
                  <input
                    name="name"
                    autoComplete="name"
                    minLength={2}
                    maxLength={100}
                    required
                    defaultValue={prefilledName}
                    className="w-full rounded-sm border border-[#deded8] bg-white px-3 py-3 text-sm font-normal text-[#171717] outline-none focus:border-[#0157a2] focus:ring-2 focus:ring-[#0157a2]/20"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={working}
                className="w-full rounded-sm bg-[#0157a2] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#034579] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2"
              >
                {working
                  ? 'Un momento...'
                  : authMode === 'login'
                    ? 'Iniciar sesión'
                    : authMode === 'register'
                      ? 'Enviar código'
                      : authMode === 'verify'
                        ? 'Verificar código'
                        : 'Terminar registro'}
              </button>

              {authMode === 'verify' && (
                <button
                  type="button"
                  onClick={resendCode}
                  disabled={working}
                  className="w-full rounded-sm px-4 py-2 text-sm font-bold text-[#0157a2] hover:bg-[#e8f1f8] disabled:opacity-50"
                >
                  Reenviar código
                </button>
              )}

              {(authMode === 'login' || authMode === 'register') && (
                <p className="text-center text-sm text-[#6f6f6a]">
                  {authMode === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setAuthMode(authMode === 'login' ? 'register' : 'login');
                    }}
                    className="font-bold text-[#0157a2] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
                  >
                    {authMode === 'login' ? 'Regístrate' : 'Inicia sesión'}
                  </button>
                </p>
              )}
              {(authMode === 'verify' || authMode === 'complete-profile') && !hasAuthSession && (
                <button
                  type="button"
                  onClick={() => { setAuthError(''); setAuthMode('register'); }}
                  className="w-full rounded-sm px-4 py-2 text-sm font-semibold text-[#6f6f6a] hover:bg-[#ecece8]"
                >
                  Volver
                </button>
              )}
            </form>
          ) : (
            <div className="mx-auto max-w-md text-center">
              <h2 className="text-lg font-bold text-[#171717]">Únete a Track Rebels</h2>
              <p className="mt-1 text-sm leading-relaxed text-[#6f6f6a]">
                Explora la plataforma sin cuenta. Inicia sesión o crea una para reaccionar, participar e inscribirte.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button
                  onClick={() => setAuthMode('login')}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-sm bg-[#0157a2] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#034579] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2"
                >
                  <LogIn className="h-4 w-4" /> Iniciar sesión
                </button>
                <button
                  onClick={() => setAuthMode('register')}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-sm border border-[#deded8] px-4 py-3 text-sm font-bold text-[#171717] transition-colors hover:border-[#0157a2] hover:bg-[#e8f1f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
                >
                  <UserPlus className="h-4 w-4" /> Crear una cuenta
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {user && (
        <section className="space-y-6">
          <div className="surface-card p-5 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative shrink-0">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-[#deded8] bg-[#f5f5f1] text-[#0157a2]">
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="Foto de perfil" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-xl font-bold" aria-hidden="true">
                      {user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'U'}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-white bg-[#0157a2] text-white shadow-sm transition-colors hover:bg-[#034579]"
                  aria-label="Cambiar foto de perfil"
                >
                  <Camera className="h-4 w-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleProfilePhotoChange}
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#6f6f6a]">Perfil</p>
                {isEditingName ? (
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      value={nameDraft}
                      onChange={event => setNameDraft(event.target.value)}
                      maxLength={100}
                      className="w-full rounded-sm border border-[#deded8] bg-white px-3 py-2.5 text-sm font-semibold text-[#171717] focus:border-[#0157a2] focus:outline-none focus:ring-2 focus:ring-[#0157a2]/20"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleNameSave}
                        disabled={working}
                        className="rounded-sm bg-[#0157a2] px-3 py-2 text-xs font-bold text-white hover:bg-[#034579] disabled:opacity-60"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => { setIsEditingName(false); setNameDraft(user.name); setAuthError(''); }}
                        className="rounded-sm border border-[#deded8] px-3 py-2 text-xs font-bold text-[#171717] hover:bg-[#ecece8]"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#171717]">{user.name}</h2>
                )}
                <p className="mt-1 text-sm text-[#6f6f6a]">{user.email}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#e8f1f8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0157a2]">
                    {user.role === 'ADMIN' ? 'Administrador' : user.role === 'COACH' ? 'Entrenador' : 'Atleta'}
                  </span>
                  {!isEditingName && (
                    <button
                      type="button"
                      onClick={() => {
                        const lastEdited = Number(localStorage.getItem('trackrebels.profile.nameLastEdited') ?? '0');
                        if (lastEdited && Date.now() - lastEdited <= 30 * 24 * 60 * 60 * 1000) {
                          setAuthError('Ya editaste tu nombre en este mes. Inténtalo de nuevo más tarde.');
                          return;
                        }
                        setAuthError('');
                        setIsEditingName(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-sm border border-[#deded8] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#171717] hover:bg-[#ecece8]"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Editar nombre
                    </button>
                  )}
                </div>
                {!canEditName() && !isEditingName && (
                  <p className="mt-2 flex items-center gap-1 text-xs text-[#6f6f6a]">
                    <Clock3 className="h-3.5 w-3.5" />
                    Puedes volver a cambiar tu nombre en el próximo mes.
                  </p>
                )}
              </div>
            </div>
          </div>

          {profileLoadError && (
            <p role="alert" className="rounded-sm border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {profileLoadError}
            </p>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            {user.role !== 'COACH' && (
              <div className="surface-card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-[#171717]">Mis cursos</h3>
                  <span className="rounded-full bg-[#e8f1f8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0157a2]">
                    {profileCourses.length}
                  </span>
                </div>

                {profileLoading ? (
                  <p className="text-sm text-[#6f6f6a]">Cargando tus cursos...</p>
                ) : profileCourses.length ? (
                  <div className="space-y-3">
                    {profileCourses.map(course => (
                      <div key={course.id} className="flex gap-3 rounded-sm border border-[#e5e5e0] bg-white p-3">
                        <img src={course.image} alt={course.title} className="h-16 w-16 rounded-sm object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#171717]">{course.title}</p>
                          <p className="mt-0.5 text-xs text-[#6f6f6a]">{course.coach.name}</p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#0157a2]">
                              {course.progressPercent ?? 0}% completado
                            </span>
                            <span className="text-[10px] font-semibold text-[#6f6f6a]">{course.durationWeeks} semanas</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#6f6f6a]">Todavía no te has inscrito a ningún curso.</p>
                )}
              </div>
            )}

            <div className="surface-card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-[#171717]">Eventos en los que participé</h3>
                <span className="rounded-full bg-[#e8f1f8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0157a2]">
                  {profileEvents.length}
                </span>
              </div>

              {profileLoading ? (
                <p className="text-sm text-[#6f6f6a]">Cargando tus eventos...</p>
              ) : profileEvents.length ? (
                <div className="space-y-3">
                  {profileEvents.map(event => (
                    <div key={event.id} className="flex gap-3 rounded-sm border border-[#e5e5e0] bg-white p-3">
                      <img src={event.image} alt={event.title} className="h-16 w-16 rounded-sm object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#171717]">{event.title}</p>
                        <p className="mt-0.5 text-xs text-[#6f6f6a]">{event.date} · {event.location}</p>
                        <div className="mt-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#0157a2]">
                          <Check className="h-3.5 w-3.5" /> Participando
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#6f6f6a]">Aún no has participado en ningún evento.</p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
