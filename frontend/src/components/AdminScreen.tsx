import React, { useEffect, useRef, useState } from 'react';
import { BadgeCheck, CalendarDays, FileCheck2, FileText, ImagePlus, Newspaper, Pencil, Plus, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import {
  approveCoachApplication,
  createAdminCommunity,
  createAdminEvent,
  createAdminNews,
  deleteAdminCommunity,
  deleteAdminEvent,
  deleteAdminNews,
  deleteAdminPost,
  fetchAdminCoachApplications,
  fetchAdminCoachEvidence,
  fetchAdminCommunities,
  fetchAdminEvents,
  fetchAdminNews,
  fetchAdminPosts,
  rejectCoachApplication,
  uploadAdminEventImage,
  updateAdminCommunity,
  updateAdminEvent,
  updateAdminNews,
} from '../services/api';
import { AdminCommunity, CoachApplication, NewsItem, PostItem, SportsEvent } from '../types';

type AdminSection = 'events' | 'communities' | 'news' | 'posts' | 'coach-applications';

interface EventDraft {
  title: string;
  date: string;
  location: string;
  description: string;
  price: string;
  image: string;
  isFeatured: boolean;
  featuredBadge: string;
}

interface CommunityDraft {
  name: string;
  discipline: string;
  description: string;
  location: string;
  level: string;
  type: string;
  visibility: string;
  image: string;
}

interface NewsDraft {
  title: string;
  subtitle: string;
  category: NewsItem['category'];
  categoryColor: string;
  image: string;
}

const EMPTY_DRAFT: EventDraft = {
  title: '',
  date: '',
  location: '',
  description: '',
  price: '',
  image: '',
  isFeatured: false,
  featuredBadge: '',
};

const EMPTY_COMMUNITY_DRAFT: CommunityDraft = {
  name: '',
  discipline: 'Running',
  description: '',
  location: '',
  level: 'PRINCIPIANTE',
  type: 'RECREACION',
  visibility: 'PUBLICA',
  image: '',
};

const EMPTY_NEWS_DRAFT: NewsDraft = {
  title: '',
  subtitle: '',
  category: 'ATLETISMO',
  categoryColor: '#0157a2',
  image: '',
};

const COMMUNITY_DISCIPLINES = [
  'Atletismo', 'Running', 'Ciclismo', 'Natación', 'Fútbol', 'Gimnasio', 'Trail Running', 'Otros deportes',
];

const MAX_EVENT_IMAGE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_EVENT_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

const fieldClassName = 'w-full rounded-xl border border-[#deded8] bg-white px-3 py-2.5 text-sm text-[#171717] outline-none transition-colors placeholder:text-[#9b9b95] focus:border-[#0157a2] focus:ring-2 focus:ring-[#0157a2]/15';
const buttonClassName = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#deded8] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#3f3f3b] transition-colors hover:border-[#0157a2] hover:text-[#0157a2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] disabled:cursor-not-allowed disabled:opacity-50';

function draftFromEvent(event: SportsEvent): EventDraft {
  return {
    title: event.title,
    date: event.date,
    location: event.location,
    description: event.description,
    price: event.price ?? '',
    image: event.image ?? '',
    isFeatured: Boolean(event.isFeatured),
    featuredBadge: event.featuredBadge ?? '',
  };
}

function toEventPayload(draft: EventDraft, existing?: SportsEvent): Omit<SportsEvent, 'id'> {
  return {
    title: draft.title.trim(),
    date: draft.date.trim(),
    location: draft.location.trim(),
    description: draft.description.trim(),
    price: draft.price.trim(),
    image: draft.image.trim(),
    isFeatured: draft.isFeatured,
    featuredBadge: draft.isFeatured ? draft.featuredBadge.trim() : '',
    isInscribed: existing?.isInscribed ?? false,
    attendeesCount: existing?.attendeesCount ?? '0',
    attendeeAvatars: existing?.attendeeAvatars ?? [],
    spotsBadge: existing?.spotsBadge ?? '',
  };
}

function communityDraftFrom(community: AdminCommunity): CommunityDraft {
  return {
    name: community.name,
    discipline: community.discipline,
    description: community.description ?? '',
    location: community.location ?? '',
    level: community.level ?? 'PRINCIPIANTE',
    type: community.type ?? 'RECREACION',
    visibility: community.visibility ?? 'PUBLICA',
    image: community.image ?? '',
  };
}

function toCommunityPayload(draft: CommunityDraft): Omit<AdminCommunity, 'id' | 'membersCount' | 'isMember' | 'hasUnread'> {
  return {
    name: draft.name.trim(),
    discipline: draft.discipline,
    description: draft.description.trim(),
    location: draft.location.trim(),
    level: draft.level,
    type: draft.type,
    visibility: draft.visibility,
    image: draft.image.trim(),
  };
}

function newsDraftFrom(news: NewsItem): NewsDraft {
  return {
    title: news.title,
    subtitle: news.subtitle,
    category: news.category,
    categoryColor: news.categoryColor || '#171717',
    image: news.image ?? '',
  };
}

function toNewsPayload(draft: NewsDraft): Omit<NewsItem, 'id'> {
  return {
    title: draft.title.trim(),
    subtitle: draft.subtitle.trim(),
    category: draft.category,
    categoryColor: draft.categoryColor,
    image: draft.image.trim(),
  };
}

export const AdminScreen: React.FC = () => {
  const [section, setSection] = useState<AdminSection>('events');
  const [events, setEvents] = useState<SportsEvent[]>([]);
  const [communities, setCommunities] = useState<AdminCommunity[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [coachApplications, setCoachApplications] = useState<CoachApplication[]>([]);
  const [evidencePreview, setEvidencePreview] = useState<{ url: string; type: string; name: string } | null>(null);
  const [draft, setDraft] = useState<EventDraft>(EMPTY_DRAFT);
  const [communityDraft, setCommunityDraft] = useState<CommunityDraft>(EMPTY_COMMUNITY_DRAFT);
  const [newsDraft, setNewsDraft] = useState<NewsDraft>(EMPTY_NEWS_DRAFT);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [localImagePreview, setLocalImagePreview] = useState('');
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [editingEvent, setEditingEvent] = useState<SportsEvent | null>(null);
  const [editingCommunity, setEditingCommunity] = useState<AdminCommunity | null>(null);
  const [editingNews, setEditingNews] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const imageInputRef = useRef<HTMLInputElement>(null);

  const loadContent = async () => {
    setError('');
    try {
      const [nextEvents, nextCommunities, nextNews, nextPosts, nextApplications] = await Promise.all([
        fetchAdminEvents(),
        fetchAdminCommunities(),
        fetchAdminNews(),
        fetchAdminPosts(),
        fetchAdminCoachApplications(),
      ]);
      setEvents(nextEvents);
      setCommunities(nextCommunities);
      setNews(nextNews);
      setPosts(nextPosts);
      setCoachApplications(nextApplications);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo cargar el contenido.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadContent();
  }, []);

  useEffect(() => () => {
    if (evidencePreview) URL.revokeObjectURL(evidencePreview.url);
  }, [evidencePreview]);

  useEffect(() => {
    if (!selectedImage) {
      setLocalImagePreview('');
      return;
    }

    const previewUrl = URL.createObjectURL(selectedImage);
    setLocalImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  const selectImageFile = (file?: File) => {
    if (!file) return;
    if (!ACCEPTED_EVENT_IMAGE_TYPES.has(file.type)) {
      setError('Selecciona una imagen JPG, PNG, GIF o WEBP.');
      return;
    }
    if (file.size > MAX_EVENT_IMAGE_SIZE) {
      setError('La imagen debe pesar hasta 10 MB.');
      return;
    }

    setError('');
    setNotice('');
    setDraft(current => ({ ...current, image: '' }));
    setSelectedImage(file);
  };

  const resetDraft = () => {
    setEditingEvent(null);
    setDraft(EMPTY_DRAFT);
    setSelectedImage(null);
    setIsDraggingImage(false);
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const resetCommunityDraft = () => {
    setEditingCommunity(null);
    setCommunityDraft(EMPTY_COMMUNITY_DRAFT);
  };

  const resetNewsDraft = () => {
    setEditingNews(null);
    setNewsDraft(EMPTY_NEWS_DRAFT);
  };

  const saveCommunity = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setWorking(true);
    try {
      const payload = toCommunityPayload(communityDraft);
      const saved = editingCommunity
        ? await updateAdminCommunity(editingCommunity.id, payload)
        : await createAdminCommunity(payload);
      setCommunities(current => editingCommunity
        ? current.map(item => item.id === saved.id ? saved : item)
        : [saved, ...current]);
      setNotice(editingCommunity ? 'Comunidad actualizada.' : 'Comunidad creada.');
      resetCommunityDraft();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo guardar la comunidad.');
    } finally {
      setWorking(false);
    }
  };

  const removeCommunity = async (community: AdminCommunity) => {
    if (!window.confirm(`¿Eliminar la comunidad “${community.name}”? Se quitarán sus membresías. No se puede eliminar si tiene publicaciones.`)) return;
    setError('');
    setNotice('');
    setWorking(true);
    try {
      await deleteAdminCommunity(community.id);
      setCommunities(current => current.filter(item => item.id !== community.id));
      if (editingCommunity?.id === community.id) resetCommunityDraft();
      setNotice('Comunidad eliminada.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo eliminar la comunidad.');
    } finally {
      setWorking(false);
    }
  };

  const saveNewsItem = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setWorking(true);
    try {
      const payload = toNewsPayload(newsDraft);
      const saved = editingNews
        ? await updateAdminNews(editingNews.id, payload)
        : await createAdminNews(payload);
      setNews(current => editingNews
        ? current.map(item => item.id === saved.id ? saved : item)
        : [saved, ...current]);
      setNotice(editingNews ? 'Noticia actualizada.' : 'Noticia publicada.');
      resetNewsDraft();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo guardar la noticia.');
    } finally {
      setWorking(false);
    }
  };

  const removeNewsItem = async (item: NewsItem) => {
    if (!window.confirm(`¿Eliminar la noticia “${item.title}”?`)) return;
    setError('');
    setNotice('');
    setWorking(true);
    try {
      await deleteAdminNews(item.id);
      setNews(current => current.filter(newsItem => newsItem.id !== item.id));
      if (editingNews?.id === item.id) resetNewsDraft();
      setNotice('Noticia eliminada.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo eliminar la noticia.');
    } finally {
      setWorking(false);
    }
  };

  const saveEvent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setWorking(true);
    try {
      const image = selectedImage ? await uploadAdminEventImage(selectedImage) : draft.image;
      const payload = toEventPayload({ ...draft, image }, editingEvent ?? undefined);
      const saved = editingEvent
        ? await updateAdminEvent(editingEvent.id, payload)
        : await createAdminEvent(payload);
      setEvents(current => editingEvent
        ? current.map(item => item.id === saved.id ? saved : item)
        : [saved, ...current]);
      setNotice(editingEvent ? 'Evento actualizado.' : 'Evento publicado.');
      resetDraft();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo guardar el evento.');
    } finally {
      setWorking(false);
    }
  };

  const removeEvent = async (event: SportsEvent) => {
    if (!window.confirm(`¿Eliminar el evento “${event.title}”?`)) return;
    setError('');
    setNotice('');
    setWorking(true);
    try {
      await deleteAdminEvent(event.id);
      setEvents(current => current.filter(item => item.id !== event.id));
      if (editingEvent?.id === event.id) resetDraft();
      setNotice('Evento eliminado.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo eliminar el evento.');
    } finally {
      setWorking(false);
    }
  };

  const removePost = async (post: PostItem) => {
    if (!window.confirm('¿Retirar esta publicación de la comunidad?')) return;
    setError('');
    setNotice('');
    setWorking(true);
    try {
      await deleteAdminPost(post.id);
      setPosts(current => current.filter(item => item.id !== post.id));
      setNotice('Publicación retirada.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo retirar la publicación.');
    } finally {
      setWorking(false);
    }
  };

  const reviewCoachApplication = async (
    application: CoachApplication,
    decision: 'approve' | 'reject',
  ) => {
    const reason = decision === 'reject'
      ? window.prompt(`Motivo para rechazar la solicitud de ${application.name}:`)?.trim()
      : '';
    if (decision === 'reject' && !reason) return;

    setError('');
    setNotice('');
    setWorking(true);
    try {
      if (decision === 'approve') {
        await approveCoachApplication(application.id);
        setNotice(`Se aprobó la solicitud de ${application.name}.`);
      } else {
        await rejectCoachApplication(application.id, reason);
        setNotice(`Se rechazó la solicitud de ${application.name}.`);
      }
      setCoachApplications(current => current.filter(item => item.id !== application.id));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo revisar la solicitud.');
    } finally {
      setWorking(false);
    }
  };

  const openCoachEvidence = async (application: CoachApplication) => {
    setError('');
    try {
      const evidence = await fetchAdminCoachEvidence(application.id);
      const url = URL.createObjectURL(evidence);
      setEvidencePreview({
        url,
        type: application.evidenceContentType,
        name: application.evidenceFileName,
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo abrir la acreditación.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 pb-24 pt-7 sm:px-6 lg:pt-9">
      <header className="flex flex-col gap-3 border-b border-[#deded8] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#0157a2]">
            <ShieldCheck className="h-4 w-4" />
            Administración
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">Contenido de Track Rebels</h1>
          <p className="mt-1 text-sm text-[#6f6f6a]">Gestiona eventos, comunidades y noticias; modera las publicaciones.</p>
        </div>
        <button type="button" onClick={() => void loadContent()} className={buttonClassName} disabled={loading || working}>
          Actualizar contenido
        </button>
      </header>

      {(error || notice) && (
        <div
          role={error ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}
        >
          {error || notice}
        </div>
      )}

      <nav aria-label="Secciones de administración" className="flex gap-2 overflow-x-auto border-b border-[#deded8]">
        <button
          type="button"
          onClick={() => setSection('events')}
          aria-pressed={section === 'events'}
          className={`inline-flex min-h-11 min-w-max items-center gap-2 border-b-2 px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] ${section === 'events' ? 'border-[#0157a2] text-[#0157a2]' : 'border-transparent text-[#6f6f6a] hover:text-[#0157a2]'}`}
        >
          <CalendarDays className="h-4 w-4" />
          Eventos <span className="text-xs">{events.length}</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('communities')}
          aria-pressed={section === 'communities'}
          className={`inline-flex min-h-11 min-w-max items-center gap-2 border-b-2 px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] ${section === 'communities' ? 'border-[#0157a2] text-[#0157a2]' : 'border-transparent text-[#6f6f6a] hover:text-[#0157a2]'}`}
        >
          <Users className="h-4 w-4" />
          Comunidades <span className="text-xs">{communities.length}</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('news')}
          aria-pressed={section === 'news'}
          className={`inline-flex min-h-11 min-w-max items-center gap-2 border-b-2 px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] ${section === 'news' ? 'border-[#0157a2] text-[#0157a2]' : 'border-transparent text-[#6f6f6a] hover:text-[#0157a2]'}`}
        >
          <Newspaper className="h-4 w-4" />
          Noticias <span className="text-xs">{news.length}</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('posts')}
          aria-pressed={section === 'posts'}
          className={`inline-flex min-h-11 min-w-max items-center gap-2 border-b-2 px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] ${section === 'posts' ? 'border-[#0157a2] text-[#0157a2]' : 'border-transparent text-[#6f6f6a] hover:text-[#0157a2]'}`}
        >
          <FileText className="h-4 w-4" />
          Publicaciones <span className="text-xs">{posts.length}</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('coach-applications')}
          aria-pressed={section === 'coach-applications'}
          className={`inline-flex min-h-11 min-w-max items-center gap-2 border-b-2 px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] ${section === 'coach-applications' ? 'border-[#0157a2] text-[#0157a2]' : 'border-transparent text-[#6f6f6a] hover:text-[#0157a2]'}`}
        >
          <FileCheck2 className="h-4 w-4" />
          Solicitudes de entrenador <span className="text-xs">{coachApplications.length}</span>
        </button>
      </nav>

      {loading ? (
        <p className="py-12 text-center text-sm text-[#6f6f6a]" role="status">Cargando contenido…</p>
      ) : section === 'events' ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)]">
          <section aria-labelledby="admin-events-title" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 id="admin-events-title" className="text-lg font-bold">Eventos publicados</h2>
              <button
                type="button"
                onClick={resetDraft}
                className={`${buttonClassName} border-[#0157a2] text-[#0157a2]`}
              >
                <Plus className="h-4 w-4" />
                Nuevo evento
              </button>
            </div>
            {events.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#c8c8c0] bg-white px-4 py-8 text-center text-sm text-[#6f6f6a]">
                Todavía no hay eventos guardados.
              </p>
            ) : events.map(event => (
              <article key={event.id} className="flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#e5e5e0] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                {event.image && <img src={event.image} alt="" className="h-20 w-full object-cover sm:w-28" loading="lazy" />}
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-[#171717]">{event.title}</h3>
                  <p className="mt-1 text-xs text-[#6f6f6a]">{event.date} · {event.location}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEvent(event);
                      setDraft(draftFromEvent(event));
                      setSelectedImage(null);
                      if (imageInputRef.current) imageInputRef.current.value = '';
                    }}
                    className={buttonClassName}
                    aria-label={`Editar ${event.title}`}
                    disabled={working}
                  >
                    <Pencil className="h-4 w-4" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeEvent(event)}
                    className={`${buttonClassName} text-red-700 hover:border-red-600 hover:text-red-700`}
                    aria-label={`Eliminar ${event.title}`}
                    disabled={working}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </section>

          <section aria-labelledby="admin-event-form-title" className="surface-card h-fit p-5 sm:p-6">
            <h2 id="admin-event-form-title" className="mb-4 text-lg font-bold">
              {editingEvent ? 'Editar evento' : 'Crear evento'}
            </h2>
            <form onSubmit={saveEvent} className="space-y-3">
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                Nombre del evento
                <input className={fieldClassName} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} required maxLength={180} />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                Fecha y hora
                <input className={fieldClassName} value={draft.date} onChange={event => setDraft({ ...draft, date: event.target.value })} required maxLength={100} placeholder="Sábado 15 de marzo, 8:00" />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                Lugar
                <input className={fieldClassName} value={draft.location} onChange={event => setDraft({ ...draft, location: event.target.value })} required maxLength={180} />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                Descripción
                <textarea className={`${fieldClassName} min-h-24 resize-y`} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} required maxLength={2000} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                  Precio
                  <input className={fieldClassName} value={draft.price} onChange={event => setDraft({ ...draft, price: event.target.value })} maxLength={80} placeholder="Gratis" />
                </label>
                <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                  URL de imagen
                  <input
                    className={fieldClassName}
                    type="url"
                    value={draft.image}
                    onChange={event => {
                      setSelectedImage(null);
                      setDraft({ ...draft, image: event.target.value });
                    }}
                    maxLength={1000}
                    placeholder="https://…"
                  />
                </label>
              </div>
              <div
                onDragOver={event => {
                  event.preventDefault();
                  setIsDraggingImage(true);
                }}
                onDragLeave={() => setIsDraggingImage(false)}
                onDrop={event => {
                  event.preventDefault();
                  setIsDraggingImage(false);
                  selectImageFile(event.dataTransfer.files[0]);
                }}
                className={`relative rounded-xl border border-dashed p-3 transition-colors duration-150 focus-within:ring-2 focus-within:ring-[#0157a2] ${
                  isDraggingImage
                    ? 'border-[#0157a2] bg-[#e8f1f8]'
                    : 'border-[#c8c8c0] bg-[#fafaf8] hover:border-[#0157a2]'
                }`}
              >
                <input
                  ref={imageInputRef}
                  id="admin-event-image"
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  className="sr-only"
                  disabled={working}
                  onChange={event => {
                    selectImageFile(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
                <label htmlFor="admin-event-image" className="flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 text-center text-sm text-[#3f3f3b]">
                  <ImagePlus className="h-5 w-5 text-[#0157a2]" />
                  <span>
                    Arrastra una imagen o <span className="font-bold text-[#0157a2]">elige un archivo</span>
                  </span>
                  <span className="text-xs text-[#6f6f6a]">JPG, PNG, GIF o WEBP · Máximo 10 MB</span>
                </label>
              </div>
              {(localImagePreview || draft.image) && (
                <div className="relative overflow-hidden rounded-xl border border-[#e5e5e0] bg-[#f5f5f1]">
                  <img
                    src={localImagePreview || draft.image}
                    alt="Vista previa de la imagen del evento"
                    className="h-36 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedImage(null);
                      setDraft(current => ({ ...current, image: '' }));
                      if (imageInputRef.current) imageInputRef.current.value = '';
                    }}
                    className="absolute right-2 top-2 inline-flex min-h-9 items-center gap-1 bg-white/95 px-2 text-xs font-bold text-[#3f3f3b] shadow-sm hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
                    aria-label="Quitar imagen del evento"
                  >
                    <X className="h-4 w-4" />
                    Quitar
                  </button>
                </div>
              )}
              <label className="flex min-h-10 items-center gap-2 text-sm text-[#3f3f3b]">
                <input type="checkbox" checked={draft.isFeatured} onChange={event => setDraft({ ...draft, isFeatured: event.target.checked })} className="h-4 w-4 accent-[#0157a2]" />
                Destacar este evento
              </label>
              {draft.isFeatured && (
                <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                  Etiqueta del destacado
                  <input className={fieldClassName} value={draft.featuredBadge} onChange={event => setDraft({ ...draft, featuredBadge: event.target.value })} maxLength={80} placeholder="DESTACADO" />
                </label>
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                <button type="submit" className="min-h-11 rounded-lg bg-[#0157a2] px-5 text-sm font-bold text-white transition-colors hover:bg-[#034579] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2 disabled:opacity-50" disabled={working}>
                  {working ? 'Guardando…' : editingEvent ? 'Guardar cambios' : 'Publicar evento'}
                </button>
                {editingEvent && <button type="button" onClick={resetDraft} className={buttonClassName} disabled={working}>Cancelar</button>}
              </div>
            </form>
          </section>
        </div>
      ) : section === 'communities' ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)]">
          <section aria-labelledby="admin-communities-title" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="admin-communities-title" className="text-lg font-bold">Comunidades</h2>
                <p className="mt-1 text-sm text-[#6f6f6a]">Crea y actualiza los grupos deportivos.</p>
              </div>
              <button
                type="button"
                onClick={resetCommunityDraft}
                className={`${buttonClassName} shrink-0 border-[#0157a2] text-[#0157a2]`}
                disabled={working}
              >
                <Plus className="h-4 w-4" />
                Nueva
              </button>
            </div>
            {communities.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#c8c8c0] bg-white px-4 py-8 text-center text-sm text-[#6f6f6a]">
                Todavía no hay comunidades guardadas.
              </p>
            ) : communities.map(community => (
              <article key={community.id} className="flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#e5e5e0] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                {community.image && <img src={community.image} alt="" className="h-20 w-full rounded-lg object-cover sm:w-28" loading="lazy" />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-[#171717]">{community.name}</h3>
                    <span className="rounded-full bg-[#e8f1f8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0157a2]">
                      {community.visibility === 'PRIVADA' ? 'Privada' : 'Pública'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6f6f6a]">
                    {community.discipline} · {community.level} · {community.location || 'Sin ubicación'}
                  </p>
                  {community.description && <p className="mt-2 line-clamp-2 text-sm text-[#3f3f3b]">{community.description}</p>}
                  <p className="mt-2 text-xs text-[#6f6f6a]">{community.membersCount || '0 Miembros'}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCommunity(community);
                      setCommunityDraft(communityDraftFrom(community));
                    }}
                    className={buttonClassName}
                    aria-label={`Editar ${community.name}`}
                    disabled={working}
                  >
                    <Pencil className="h-4 w-4" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeCommunity(community)}
                    className={`${buttonClassName} text-red-700 hover:border-red-600 hover:text-red-700`}
                    aria-label={`Eliminar ${community.name}`}
                    disabled={working}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </section>

          <section aria-labelledby="admin-community-form-title" className="surface-card h-fit p-5 sm:p-6">
            <h2 id="admin-community-form-title" className="mb-4 text-lg font-bold">
              {editingCommunity ? 'Editar comunidad' : 'Crear comunidad'}
            </h2>
            <form onSubmit={saveCommunity} className="space-y-3">
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                Nombre
                <input className={fieldClassName} value={communityDraft.name} onChange={event => setCommunityDraft({ ...communityDraft, name: event.target.value })} required maxLength={100} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                  Disciplina
                  <select className={fieldClassName} value={communityDraft.discipline} onChange={event => setCommunityDraft({ ...communityDraft, discipline: event.target.value })}>
                    {COMMUNITY_DISCIPLINES.map(discipline => <option key={discipline}>{discipline}</option>)}
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                  Nivel
                  <select className={fieldClassName} value={communityDraft.level} onChange={event => setCommunityDraft({ ...communityDraft, level: event.target.value })}>
                    <option value="PRINCIPIANTE">Principiante</option>
                    <option value="INTERMEDIO">Intermedio</option>
                    <option value="AVANZADO">Avanzado</option>
                  </select>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                  Tipo
                  <select className={fieldClassName} value={communityDraft.type} onChange={event => setCommunityDraft({ ...communityDraft, type: event.target.value })}>
                    <option value="ENTRENAMIENTO">Entrenamiento</option>
                    <option value="COMPETICION">Competición</option>
                    <option value="RECREACION">Recreación</option>
                    <option value="APRENDIZAJE">Aprendizaje</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                  Visibilidad
                  <select className={fieldClassName} value={communityDraft.visibility} onChange={event => setCommunityDraft({ ...communityDraft, visibility: event.target.value })}>
                    <option value="PUBLICA">Pública</option>
                    <option value="PRIVADA">Privada</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                Ubicación
                <input className={fieldClassName} value={communityDraft.location} onChange={event => setCommunityDraft({ ...communityDraft, location: event.target.value })} maxLength={160} />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                Descripción
                <textarea className={`${fieldClassName} min-h-24 resize-y`} value={communityDraft.description} onChange={event => setCommunityDraft({ ...communityDraft, description: event.target.value })} maxLength={1000} />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                URL de imagen
                <input className={fieldClassName} type="url" value={communityDraft.image} onChange={event => setCommunityDraft({ ...communityDraft, image: event.target.value })} maxLength={500} placeholder="https://…" />
              </label>
              <div className="flex flex-wrap gap-2 pt-2">
                <button type="submit" className="min-h-11 rounded-lg bg-[#0157a2] px-5 text-sm font-bold text-white transition-colors hover:bg-[#034579] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2 disabled:opacity-50" disabled={working}>
                  {working ? 'Guardando…' : editingCommunity ? 'Guardar cambios' : 'Crear comunidad'}
                </button>
                {editingCommunity && <button type="button" onClick={resetCommunityDraft} className={buttonClassName} disabled={working}>Cancelar</button>}
              </div>
            </form>
          </section>
        </div>
      ) : section === 'news' ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)]">
          <section aria-labelledby="admin-news-title" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="admin-news-title" className="text-lg font-bold">Noticias del Inicio</h2>
                <p className="mt-1 text-sm text-[#6f6f6a]">Publica y actualiza las noticias que aparecen en la página de Inicio.</p>
              </div>
              <button
                type="button"
                onClick={resetNewsDraft}
                className={`${buttonClassName} shrink-0 border-[#0157a2] text-[#0157a2]`}
                disabled={working}
              >
                <Plus className="h-4 w-4" />
                Nueva
              </button>
            </div>
            {news.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#c8c8c0] bg-white px-4 py-8 text-center text-sm text-[#6f6f6a]">
                Todavía no hay noticias guardadas.
              </p>
            ) : news.map(item => (
              <article key={item.id} className="flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#e5e5e0] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                {item.image && <img src={item.image} alt="" className="h-20 w-full rounded-lg object-cover sm:w-28" loading="lazy" />}
                <div className="min-w-0 flex-1 border-l-4 pl-3" style={{ borderColor: item.categoryColor || '#171717' }}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0157a2]">{item.category}</span>
                  <h3 className="mt-1 font-bold text-[#171717]">{item.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-[#6f6f6a]">{item.subtitle}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNews(item);
                      setNewsDraft(newsDraftFrom(item));
                    }}
                    className={buttonClassName}
                    aria-label={`Editar ${item.title}`}
                    disabled={working}
                  >
                    <Pencil className="h-4 w-4" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeNewsItem(item)}
                    className={`${buttonClassName} text-red-700 hover:border-red-600 hover:text-red-700`}
                    aria-label={`Eliminar ${item.title}`}
                    disabled={working}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </section>

          <section aria-labelledby="admin-news-form-title" className="surface-card h-fit p-5 sm:p-6">
            <h2 id="admin-news-form-title" className="mb-4 text-lg font-bold">
              {editingNews ? 'Editar noticia' : 'Crear noticia'}
            </h2>
            <form onSubmit={saveNewsItem} className="space-y-3">
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                Título
                <input className={fieldClassName} value={newsDraft.title} onChange={event => setNewsDraft({ ...newsDraft, title: event.target.value })} required maxLength={180} />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                Resumen
                <textarea className={`${fieldClassName} min-h-20 resize-y`} value={newsDraft.subtitle} onChange={event => setNewsDraft({ ...newsDraft, subtitle: event.target.value })} required maxLength={300} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                  Categoría
                  <select className={fieldClassName} value={newsDraft.category} onChange={event => setNewsDraft({ ...newsDraft, category: event.target.value as NewsItem['category'] })}>
                    <option value="ATLETISMO">Atletismo</option>
                    <option value="ENTRENAMIENTO">Entrenamiento</option>
                    <option value="NUTRICIÓN">Nutrición</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                  Color de categoría
                  <select className={fieldClassName} value={newsDraft.categoryColor} onChange={event => setNewsDraft({ ...newsDraft, categoryColor: event.target.value })}>
                    <option value="#0157a2">Azul Track Rebels</option>
                    <option value="#034579">Azul oscuro</option>
                    <option value="#171717">Negro</option>
                    <option value="#5b2c83">Morado</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1 text-xs font-semibold text-[#3f3f3b]">
                URL de imagen
                <input className={fieldClassName} type="url" value={newsDraft.image} onChange={event => setNewsDraft({ ...newsDraft, image: event.target.value })} maxLength={1000} placeholder="https://…" />
              </label>
              {newsDraft.image && <img src={newsDraft.image} alt="Vista previa de la noticia" className="h-36 w-full rounded-xl object-cover" />}
              <div className="flex flex-wrap gap-2 pt-2">
                <button type="submit" className="min-h-11 rounded-lg bg-[#0157a2] px-5 text-sm font-bold text-white transition-colors hover:bg-[#034579] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2 disabled:opacity-50" disabled={working}>
                  {working ? 'Guardando…' : editingNews ? 'Guardar cambios' : 'Publicar noticia'}
                </button>
                {editingNews && <button type="button" onClick={resetNewsDraft} className={buttonClassName} disabled={working}>Cancelar</button>}
              </div>
            </form>
          </section>
        </div>
      ) : section === 'posts' ? (
        <section aria-labelledby="admin-posts-title" className="space-y-3">
          <div>
            <h2 id="admin-posts-title" className="text-lg font-bold">Moderación de publicaciones</h2>
            <p className="mt-1 text-sm text-[#6f6f6a]">Retira contenido que incumpla las normas de la comunidad.</p>
          </div>
          {posts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#c8c8c0] bg-white px-4 py-8 text-center text-sm text-[#6f6f6a]">
              No hay publicaciones guardadas para moderar.
            </p>
          ) : posts.map(post => (
            <article key={post.id} className="flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#e5e5e0] bg-white p-4 shadow-sm sm:flex-row">
              <div className="flex min-w-0 flex-1 gap-3">
                <img src={post.avatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" loading="lazy" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold">{post.author} <span className="font-normal text-[#6f6f6a]">· {post.community} · {post.timeAgo}</span></h3>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#3f3f3b]">{post.content}</p>
                  {post.image && <img src={post.image} alt="Imagen de la publicación" className="mt-3 max-h-56 max-w-full object-cover" loading="lazy" />}
                  <p className="mt-2 text-xs text-[#6f6f6a]">{post.likes} me gusta · {post.comments} comentarios</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void removePost(post)}
                className={`${buttonClassName} self-start text-red-700 hover:border-red-600 hover:text-red-700`}
                disabled={working}
              >
                <Trash2 className="h-4 w-4" />
                Retirar
              </button>
            </article>
          ))}
        </section>
      ) : (
        <section aria-labelledby="coach-applications-title" className="space-y-3">
          <div>
            <h2 id="coach-applications-title" className="text-lg font-bold">Solicitudes pendientes</h2>
            <p className="mt-1 text-sm text-[#6f6f6a]">Revisa los datos y la acreditación antes de asignar el rol de entrenador.</p>
          </div>
          {coachApplications.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#c8c8c0] bg-white px-4 py-8 text-center text-sm text-[#6f6f6a]">
              No hay solicitudes pendientes de revisión.
            </p>
          ) : coachApplications.map(application => (
            <article key={application.id} className="rounded-2xl border border-[#e5e5e0] bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#171717]">{application.name}</h3>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                      Pendiente
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6f6f6a]">{application.email}</p>
                  <p className="mt-3 text-sm font-semibold text-[#171717]">{application.specialty}</p>
                  <p className="mt-1 text-xs text-[#6f6f6a]">
                    {application.experienceYears} años · {application.disciplines.join(', ')}
                  </p>
                  {application.bio && (
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#3f3f3b]">{application.bio}</p>
                  )}
                  <p className="mt-3 text-[11px] text-[#6f6f6a]">
                    Enviada el {new Date(application.submittedAt).toLocaleString('es-MX')}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void openCoachEvidence(application)}
                    disabled={working}
                    className={buttonClassName}
                  >
                    <FileText className="h-4 w-4" /> Ver acreditación
                  </button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#ecece8] pt-4">
                <button
                  type="button"
                  onClick={() => void reviewCoachApplication(application, 'approve')}
                  disabled={working}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#0157a2] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#034579] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] disabled:cursor-wait disabled:opacity-50"
                >
                  <BadgeCheck className="h-4 w-4" /> Aprobar
                </button>
                <button
                  type="button"
                  onClick={() => void reviewCoachApplication(application, 'reject')}
                  disabled={working}
                  className={`${buttonClassName} text-red-700 hover:border-red-600 hover:text-red-700`}
                >
                  <X className="h-4 w-4" /> Rechazar
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {evidencePreview && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-3 sm:p-6"
          role="presentation"
          onMouseDown={event => { if (event.target === event.currentTarget) setEvidencePreview(null); }}
          onKeyDown={event => { if (event.key === 'Escape') setEvidencePreview(null); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="coach-evidence-title"
            className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
          >
            <header className="flex items-center justify-between gap-3 border-b border-[#e5e5e0] px-4 py-3">
              <div className="min-w-0">
                <h2 id="coach-evidence-title" className="truncate text-sm font-bold text-[#171717]">Acreditación del entrenador</h2>
                <p className="truncate text-xs text-[#6f6f6a]">{evidencePreview.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEvidencePreview(null)}
                aria-label="Cerrar acreditación"
                className="rounded-full bg-[#ecece8] p-2 text-[#6f6f6a] hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto bg-[#f5f5f1] p-3">
              {evidencePreview.type === 'application/pdf' ? (
                <iframe title="Documento de acreditación" src={evidencePreview.url} className="h-[70dvh] w-full bg-white" />
              ) : (
                <img src={evidencePreview.url} alt="Foto de acreditación del entrenador" className="mx-auto max-h-[70dvh] max-w-full object-contain" />
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
