import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { INITIAL_POSTS, MY_COMMUNITIES } from '../data/mockData';
import { fetchCommunities, fetchPosts } from '../services/api';
import { toggleUserContentInteraction } from '../services/social';
import { AccountUser, CommunityGroup, PostItem } from '../types';
import { SocialPostCard } from './SocialPostCard';

interface CommunitiesScreenProps {
  user: AccountUser | null;
  onRequireAuth: () => void;
}

const DISCIPLINE_ICONS: Record<string, string> = {
  Atletismo: '🏃',
  Ciclismo: '🚴',
  Natación: '🏊',
  Triatlón: '🏅',
  Entrenamiento: '💪',
};

export const CommunitiesScreen: React.FC<CommunitiesScreenProps> = ({ user, onRequireAuth }) => {
  const [communities, setCommunities] = useState<CommunityGroup[]>(MY_COMMUNITIES);
  const [posts, setPosts] = useState<PostItem[]>(INITIAL_POSTS);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCommunity, setSelectedCommunity] = useState<CommunityGroup | null>(null);
  const [communitySearch, setCommunitySearch] = useState('');
  const [showAllCommunities, setShowAllCommunities] = useState(false);
  const [showSavedPosts, setShowSavedPosts] = useState(false);
  const [pendingCommunityId, setPendingCommunityId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  const handlePostChange = useCallback((postId: string, changes: Partial<PostItem>) => {
    setPosts(current => current.map(post => post.id === postId ? { ...post, ...changes } : post));
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([fetchCommunities(), fetchPosts()])
      .then(([nextCommunities, nextPosts]) => {
        if (!active) return;
        setCommunities(nextCommunities);
        setPosts(nextPosts);
      })
      .catch(error => {
        if (active) showToast(error instanceof Error ? error.message : 'No se pudo cargar el contenido.');
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  const categories = useMemo(
    () => Array.from(new Set(communities.map(community => community.discipline.trim()).filter(Boolean))),
    [communities],
  );
  const normalizedSearch = communitySearch.trim().toLocaleLowerCase();
  const filteredCommunities = communities.filter(community => {
    const matchesCategory = !selectedCategory || community.discipline === selectedCategory;
    const matchesSearch = !normalizedSearch
      || community.name.toLocaleLowerCase().includes(normalizedSearch)
      || community.discipline.toLocaleLowerCase().includes(normalizedSearch);
    return matchesCategory && matchesSearch;
  });
  const visibleCommunities = selectedCategory || normalizedSearch || showAllCommunities
    ? filteredCommunities
    : filteredCommunities.slice(0, 4);
  const activityPosts = showSavedPosts ? posts.filter(post => post.isSaved) : posts;

  const toggleCommunityMembership = async (community: CommunityGroup) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (pendingCommunityId) return;

    setPendingCommunityId(community.id);
    try {
      const joined = await toggleUserContentInteraction('COMMUNITY', community.id, 'JOIN');
      setCommunities(current => current.map(item => item.id === community.id ? { ...item, isMember: joined } : item));
      setSelectedCommunity(current => current?.id === community.id ? { ...current, isMember: joined } : current);
      showToast(joined ? `Te uniste a ${community.name}.` : `Saliste de ${community.name}.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo actualizar la membresía.');
    } finally {
      setPendingCommunityId(null);
    }
  };

  return (
    <div className="space-y-7 px-4 pb-24 pt-5 sm:px-6 lg:space-y-9 lg:pt-8">
      {toastMessage && (
        <div role="status" className="fixed left-1/2 top-20 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full bg-[#0157a2] px-4 py-2 text-xs font-semibold text-white shadow-none">
          <span aria-hidden="true">✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      <section className="relative isolate overflow-hidden rounded-3xl border border-[#2c87dc] bg-[#0157a2] p-5 text-white shadow-xl sm:p-8">
        <div aria-hidden="true" className="absolute -right-12 -top-24 -z-10 h-64 w-64 rounded-full border-[34px] border-white/10" />
        <div aria-hidden="true" className="absolute -bottom-36 right-24 -z-10 h-64 w-64 rounded-full border-[1px] border-white/10" />
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/90">
            Comunidad Track Rebels
          </span>
          <h1 className="mt-4 max-w-xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Encuentra tu gente. Supera tus límites.
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
            Conecta con atletas que comparten tu disciplina, tus retos y tus ganas de avanzar.
          </p>
        </div>
        <label className="mt-6 flex min-h-12 max-w-xl items-center gap-3 rounded-xl border border-white/20 bg-[#080d14]/35 px-4 text-white transition-colors focus-within:border-white/60 focus-within:bg-[#080d14]/50">
          <Search className="h-5 w-5 shrink-0 text-white/75" aria-hidden="true" />
          <input
            type="search"
            value={communitySearch}
            onChange={event => setCommunitySearch(event.target.value)}
            placeholder="Buscar comunidad o deporte"
            aria-label="Buscar comunidades por nombre o disciplina"
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/65"
          />
          {communitySearch && (
            <button
              type="button"
              onClick={() => setCommunitySearch('')}
              aria-label="Limpiar búsqueda"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </section>

      <section aria-labelledby="community-categories-title">
        <div className="mb-3 flex items-end justify-between gap-3 px-1">
          <div>
            <h2 id="community-categories-title" className="text-lg font-bold tracking-tight text-[#171717]">Explora por disciplina</h2>
            <p className="mt-0.5 text-xs text-[#6f6f6a]">Elige un deporte para encontrar tu grupo.</p>
          </div>
          <span className="shrink-0 text-xs font-medium text-[#6f6f6a]">{communities.length} comunidades</span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar" aria-label="Filtrar comunidades por disciplina">
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            aria-pressed={selectedCategory === null}
            className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] ${
              selectedCategory === null
                ? 'border-[#0157a2] bg-[#0157a2] text-white'
                : 'border-[#deded8] bg-white text-[#3f3f3b] hover:border-[#0157a2] hover:text-[#0157a2]'
            }`}
          >
            <span aria-hidden="true">🌐</span>
            Todas
          </button>
          {categories.map(category => {
            const isSelected = selectedCategory === category;
            return (
              <button
                type="button"
                key={category}
                onClick={() => setSelectedCategory(isSelected ? null : category)}
                aria-pressed={isSelected}
                className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] ${
                  isSelected
                    ? 'border-[#0157a2] bg-[#0157a2] text-white'
                    : 'border-[#deded8] bg-white text-[#3f3f3b] hover:border-[#0157a2] hover:text-[#0157a2]'
                }`}
              >
                <span aria-hidden="true">{DISCIPLINE_ICONS[category] ?? '🏅'}</span>
                {category}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-[20px] font-bold tracking-tight text-[#171717]">
            {selectedCategory ? `Comunidades de ${selectedCategory}` : showAllCommunities || normalizedSearch ? 'Comunidades' : 'Comunidades para ti'}
          </h2>
          {!selectedCategory && !normalizedSearch && communities.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllCommunities(show => !show)}
              aria-expanded={showAllCommunities}
              className="min-h-10 rounded-full px-3 text-[10px] font-bold uppercase tracking-wider text-[#0157a2] transition-colors hover:bg-[#e8f1f8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
            >
              {showAllCommunities ? 'Ver menos' : 'Ver todas'}
            </button>
          )}
        </div>

        <div id="community-list" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visibleCommunities.map(community => (
            <button
              type="button"
              key={community.id}
              onClick={() => setSelectedCommunity(community)}
              aria-label={`${community.name}, ${community.discipline}, ${community.membersCount}${community.isMember ? ', miembro' : ''}. Ver detalles`}
              className="group relative flex min-h-[104px] cursor-pointer items-center gap-4 rounded-2xl border border-[#e5e5e0] bg-white p-4 text-left shadow-sm transition-[border-color,box-shadow,transform,background-color] duration-200 hover:-translate-y-0.5 hover:border-[#0157a2] hover:bg-[#f5f5f1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] sm:p-5"
            >
              <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#e8f1f8]">
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-[#1677d2]/20 to-[#e8f1f8]" />
                <img
                  src={community.image}
                  alt=""
                  onError={event => { event.currentTarget.style.display = 'none'; }}
                  className="relative h-full w-full object-cover"
                />
                {community.hasUnread && <span aria-label="Actividad nueva" className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0157a2]" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold leading-snug text-[#171717]">{community.name}</span>
                <span className="mt-1 block text-xs text-[#6f6f6a]">{community.discipline} · {community.membersCount}</span>
                <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] ${
                  community.isMember ? 'bg-[#e8f1f8] text-[#0157a2]' : 'bg-[#f5f5f1] text-[#6f6f6a]'
                }`}>
                  {community.isMember ? 'Miembro' : 'Ver comunidad'}
                </span>
              </span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#0157a2] transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          ))}
          {!visibleCommunities.length && (
            <div className="col-span-full rounded-2xl border border-dashed border-[#deded8] bg-white px-5 py-8 text-center">
              <p className="text-sm font-semibold text-[#171717]">No encontramos comunidades</p>
              <p className="mt-1 text-sm text-[#6f6f6a]">
                {normalizedSearch ? 'Prueba con otro nombre o disciplina.' : 'Todavía no hay grupos en esta disciplina.'}
              </p>
              {(normalizedSearch || selectedCategory) && (
                <button
                  type="button"
                  onClick={() => { setCommunitySearch(''); setSelectedCategory(null); }}
                  className="mt-4 min-h-10 rounded-full border border-[#deded8] px-4 text-xs font-bold text-[#0157a2] transition-colors hover:bg-[#f5f5f1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <h2 className="text-[20px] font-bold tracking-tight text-[#171717]">Actividad de la comunidad</h2>
            <p className="mt-0.5 text-xs text-[#6f6f6a]">Ideas, avances y logros de otros atletas.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowSavedPosts(show => !show)}
            aria-pressed={showSavedPosts}
            className={`rounded-sm px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors ${
              showSavedPosts ? 'bg-[#0157a2] text-white' : 'bg-[#ecece8] text-[#3f3f3b] hover:bg-[#deded8]'
            }`}
          >
            {showSavedPosts ? 'VER ACTIVIDAD' : 'GUARDADAS'}
          </button>
        </div>

        {activityPosts.map(post => (
          <SocialPostCard
            key={post.id}
            post={post}
            user={user}
            onRequireAuth={onRequireAuth}
            onPostChange={handlePostChange}
            onToast={showToast}
          />
        ))}
        {!activityPosts.length && (
          <p className="rounded-sm border border-[#e5e5e0] bg-white p-5 text-center text-sm text-[#6f6f6a]">
            {showSavedPosts ? 'Todavía no tienes publicaciones guardadas.' : 'Todavía no hay publicaciones.'}
          </p>
        )}
      </section>

      {selectedCommunity && (
        <CommunityDetailsDialog
          community={selectedCommunity}
          pending={pendingCommunityId === selectedCommunity.id}
          onClose={() => setSelectedCommunity(null)}
          onToggleMembership={() => void toggleCommunityMembership(selectedCommunity)}
        />
      )}
    </div>
  );
};

function CommunityDetailsDialog({
  community,
  pending,
  onClose,
  onToggleMembership,
}: {
  community: CommunityGroup;
  pending: boolean;
  onClose: () => void;
  onToggleMembership: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDown={event => { if (event.key === 'Escape') onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="community-detail-title"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#e5e5e0] bg-white p-6 shadow-lg sm:rounded-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src={community.image} alt="" className="h-14 w-14 rounded-full border border-[#deded8] object-cover" />
            <div>
              <h2 id="community-detail-title" className="text-lg font-bold text-[#171717]">{community.name}</h2>
              <p className="text-xs text-[#6f6f6a]">{community.discipline} · {community.membersCount}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar comunidad"
            className="rounded-full bg-[#ecece8] p-2 text-[#6f6f6a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[#3f3f3b]">
          Comparte entrenamientos, avances y consejos con atletas de {community.discipline.toLowerCase()}.
        </p>

        <button
          type="button"
          onClick={onToggleMembership}
          disabled={pending}
          className={`mt-5 w-full rounded-sm py-3 text-xs font-bold uppercase tracking-wider transition-colors disabled:cursor-wait disabled:opacity-60 ${
            community.isMember ? 'bg-[#e5e5e0] text-[#171717] hover:bg-[#deded8]' : 'bg-[#0157a2] text-white hover:bg-[#034579]'
          }`}
        >
          {pending ? 'GUARDANDO…' : community.isMember ? 'SALIR DE LA COMUNIDAD' : 'UNIRME A LA COMUNIDAD'}
        </button>
      </section>
    </div>
  );
}
