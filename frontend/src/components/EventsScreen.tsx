import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, MapPin, SlidersHorizontal, Trophy } from 'lucide-react';
import { INITIAL_CHALLENGES, INITIAL_EVENTS } from '../data/mockData';
import { fetchChallenges, fetchEvents } from '../services/api';
import { toggleUserContentInteraction } from '../services/social';
import { AccountUser, CommunityChallenge, SportsEvent } from '../types';
import { MagicCard } from './MagicCard';

type ChallengeFilter = 'TODOS' | CommunityChallenge['level'];

interface EventsScreenProps {
  user: AccountUser | null;
  onRequireAuth: () => void;
}

export const EventsScreen: React.FC<EventsScreenProps> = ({ user, onRequireAuth }) => {
  const [events, setEvents] = useState<SportsEvent[]>(INITIAL_EVENTS);
  const [challenges, setChallenges] = useState<CommunityChallenge[]>(INITIAL_CHALLENGES);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [showChallengeFilters, setShowChallengeFilters] = useState(false);
  const [challengeFilter, setChallengeFilter] = useState<ChallengeFilter>('TODOS');
  const [pendingEventId, setPendingEventId] = useState<string | null>(null);
  const [pendingChallengeId, setPendingChallengeId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([fetchEvents(), fetchChallenges()])
      .then(([nextEvents, nextChallenges]) => {
        if (!active) return;
        setEvents(nextEvents);
        setChallenges(nextChallenges);
      })
      .catch(error => {
        if (active) setToastMessage(error instanceof Error ? error.message : 'No se pudo cargar el contenido.');
      });

    return () => {
      active = false;
    };
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleEventJoin = async (event: SportsEvent) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (pendingEventId) return;

    setPendingEventId(event.id);
    try {
      const joined = await toggleUserContentInteraction('EVENT', event.id, 'JOIN');
      setEvents(current => current.map(item => item.id === event.id ? { ...item, isInscribed: joined } : item));
      showToast(joined ? `Inscripción confirmada en ${event.title}.` : `Inscripción cancelada en ${event.title}.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo actualizar la inscripción.');
    } finally {
      setPendingEventId(null);
    }
  };

  const toggleChallengeAccept = async (challenge: CommunityChallenge) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (pendingChallengeId) return;

    setPendingChallengeId(challenge.id);
    try {
      const accepted = await toggleUserContentInteraction('CHALLENGE', challenge.id, 'ACCEPT');
      setChallenges(current => current.map(item => item.id === challenge.id ? { ...item, isAccepted: accepted } : item));
      showToast(accepted ? 'Reto aceptado. Prepárate para dar lo mejor.' : 'Ya no participas en este reto.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo actualizar el reto.');
    } finally {
      setPendingChallengeId(null);
    }
  };

  const visibleEvents = showAllEvents ? events : events.slice(0, 2);
  const visibleChallenges = useMemo(
    () => challengeFilter === 'TODOS'
      ? challenges
      : challenges.filter(challenge => challenge.level === challengeFilter),
    [challengeFilter, challenges],
  );
  const challengeFilters: ChallengeFilter[] = ['TODOS', 'PRINCIPIANTE', 'INTERMEDIO', 'AVANZADO'];

  return (
    <div className="space-y-8 px-4 pb-24 pt-5 sm:px-6 lg:pt-7">
      {toastMessage && (
        <div role="status" className="fixed left-1/2 top-20 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full bg-[#0157a2] px-4 py-2 text-xs font-semibold text-white shadow-none">
          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between px-1">
          <h2 className="text-[22px] font-bold tracking-tight text-[#171717]">Eventos Deportivos</h2>
          {events.length > 2 && (
            <button
              type="button"
              onClick={() => setShowAllEvents(show => !show)}
              aria-expanded={showAllEvents}
              className="cursor-pointer text-[11px] font-bold uppercase tracking-wider text-[#0157a2] hover:underline"
            >
              {showAllEvents ? 'VER MENOS' : 'VER TODOS'}
            </button>
          )}
        </div>

        <div className="space-y-5">
          {visibleEvents.map((event, index) => (
            <MagicCard
              key={event.id}
              as="article"
              className="overflow-hidden rounded-2xl border border-[#e5e5e0] bg-white shadow-sm transition-colors duration-200 hover:border-[#0157a2]"
            >
              <div className={`relative w-full overflow-hidden ${index === 0 ? 'h-60' : 'h-52'}`}>
                <img src={event.image} alt={event.title} className="h-full w-full object-cover" />
                {event.featuredBadge && (
                  <span className="absolute right-3.5 top-3.5 rounded-full bg-[#0157a2] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-none">
                    {event.featuredBadge}
                  </span>
                )}
              </div>

              <div className="p-4 pt-3.5">
                <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono font-medium uppercase text-[#3f3f3b]">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#0157a2]" />
                    {event.date}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#0157a2]" />
                    {event.location}
                  </span>
                </div>

                <h3 className="text-xl font-bold leading-tight tracking-tight text-[#171717]">{event.title}</h3>
                <p className="mb-4 mt-2 text-[13px] leading-relaxed text-[#3f3f3b]">{event.description}</p>

                <div className="flex items-center justify-between gap-3 border-t border-[#ecece8] pt-3">
                  <div>
                    <p className="text-lg font-bold tracking-tight text-[#171717]">{event.price || 'Entrada libre'}</p>
                    {event.attendeesCount && (
                      <p className="mt-0.5 text-[10px] font-mono uppercase text-[#6f6f6a]">
                        {event.attendeesCount} participantes
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleEventJoin(event)}
                    disabled={pendingEventId === event.id}
                    className={`rounded-sm px-5 py-2.5 text-xs font-bold transition-colors disabled:cursor-wait disabled:opacity-60 ${
                      event.isInscribed
                        ? 'bg-[#e5e5e0] text-[#171717] hover:bg-[#deded8]'
                        : 'bg-[#0157a2] text-white hover:bg-[#034579]'
                    }`}
                  >
                    {pendingEventId === event.id ? 'GUARDANDO…' : event.isInscribed ? '✓ INSCRITO' : 'UNIRME'}
                  </button>
                </div>
              </div>
            </MagicCard>
          ))}
          {!visibleEvents.length && (
            <p className="rounded-sm border border-[#e5e5e0] bg-white p-5 text-center text-sm text-[#6f6f6a]">
              No hay eventos disponibles.
            </p>
          )}
        </div>
      </section>

      <section className="space-y-3.5 pt-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[22px] font-bold tracking-tight text-[#171717]">Retos de la Comunidad</h2>
          <button
            type="button"
            onClick={() => setShowChallengeFilters(open => !open)}
            aria-label="Filtrar retos"
            aria-expanded={showChallengeFilters}
            className="cursor-pointer p-1 text-[#0157a2] hover:text-[#034579]"
          >
            <SlidersHorizontal className="h-5 w-5" />
          </button>
        </div>

        {showChallengeFilters && (
          <div className="flex flex-wrap gap-2 rounded-xl border border-[#e5e5e0] bg-white p-3 shadow-sm" aria-label="Filtrar por nivel">
            {challengeFilters.map(filter => (
              <button
                type="button"
                key={filter}
                onClick={() => setChallengeFilter(filter)}
                aria-pressed={challengeFilter === filter}
                className={`rounded-full px-3 py-1.5 text-[10px] font-bold tracking-wider transition-colors ${
                  challengeFilter === filter ? 'bg-[#0157a2] text-white' : 'bg-[#ecece8] text-[#3f3f3b] hover:bg-[#deded8]'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {visibleChallenges.map(challenge => (
            <article key={challenge.id} className="rounded-xl border border-[#e5e5e0] border-l-4 border-l-[#0157a2] bg-white p-5">
              <div className="mb-3 flex items-start gap-3">
                {challenge.avatar ? (
                  <img src={challenge.avatar} alt="" className="h-11 w-11 shrink-0 rounded-sm border border-[#deded8] object-cover" />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-sm border border-[#deded8] bg-[#ecece8] text-center">
                    <span className="text-xs font-bold text-[#171717]">{challenge.organizer.slice(0, 1)}</span>
                    <span className="text-[6.5px] font-mono uppercase leading-none tracking-tighter text-[#3f3f3b]">TR</span>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15px] font-bold text-[#171717]">{challenge.title}</h3>
                    <span className="rounded bg-[#3f3f3b] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                      {challenge.level}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] font-mono uppercase text-[#6f6f6a]">POR {challenge.organizer}</p>
                </div>
              </div>

              {challenge.maxProgress ? (
                <>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[10px] font-mono font-semibold uppercase text-[#171717]">
                    <span>Progreso: {challenge.currentProgress ?? 0}{challenge.unit} / {challenge.maxProgress}{challenge.unit}</span>
                    <span className="text-[#6f6f6a]">{challenge.activeParticipants ?? 0} participantes</span>
                  </div>
                  <div className="mb-3 h-2.5 w-full overflow-hidden rounded-full bg-[#e5e5e0]">
                    <div
                      className="h-full rounded-full bg-[#0157a2] transition-[width] duration-300"
                      style={{ width: `${Math.min(100, ((challenge.currentProgress ?? 0) / challenge.maxProgress) * 100)}%` }}
                    />
                  </div>
                </>
              ) : (
                <p className="mb-3 text-[10px] font-mono uppercase text-[#6f6f6a]">
                  {challenge.activeParticipants ?? 0} participantes activos
                </p>
              )}

              <div className="mb-3 flex items-center gap-2 rounded-sm bg-[#ecece8] p-2.5 text-[10px] font-mono font-bold uppercase text-[#171717]">
                <Trophy className="h-4 w-4 shrink-0" />
                <span>{challenge.reward}</span>
              </div>

              <button
                type="button"
                onClick={() => void toggleChallengeAccept(challenge)}
                disabled={pendingChallengeId === challenge.id}
                className={`w-full rounded-sm py-3 text-xs font-bold uppercase tracking-wider transition-colors disabled:cursor-wait disabled:opacity-60 ${
                  challenge.isAccepted
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-[#0157a2] text-white hover:bg-[#034579]'
                }`}
              >
                {pendingChallengeId === challenge.id
                  ? 'GUARDANDO…'
                  : challenge.isAccepted ? '✓ RETO ACEPTADO' : 'ACEPTAR RETO'}
              </button>
            </article>
          ))}
          {!visibleChallenges.length && (
            <p className="rounded-sm border border-[#e5e5e0] bg-white p-5 text-center text-sm text-[#6f6f6a]">
              No hay retos para este nivel.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
