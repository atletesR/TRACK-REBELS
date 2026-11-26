import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Dumbbell,
  ExternalLink,
  LockKeyhole,
  LogOut,
  MessageCircle,
  Paperclip,
  Play,
  QrCode,
  Search,
  Send,
  ShieldCheck,
  Star,
  Users,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  fetchCoaches,
  fetchCoachEnrollments,
  fetchCourseCatalog,
  fetchCourseMessages,
  fetchCurrentUser,
  fetchProtectedFile,
  fetchMyCourses,
  logout,
  sendCourseMessage,
  startCourseCheckout,
  updateCourseProgress,
  verifyPaymentReturn,
} from '../services/api';
import { AccountUser, Coach, Course, CourseMessage } from '../types';

type ScreenMode = 'directory' | 'my-courses' | 'coach-dashboard';

interface CoachCoursesScreenProps {
  user: AccountUser | null;
  onAuthChange: (user: AccountUser | null) => void;
  onRequireAuth: () => void;
}

const formatPrice = (price: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(price);

export const CoachCoursesScreen: React.FC<CoachCoursesScreenProps> = ({ user: sessionUser, onAuthChange, onRequireAuth }) => {
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [coachEnrollments, setCoachEnrollments] = useState<Course[]>([]);
  const [user, setUser] = useState<AccountUser | null>(sessionUser);
  const [search, setSearch] = useState('');
  const [selectedCoach, setSelectedCoach] = useState<Coach | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [screen, setScreen] = useState<ScreenMode>('directory');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [courseViewMode, setCourseViewMode] = useState<'athlete' | 'coach'>('athlete');
  const [paymentCheckout, setPaymentCheckout] = useState<{
    enrollmentId: string;
    checkoutUrl: string;
    course: Course;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const paymentParams = new URLSearchParams(window.location.search);
    const paymentState = paymentParams.get('payment');
    const returnedPaymentId = paymentParams.get('payment_id');
    if (paymentState) window.history.replaceState({}, '', window.location.pathname);

    Promise.all([fetchCoaches(), fetchCourseCatalog(), fetchCurrentUser()])
      .then(([nextCoaches, nextCourses, currentUser]) => {
        if (!active) return;
        setCoaches(nextCoaches.filter(coach => coach.disciplines.some(d => d.toLowerCase() === 'atletismo')));
        setCourses(nextCourses);
        setUser(currentUser);
        onAuthChange(currentUser);
        if (currentUser?.role === 'COACH') setScreen('coach-dashboard');
        if (paymentState && returnedPaymentId && currentUser) {
          verifyPaymentReturn(returnedPaymentId)
            .then(({ status }) => {
              if (!active) return;
              if (status === 'PAID') {
                setNotice('Pago confirmado por Mercado Pago. Tu curso ya está disponible.');
                setScreen('my-courses');
                return fetchMyCourses().then(setMyCourses);
              }
              setNotice('Mercado Pago aún no confirmó el pago. El curso seguirá bloqueado hasta su aprobación.');
            })
            .catch(paymentError => {
              if (active) setError(paymentError instanceof Error ? paymentError.message : 'No se pudo verificar el pago');
            });
        } else if (paymentState) {
          setNotice(currentUser
            ? 'Volviste de Mercado Pago. El curso se habilitará cuando se confirme el pago.'
            : 'Inicia sesión con la cuenta que realizó el pago para actualizar el acceso.');
        }
      })
      .catch(loadError => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'No se pudo cargar el catálogo');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setUser(sessionUser);
  }, [sessionUser]);

  useEffect(() => {
    if (!user || screen === 'directory') return;
    let active = true;
    const request = screen === 'coach-dashboard' ? fetchCoachEnrollments() : fetchMyCourses();
    request.then(items => {
      if (!active) return;
      if (screen === 'coach-dashboard') setCoachEnrollments(items);
      else setMyCourses(items);
    }).catch(loadError => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'No se pudo cargar la información');
    });
    return () => {
      active = false;
    };
  }, [screen, user]);

  const filteredCoaches = coaches.filter(coach => {
    const query = search.trim().toLowerCase();
    return !query || coach.name.toLowerCase().includes(query) || coach.specialty.toLowerCase().includes(query);
  });
  const coachCourses = courses.filter(course => course.coach.id === selectedCoach?.id);

  const openCourses = (coach: Coach) => {
    setSelectedCoach(coach);
    setSelectedCourse(null);
    setScreen('directory');
  };

  const enrollInCourse = async (course: Course) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (user.role !== 'USER') {
      setNotice('Las inscripciones a cursos son para cuentas de atleta.');
      return;
    }
    setWorking(true);
    setError('');
    try {
      const checkout = await startCourseCheckout(course.id);
      setPaymentCheckout({ ...checkout, course });
      setWorking(false);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : 'No se pudo iniciar el pago');
      setWorking(false);
    }
  };

  const refreshPaymentAccess = async () => {
    if (!paymentCheckout) return false;
    const updatedCourses = await fetchMyCourses();
    setMyCourses(updatedCourses);
    if (!updatedCourses.some(course => course.enrollmentId === paymentCheckout.enrollmentId)) return false;
    setPaymentCheckout(null);
    setScreen('my-courses');
    setNotice('Pago confirmado. Tu curso ya está disponible.');
    return true;
  };

  const signOut = async () => {
    try {
      await logout();
      setUser(null);
      onAuthChange(null);
      setMyCourses([]);
      setCoachEnrollments([]);
      setScreen('directory');
      setNotice('Sesión cerrada.');
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : 'No se pudo cerrar sesión');
    }
  };

  const returnToDirectory = () => {
    setSelectedCourse(null);
    setSelectedCoach(null);
    setScreen('directory');
  };

  if (selectedCourse) {
    return (
      <CourseWorkspace
        course={selectedCourse}
        user={user}
        viewMode={courseViewMode}
        onBack={() => setSelectedCourse(null)}
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 pb-24 pt-5 sm:px-6 lg:pt-7">
      {notice && (
        <div role="status" className="flex items-start gap-2 rounded-sm border border-[#d8d8d2] bg-[#eeeeea] px-3 py-2.5 text-xs font-medium text-[#000000]">
          <Check className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Cerrar aviso"><X className="h-4 w-4" /></button>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-sm border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
          {error}
          <button onClick={() => setError('')} className="ml-2 font-bold underline">Cerrar</button>
        </div>
      )}

      <section className="rounded-2xl bg-[#0157a2] p-6 text-white shadow-sm sm:p-8">
        <div className="mb-4 flex items-center justify-between">
          <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#d8d8d2]">
            <Dumbbell className="h-4 w-4" /> Academia de atletismo
          </span>
          {user ? (
            <span className="flex max-w-[140px] items-center gap-1.5 truncate rounded-full bg-white/10 px-2.5 py-1 text-[10px]">
              <CircleUserRound className="h-3.5 w-3.5 shrink-0" /> {user.name}
            </span>
          ) : (
            <button onClick={onRequireAuth} className="rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-bold hover:bg-white/20">
              Iniciar sesión
            </button>
          )}
        </div>
        <h1 className="max-w-[300px] text-[26px] font-bold leading-[1.08] tracking-tight">
          Entrena con quien te lleva más lejos.
        </h1>
        <p className="mt-2 max-w-[300px] text-xs leading-relaxed text-[#d8d8d2]/80">
          Encuentra un entrenador y sigue un plan de atletismo diseñado para ti.
        </p>
        <label className="mt-5 flex items-center gap-2 rounded-sm bg-white px-3.5 py-3 text-[#6f6f6a] focus-within:ring-2 focus-within:ring-[#6f6f6a]">
          <Search className="h-4 w-4 shrink-0" />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Buscar entrenador por nombre o especialidad"
            aria-label="Buscar entrenador"
            className="min-w-0 flex-1 bg-transparent text-xs text-[#171717] outline-none placeholder:text-[#6f6f6a]"
          />
          {search && <button onClick={() => setSearch('')} aria-label="Limpiar búsqueda"><X className="h-4 w-4" /></button>}
        </label>
      </section>

      <section className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[21px] font-bold tracking-tight text-[#171717]">
            {screen === 'my-courses' ? 'Mis cursos' : screen === 'coach-dashboard' ? 'Alumnos de mis cursos' : selectedCoach ? `Cursos de ${selectedCoach.name}` : 'Entrenadores'}
          </h2>
          <p className="mt-0.5 text-[11px] text-[#6f6f6a]">
            {screen === 'directory' && !selectedCoach ? 'Entrenamiento personalizado para atletismo' : ''}
          </p>
        </div>
        {screen === 'directory' && selectedCoach ? (
          <button onClick={returnToDirectory} className="flex items-center gap-1 text-xs font-bold text-[#0157a2]">
            <ArrowLeft className="h-4 w-4" /> Entrenadores
          </button>
        ) : (
          user && screen !== 'directory' && (
            <button onClick={() => { setScreen('directory'); setSelectedCoach(null); }} className="flex items-center gap-1 text-xs font-bold text-[#0157a2]">
              <ArrowLeft className="h-4 w-4" /> Explorar
            </button>
          )
        )}
      </section>

      {user && (
        <section className="flex gap-2 overflow-x-auto no-scrollbar">
          {user.role === 'USER' && (
            <button
              onClick={() => { setScreen('my-courses'); setSelectedCoach(null); }}
              className={`rounded-full px-3.5 py-2 text-[11px] font-bold ${screen === 'my-courses' ? 'bg-[#0157a2] text-white' : 'bg-white text-[#3f3f3b] border border-[#e5e5e0]'}`}
            >
              Mis cursos
            </button>
          )}
          {user.role === 'COACH' && (
            <button
              onClick={() => { setScreen('coach-dashboard'); setSelectedCoach(null); }}
              className={`rounded-full px-3.5 py-2 text-[11px] font-bold ${screen === 'coach-dashboard' ? 'bg-[#0157a2] text-white' : 'bg-white text-[#3f3f3b] border border-[#e5e5e0]'}`}
            >
              Panel de alumnos
            </button>
          )}
          <button onClick={signOut} className="flex items-center gap-1 rounded-full border border-[#e5e5e0] bg-white px-3.5 py-2 text-[11px] font-bold text-[#6f6f6a]">
            <LogOut className="h-3.5 w-3.5" /> Salir
          </button>
        </section>
      )}

      {loading ? (
        <p className="rounded-sm border border-[#e5e5e0] bg-white p-5 text-sm text-[#6f6f6a]">Cargando entrenadores y cursos…</p>
      ) : screen === 'coach-dashboard' ? (
        <CoachDashboard
          enrollments={coachEnrollments}
          onOpen={(course) => { setSelectedCourse(course); setCourseViewMode('coach'); }}
          onProgress={async (course, progress) => {
            if (!course.enrollmentId) return;
            try {
              const updated = await updateCourseProgress(course.enrollmentId, progress);
              setCoachEnrollments(items => items.map(item => item.enrollmentId === updated.enrollmentId ? updated : item));
            } catch (progressError) {
              setError(progressError instanceof Error ? progressError.message : 'No se pudo actualizar el avance');
              throw progressError;
            }
          }}
        />
      ) : screen === 'my-courses' ? (
        <CourseList
          courses={myCourses}
          emptyTitle="Todavía no tienes cursos"
          emptyBody="Inscríbete y vuelve aquí cuando Mercado Pago confirme tu pago."
          onSelect={(course) => { setSelectedCourse(course); setCourseViewMode('athlete'); }}
        />
      ) : selectedCoach ? (
        <CourseList
          courses={coachCourses}
          emptyTitle="Este entrenador aún no tiene cursos publicados"
          emptyBody="Prueba con otro entrenador para ver sus planes disponibles."
          onSelect={(course) => { setSelectedCourse(course); setCourseViewMode('athlete'); }}
          onEnroll={enrollInCourse}
          working={working}
          user={user}
        />
      ) : (
        <div className="space-y-3">
          {filteredCoaches.map(coach => (
            <button
              key={coach.id}
              onClick={() => openCourses(coach)}
              className="surface-card flex w-full items-center gap-4 p-4 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-[#0157a2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
            >
              <img src={coach.image} alt="" className="h-14 w-14 shrink-0 rounded-full border border-[#e5e5e0] object-cover" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 truncate text-sm font-bold text-[#171717]">
                  {coach.name}
                  {coach.isVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0157a2]" />}
                </span>
                <span className="mt-0.5 block truncate text-xs text-[#6f6f6a]">{coach.specialty}</span>
                <span className="mt-1.5 flex items-center gap-2 text-[10px] text-[#6f6f6a]">
                  <span className="flex items-center gap-0.5 font-bold text-[#0157a2]"><Star className="h-3 w-3 fill-current" /> {coach.rating.toFixed(1)}</span>
                  <span>{coach.experienceYears} años de experiencia</span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-[10px] font-bold text-[#0157a2]">
                Cursos <ChevronRight className="h-4 w-4" />
              </span>
            </button>
          ))}
          {!filteredCoaches.length && (
            <p className="rounded-sm border border-[#e5e5e0] bg-white p-5 text-center text-sm text-[#6f6f6a]">
              No encontramos entrenadores con esa búsqueda.
            </p>
          )}
        </div>
      )}

      {paymentCheckout && (
        <PaymentQrDialog
          checkoutUrl={paymentCheckout.checkoutUrl}
          course={paymentCheckout.course}
          onClose={() => setPaymentCheckout(null)}
          onCheckPayment={refreshPaymentAccess}
        />
      )}
    </div>
  );
};

function PaymentQrDialog({
  checkoutUrl,
  course,
  onClose,
  onCheckPayment,
}: {
  checkoutUrl: string;
  course: Course;
  onClose: () => void;
  onCheckPayment: () => Promise<boolean>;
}) {
  const [checking, setChecking] = useState(false);
  const [pending, setPending] = useState(false);
  const [checkError, setCheckError] = useState('');

  const checkPayment = async () => {
    setChecking(true);
    setPending(false);
    setCheckError('');
    try {
      if (!await onCheckPayment()) setPending(true);
    } catch (checkFailure) {
      setCheckError(checkFailure instanceof Error ? checkFailure.message : 'No se pudo actualizar el acceso');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDown={event => { if (event.key === 'Escape') onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-qr-title"
        className="max-h-[92dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="payment-qr-title" className="text-lg font-bold text-[#171717]">Paga con QR</h2>
            <p className="mt-0.5 text-xs text-[#6f6f6a]">{course.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar QR de pago"
            className="rounded-full bg-[#ecece8] p-2 text-[#6f6f6a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-col items-center rounded-sm bg-[#f5f5f1] p-4 text-center">
          <div className="rounded-sm bg-white p-3 shadow-none">
            <QRCodeSVG
              value={checkoutUrl}
              size={216}
              level="M"
              marginSize={2}
              title={`QR de pago para ${course.title}`}
              className="h-auto max-w-full"
            />
          </div>
          <p className="mt-3 text-sm font-bold text-[#171717]">{formatPrice(course.price)}</p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#6f6f6a]">
            Escanea este código con otro dispositivo para abrir el checkout seguro de Mercado Pago.
          </p>
        </div>
        {pending && (
          <p role="status" className="rounded-sm border border-[#d8d8d2] bg-[#eeeeea] px-3 py-2.5 text-xs text-[#000000]">
            El pago todavía no aparece confirmado. Si acabas de pagar, espera un momento y vuelve a actualizar.
          </p>
        )}
        {checkError && (
          <p role="alert" className="rounded-sm border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
            {checkError}
          </p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <a
            href={checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-sm bg-[#0157a2] px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-[#034579] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2"
          >
            <ExternalLink className="h-4 w-4" /> Abrir pago
          </a>
          <button
            type="button"
            onClick={checkPayment}
            disabled={checking}
            className="flex items-center justify-center gap-2 rounded-sm border border-[#deded8] bg-white px-4 py-3 text-xs font-bold text-[#171717] transition-colors hover:border-[#0157a2] hover:bg-[#e8f1f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] disabled:cursor-wait disabled:opacity-60"
          >
            <QrCode className="h-4 w-4" /> {checking ? 'Actualizando…' : 'Ya pagué'}
          </button>
        </div>
        <p className="text-center text-[10px] leading-relaxed text-[#6f6f6a]">
          El acceso se habilita cuando Mercado Pago confirma el pago. No cierres esta ventana si quieres actualizarlo aquí.
        </p>
      </section>
    </div>
  );
}

function CourseList({
  courses,
  emptyTitle,
  emptyBody,
  onSelect,
  onEnroll,
  working,
  user,
}: {
  courses: Course[];
  emptyTitle: string;
  emptyBody: string;
  onSelect: (course: Course) => void;
  onEnroll?: (course: Course) => void;
  working?: boolean;
  user?: AccountUser | null;
}) {
  if (!courses.length) {
    return (
      <div className="rounded-sm border border-dashed border-[#c8c8c0] bg-white px-5 py-8 text-center">
        <Dumbbell className="mx-auto mb-3 h-7 w-7 text-[#0157a2]" />
        <h3 className="text-sm font-bold text-[#171717]">{emptyTitle}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#6f6f6a]">{emptyBody}</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {courses.map(course => (
        <article key={course.id} className="overflow-hidden rounded-sm border border-[#e5e5e0] bg-white shadow-none">
          <div className="flex gap-3 p-3.5">
            <img src={course.image} alt="" className="h-[76px] w-[76px] shrink-0 rounded-sm object-cover" />
            <div className="min-w-0 flex-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#0157a2]">{course.level}</span>
              <h3 className="mt-0.5 text-sm font-bold leading-snug text-[#171717]">{course.title}</h3>
              <p className="mt-0.5 text-[10px] text-[#6f6f6a]">con {course.coach.name}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#6f6f6a]">
                <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" /> {course.durationWeeks} semanas</span>
                <span>{course.sessionsPerWeek} sesiones/semana</span>
              </div>
            </div>
          </div>
          <p className="px-3.5 pb-3 text-xs leading-relaxed text-[#3f3f3b]">{course.description}</p>
          <div className="flex items-center justify-between border-t border-[#ecece8] px-3.5 py-3">
            <span className="text-base font-bold text-[#171717]">{formatPrice(course.price)} <small className="text-[9px] font-medium text-[#6f6f6a]">MXN</small></span>
            {course.enrollmentId ? (
              <button onClick={() => onSelect(course)} className="flex items-center gap-1.5 rounded-sm bg-[#e8f1f8] px-3.5 py-2 text-[11px] font-bold text-[#0157a2] hover:bg-[#d4e5f1]">
                <Play className="h-3.5 w-3.5" /> Abrir curso
              </button>
            ) : (
              <button
                onClick={() => onEnroll?.(course)}
                disabled={working || user?.role === 'COACH'}
                className="flex items-center gap-1.5 rounded-sm bg-[#0157a2] px-3.5 py-2 text-[11px] font-bold text-white transition-colors hover:bg-[#034579] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LockKeyhole className="h-3.5 w-3.5" /> Inscribirme
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

function CoachDashboard({
  enrollments,
  onOpen,
  onProgress,
}: {
  enrollments: Course[];
  onOpen: (course: Course) => void;
  onProgress: (course: Course, progress: number) => Promise<void>;
}) {
  const [progressDrafts, setProgressDrafts] = useState<Record<string, number>>({});
  const [savingEnrollment, setSavingEnrollment] = useState<string | null>(null);
  if (!enrollments.length) {
    return <p className="rounded-sm border border-[#e5e5e0] bg-white p-5 text-sm text-[#6f6f6a]">Aún no tienes alumnos con pagos confirmados.</p>;
  }
  return (
    <div className="space-y-3">
      {enrollments.map(enrollment => (
        <article key={enrollment.enrollmentId} className="rounded-sm border border-[#e5e5e0] bg-white p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e5e5e0] text-[#171717]"><Users className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-bold text-[#171717]">{enrollment.user?.name}</h3>
              <p className="truncate text-[10px] text-[#6f6f6a]">{enrollment.user?.email}</p>
              <p className="mt-1 text-xs font-semibold text-[#3f3f3b]">{enrollment.title}</p>
            </div>
          </div>
          <label className="mt-4 block text-[10px] font-bold uppercase tracking-wider text-[#6f6f6a]">
            Avance del curso · {progressDrafts[enrollment.enrollmentId!] ?? enrollment.progressPercent ?? 0}%
            <input
              type="range"
              min="0"
              max="100"
              value={progressDrafts[enrollment.enrollmentId!] ?? enrollment.progressPercent ?? 0}
              onChange={event => setProgressDrafts(drafts => ({ ...drafts, [enrollment.enrollmentId!]: Number(event.target.value) }))}
              className="mt-2 w-full accent-[#171717]"
              aria-label={`Avance de ${enrollment.user?.name}`}
            />
          </label>
          <button
            onClick={async () => {
              if (!enrollment.enrollmentId) return;
              setSavingEnrollment(enrollment.enrollmentId);
              try {
                await onProgress(enrollment, progressDrafts[enrollment.enrollmentId] ?? enrollment.progressPercent ?? 0);
              } catch {
                return;
              } finally {
                setSavingEnrollment(null);
              }
            }}
            disabled={savingEnrollment === enrollment.enrollmentId}
            className="mt-1 text-[10px] font-bold text-[#0157a2] disabled:opacity-50"
          >
            {savingEnrollment === enrollment.enrollmentId ? 'Guardando…' : 'Guardar avance'}
          </button>
          <button onClick={() => onOpen(enrollment)} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-sm bg-[#ecece8] py-2.5 text-[11px] font-bold text-[#3f3f3b] hover:bg-[#deded8]">
            <MessageCircle className="h-4 w-4" /> Abrir curso y chat <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </article>
      ))}
    </div>
  );
}

function CourseWorkspace({
  course,
  user,
  viewMode,
  onBack,
}: {
  course: Course;
  user: AccountUser | null;
  viewMode: 'athlete' | 'coach';
  onBack: () => void;
}) {
  const [messages, setMessages] = useState<CourseMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | undefined>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!course.enrollmentId) return;
    let active = true;
    const loadMessages = () => {
      fetchCourseMessages(course.enrollmentId!).then(next => {
        if (active) {
          setMessages(next);
          setError('');
        }
      }).catch(loadError => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'No se pudo cargar el chat');
      });
    };
    loadMessages();
    const timer = window.setInterval(loadMessages, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [course.enrollmentId]);

  const submitMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!course.enrollmentId || (!messageText.trim() && !selectedFile)) return;
    setSending(true);
    setError('');
    try {
      const sent = await sendCourseMessage(course.enrollmentId, messageText, selectedFile);
      setMessages(current => [...current, sent]);
      setMessageText('');
      setSelectedFile(undefined);
      if (fileInput.current) fileInput.current.value = '';
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'No se pudo enviar el mensaje');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 px-4 pt-3 pb-28">
      <button onClick={onBack} className="flex items-center gap-1 text-xs font-bold text-[#0157a2]"><ArrowLeft className="h-4 w-4" /> Volver a cursos</button>
      <section className="overflow-hidden rounded-2xl bg-[#0157a2] text-white shadow-sm">
        <img src={course.image} alt="" className="h-36 w-full object-cover opacity-80" />
        <div className="p-4">
          <span className="text-[9px] font-bold uppercase tracking-wider text-[#d8d8d2]">Tu entrenamiento · {course.level}</span>
          <h1 className="mt-1 text-xl font-bold leading-tight">{course.title}</h1>
          <p className="mt-1 text-xs text-[#d8d8d2]/80">Plan de {course.durationWeeks} semanas con {course.coach.name}</p>
          {viewMode === 'athlete' && (
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-[10px] font-bold text-[#d8d8d2]"><span>Avance</span><span>{course.progressPercent ?? 0}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#6f6f6a]" style={{ width: `${course.progressPercent ?? 0}%` }} /></div>
            </div>
          )}
        </div>
      </section>

      <section className="surface-card p-5">
        <h2 className="text-sm font-bold text-[#171717]">Plan de entrenamiento</h2>
        <p className="mt-1 text-[11px] text-[#6f6f6a]">{course.sessionsPerWeek} sesiones guiadas cada semana. Comparte tus avances directamente con tu entrenador.</p>
        <div className="mt-3 space-y-2">
          {Array.from({ length: course.durationWeeks }, (_, index) => (
            <div key={index} className="flex items-center gap-2 rounded-sm bg-[#f5f5f1] px-3 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e5e5e0] text-[10px] font-bold text-[#171717]">{index + 1}</span>
              <span className="min-w-0 flex-1 text-[11px] font-semibold text-[#3f3f3b]">Semana {index + 1}</span>
              <span className="text-[10px] text-[#6f6f6a]">{course.sessionsPerWeek} sesiones</span>
              <Check className="h-3.5 w-3.5 text-[#c8c8c0]" />
            </div>
          ))}
        </div>
      </section>

      <section className="surface-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[#ecece8] px-4 py-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e8f1f8] text-[#0157a2]"><MessageCircle className="h-4 w-4" /></span>
          <div>
            <h2 className="text-sm font-bold text-[#171717]">Chat con {course.coach.name}</h2>
            <p className="text-[10px] text-[#6f6f6a]">Envía preguntas, fotos y videos de tu entrenamiento</p>
          </div>
        </div>
        <div className="flex max-h-[310px] min-h-[145px] flex-col gap-2 overflow-y-auto bg-[#f5f5f1] p-3">
          {!messages.length && <p className="m-auto max-w-[220px] text-center text-[11px] text-[#6f6f6a]">Aún no hay mensajes. Envía el primer mensaje para comenzar.</p>}
          {messages.map(message => {
            const ownMessage = message.senderId === user?.id;
            return (
              <div key={message.id} className={`max-w-[85%] rounded-sm px-3 py-2 text-xs ${ownMessage ? 'ml-auto bg-[#0157a2] text-white' : 'mr-auto border border-[#e5e5e0] bg-white text-[#171717]'}`}>
                <p className={`mb-1 text-[9px] font-bold ${ownMessage ? 'text-[#d8d8d2]' : 'text-[#6f6f6a]'}`}>{ownMessage ? 'Tú' : message.senderName}</p>
                {message.text && <p className="whitespace-pre-wrap break-words">{message.text}</p>}
                {message.attachmentUrl && message.attachmentType && (
                  <ProtectedAttachment message={message} ownMessage={ownMessage} />
                )}
                <time className={`mt-1 block text-right text-[9px] ${ownMessage ? 'text-[#d8d8d2]' : 'text-[#6f6f6a]'}`}>
                  {new Date(message.createdAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                </time>
              </div>
            );
          })}
        </div>
        {error && <p role="alert" className="px-3 pt-2 text-[10px] text-red-600">{error}</p>}
        <form onSubmit={submitMessage} className="space-y-2 p-3">
          {selectedFile && (
            <div className="flex items-center justify-between rounded-sm bg-[#ecece8] px-2.5 py-1.5 text-[10px] text-[#3f3f3b]">
              <span className="truncate">{selectedFile.name}</span>
              <button type="button" onClick={() => { setSelectedFile(undefined); if (fileInput.current) fileInput.current.value = ''; }} aria-label="Quitar archivo"><X className="h-3.5 w-3.5" /></button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={event => setSelectedFile(event.target.files?.[0])}
              aria-label="Adjuntar foto o video"
            />
            <button type="button" onClick={() => fileInput.current?.click()} aria-label="Adjuntar foto o video" className="rounded-full p-2 text-[#6f6f6a] hover:bg-[#ecece8]"><Paperclip className="h-4 w-4" /></button>
            <input
              value={messageText}
              onChange={event => setMessageText(event.target.value)}
              placeholder="Escribe un mensaje…"
              maxLength={4000}
              className="min-w-0 flex-1 rounded-full bg-[#ecece8] px-3.5 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#0157a2]"
            />
            <button type="submit" disabled={sending || (!messageText.trim() && !selectedFile)} aria-label="Enviar mensaje" className="rounded-full bg-[#0157a2] p-2.5 text-white hover:bg-[#034579] disabled:opacity-50"><Send className="h-4 w-4" /></button>
          </div>
          <p className="pl-2 text-[9px] text-[#6f6f6a]">Fotos o videos · máximo 30 MB</p>
        </form>
      </section>
    </div>
  );
}

function ProtectedAttachment({ message, ownMessage }: { message: CourseMessage; ownMessage: boolean }) {
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setFailed(false);
    fetchProtectedFile(message.attachmentUrl ?? '')
      .then(response => {
        if (!response.ok) throw new Error('No se pudo cargar el archivo');
        return response.blob();
      })
      .then(blob => {
        objectUrl = URL.createObjectURL(blob);
        if (active) setSource(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [message.attachmentUrl]);
  if (failed) return <span role="alert" className="mt-1 block text-[10px] opacity-75">No se pudo cargar el archivo.</span>;
  if (!source) return <span className="mt-1 block text-[10px] opacity-75">Cargando archivo…</span>;
  return message.attachmentType?.startsWith('video/')
    ? <video src={source} controls className="mt-1 max-h-36 max-w-full rounded-sm" />
    : <img src={source} alt={message.attachmentName ?? 'Foto compartida'} className={`mt-1 max-h-36 max-w-full rounded-sm ${ownMessage ? 'border border-white/20' : ''}`} />;
}
