import React, { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowUpRight, Calendar, ChevronRight, Lightbulb, MapPin, Users } from 'lucide-react';
import { INITIAL_EVENTS, INITIAL_POSTS, NEWS_ITEMS } from '../data/mockData';
import { fetchEvents, fetchNews, fetchPosts } from '../services/api';
import { AccountUser, NewsItem, PostItem, SportsEvent, TabType } from '../types';
import { MagicCard } from './MagicCard';
import { SocialPostCard } from './SocialPostCard';

interface HomeScreenProps {
  onNavigate: (tab: TabType) => void;
  user: AccountUser | null;
  onRequireAuth: () => void;
  onSelectEvent?: (eventId: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate, user, onRequireAuth, onSelectEvent }) => {
  const [events, setEvents] = useState<SportsEvent[]>(INITIAL_EVENTS);
  const [newsItems, setNewsItems] = useState<NewsItem[]>(NEWS_ITEMS);
  const [posts, setPosts] = useState<PostItem[]>(INITIAL_POSTS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [showAllNews, setShowAllNews] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  const handlePostChange = useCallback((postId: string, changes: Partial<PostItem>) => {
    setPosts(current => current.map(post => post.id === postId ? { ...post, ...changes } : post));
  }, []);

  useEffect(() => {
    let active = true;

    Promise.all([fetchEvents(), fetchNews(), fetchPosts()]).then(([nextEvents, nextNews, nextPosts]) => {
      if (!active) return;
      setEvents(nextEvents);
      setNewsItems(nextNews);
      setPosts(nextPosts);
    }).catch(error => {
      if (active) showToast(error instanceof Error ? error.message : 'No se pudo cargar el contenido.');
    });

    return () => {
      active = false;
    };
  }, [showToast]);

  const homePost = posts.find(p => p.id === 'post-home-lucia') || posts[0] || INITIAL_POSTS[0];
  const upcomingEvents = events.slice(2, 4);
  const visibleNews = showAllNews ? newsItems : newsItems.slice(0, 2);

  return (
    <div className="home-screen space-y-10 px-4 pb-24 pt-5 sm:px-6 lg:pt-7">
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#0157a2] text-white px-4 py-2 rounded-full text-xs font-semibold shadow-none animate-fade-in flex items-center gap-2">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      <section>
        <div className="mb-5 flex items-center justify-between gap-3 px-1">
          <h2 className="border-l-[3px] border-[#0157a2] pl-3 text-[18px] font-bold tracking-tight text-[#171717] sm:text-[21px]">
            Noticias Deportivas
          </h2>
          {newsItems.length > 2 && (
            <button
              type="button"
              onClick={() => setShowAllNews(show => !show)}
              aria-expanded={showAllNews}
              className="inline-flex min-h-10 shrink-0 items-center rounded-full px-3 text-[11px] font-bold tracking-wider text-[#0157a2] transition-colors hover:bg-[#e8f1f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
            >
              {showAllNews ? 'VER MENOS' : 'VER TODAS'}
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {visibleNews.map((item) => (
            <MagicCard
              as="article"
              key={item.id}
              onClick={() => setSelectedNews(item)}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setSelectedNews(item);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Leer noticia: ${item.title}`}
              className="group relative isolate flex aspect-[4/3] cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#e5e5e0] bg-[#171717] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2 md:aspect-[16/10]"
            >
              <img
                src={item.image}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                loading="lazy"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <span
                className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white shadow-sm"
                style={{ backgroundColor: item.categoryColor || '#0157a2' }}
              >
                <Activity className="h-3.5 w-3.5" />
                {item.category}
              </span>
              <div className="relative mt-auto flex items-end justify-between gap-4 p-5 sm:p-6">
                <div className="min-w-0">
                  <h3 className="line-clamp-2 text-lg font-bold leading-tight text-white sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 max-w-xl text-xs leading-relaxed text-white/80 sm:text-sm">
                    {item.subtitle}
                  </p>
                </div>
                <span aria-hidden="true" className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/50 bg-white/10 text-white backdrop-blur-sm transition-colors group-hover:bg-white group-hover:text-[#0157a2]">
                  <ArrowUpRight className="h-5 w-5" />
                </span>
              </div>
            </MagicCard>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="whitespace-nowrap border-l-[3px] border-[#0157a2] pl-3 text-[18px] font-bold tracking-tight text-[#171717] sm:text-[21px]">
            Eventos Próximos
          </h2>
          <button
            onClick={() => onNavigate('events')}
            className="ml-auto inline-flex min-h-10 shrink-0 items-center gap-0.5 rounded-full px-1 text-[10px] font-bold tracking-wider text-[#0157a2] transition-colors hover:bg-[#e8f1f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] sm:gap-1 sm:px-3 sm:text-[11px]"
          >
            VER CALENDARIO <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {upcomingEvents.map((evt) => (
            <MagicCard
              key={evt.id}
              onClick={() => (onSelectEvent ? onSelectEvent(evt.id) : onNavigate('events'))}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectEvent ? onSelectEvent(evt.id) : onNavigate('events');
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Ver evento: ${evt.title}`}
              className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#e5e5e0] bg-white text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-[#ecece8]">
                <img
                  src={evt.image}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  loading="lazy"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                {(evt.spotsBadge || evt.featuredBadge) && (
                  <span className="absolute right-3 top-3 rounded-full bg-[#f5f5f1]/95 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#171717] shadow-sm">
                    {evt.spotsBadge || evt.featuredBadge}
                  </span>
                )}
                {evt.isInscribed && (
                  <span className="absolute bottom-3 left-3 rounded-full bg-[#0157a2] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-white">
                    Inscrito
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-[10px] font-semibold uppercase tracking-wide text-[#6f6f6a]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0157a2]" />
                    {evt.date}
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0157a2]" />
                    <span className="truncate">{evt.location}</span>
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold leading-snug text-[#171717]">
                  {evt.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6f6f6a]">
                  {evt.description}
                </p>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#ecece8] pt-4">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                    {evt.price && <span className="text-sm font-bold text-[#171717]">{evt.price}</span>}
                    {evt.attendeesCount && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#6f6f6a]">
                        <Users className="h-3.5 w-3.5 text-[#0157a2]" />
                        {evt.attendeesCount}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#0157a2]">
                    Ver evento <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </MagicCard>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="px-1">
          <h2 className="text-[21px] font-bold tracking-tight text-[#171717]">
            Comunidad y Tips
          </h2>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#0157a2] bg-[#0157a2] p-5 text-white shadow-sm sm:p-6">
          <div className="flex items-center gap-2 border-b border-white/20 pb-3">
            <div className="flex h-6 w-6 items-center justify-center border border-white/30">
              <Lightbulb className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-white/75">
              TIP DEL DÍA
            </span>
          </div>
          <p className="pt-4 text-[14px] font-medium leading-relaxed text-white">
            La hidratación empieza antes del ejercicio. Asegúrate de beber al menos 500ml de agua dos horas antes de tu sesión intensa para un rendimiento óptimo.
          </p>
        </div>

        <SocialPostCard
          post={homePost}
          user={user}
          onRequireAuth={onRequireAuth}
          onPostChange={handlePostChange}
          onToast={showToast}
        />
      </section>

      {selectedNews && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4"
          onMouseDown={event => { if (event.target === event.currentTarget) setSelectedNews(null); }}
          onKeyDown={event => { if (event.key === 'Escape') setSelectedNews(null); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-detail-title"
            className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#e5e5e0] bg-white shadow-lg sm:rounded-2xl"
          >
            <img src={selectedNews.image} alt="" className="max-h-72 w-full object-cover" />
            <div className="p-5">
              <span className="inline-block bg-[#0157a2] px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white">
                {selectedNews.category}
              </span>
              <h2 id="news-detail-title" className="mt-3 text-xl font-bold leading-tight text-[#171717]">
                {selectedNews.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#3f3f3b]">{selectedNews.subtitle}</p>
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                className="mt-5 rounded-sm bg-[#0157a2] px-4 py-2 text-xs font-bold text-white hover:bg-[#034579]"
              >
                CERRAR
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
