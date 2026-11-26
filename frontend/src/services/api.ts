import {
  INITIAL_EVENTS,
  INITIAL_CHALLENGES,
  NEWS_ITEMS,
  INITIAL_POSTS,
  COACHES,
  MY_COMMUNITIES,
  SUGGESTED_COMMUNITIES,
  USER_GOALS,
} from '../data/mockData';
import {
  CommunityChallenge,
  CommunityGroup,
  AdminCommunity,
  CoachApplication,
  Coach,
  AccountUser,
  Course,
  CourseMessage,
  NewsItem,
  PostItem,
  SportsEvent,
  UserGoal,
} from '../types';
import { getSupabaseClient, hasSupabaseConfig } from './supabase';
import {
  fetchPostCommentCount,
  fetchUserContentInteractions,
} from './social';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL ?? 'http://localhost:8081';

async function authenticatedFetch(endpoint: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (!(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const client = hasSupabaseConfig() ? getSupabaseClient() : null;
  const { data: sessionData, error: sessionError } = client
    ? await client.auth.getSession()
    : { data: { session: null }, error: null };
  if (sessionError) throw new Error(`No se pudo recuperar la sesión: ${sessionError.message}`);

  if (sessionData.session?.access_token) {
    headers.set('Authorization', `Bearer ${sessionData.session.access_token}`);
  }

  const request = () => fetch(`${API_BASE_URL}${endpoint}`, {
    ...init,
    credentials: 'omit',
    headers,
  });
  const response = await request();
  if (response.status !== 401 || !client || !sessionData.session) return response;

  const { data: refreshed, error: refreshError } = await client.auth.refreshSession();
  if (refreshError) {
    throw new Error(`Tu sesión expiró y no se pudo renovar: ${refreshError.message}`);
  }
  if (!refreshed.session?.access_token) {
    throw new Error('Tu sesión expiró. Inicia sesión nuevamente para continuar.');
  }

  headers.set('Authorization', `Bearer ${refreshed.session.access_token}`);
  return request();
}

async function fetchJson<T>(endpoint: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function apiRequest<T>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const response = await authenticatedFetch(endpoint, init);
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.detail ?? payload?.message ?? `La solicitud falló (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function normalizeEvent(item: any): SportsEvent {
  return {
    id: item?.id ?? item?.title ?? 'event-default',
    title: item?.title ?? 'Evento sin título',
    date: item?.date ?? 'Fecha por definir',
    location: item?.location ?? 'Ubicación por definir',
    description: item?.description ?? '',
    price: item?.price ?? '',
    image:
      item?.image ??
      'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1200&q=80',
    isFeatured: Boolean(item?.isFeatured ?? false),
    featuredBadge: item?.featuredBadge ?? '',
    isInscribed: Boolean(item?.isInscribed ?? false),
    attendeesCount: item?.attendeesCount ?? '',
    attendeeAvatars: Array.isArray(item?.attendeeAvatars) ? item.attendeeAvatars : [],
    spotsBadge: item?.spotsBadge ?? '',
  };
}

export function normalizeAdminNewsItem(item: any): NewsItem {
  return {
    ...normalizeNewsItem(item),
    image: item?.image ?? '',
  };
}

export function normalizeChallenge(item: any): CommunityChallenge {
  return {
    id: item?.id ?? item?.title ?? 'challenge-default',
    title: item?.title ?? 'Reto sin título',
    organizer: item?.organizer ?? 'TRACK REBELS',
    level: (item?.level ?? 'INTERMEDIO').toUpperCase() as CommunityChallenge['level'],
    currentProgress: item?.currentProgress ?? 0,
    maxProgress: item?.maxProgress ?? 0,
    unit: item?.unit ?? 'KM',
    reward: item?.reward ?? 'Insignia Track Rebels',
    activeParticipants: item?.activeParticipants ?? 0,
    isAccepted: Boolean(item?.isAccepted ?? false),
    avatar: item?.avatar,
    isCustomLogo: Boolean(item?.isCustomLogo ?? false),
  };
}

export function normalizeNewsItem(item: any): NewsItem {
  return {
    id: item?.id ?? item?.title ?? 'news-default',
    title: item?.title ?? 'Noticia sin título',
    subtitle: item?.subtitle ?? '',
    category: (item?.category ?? 'ATLETISMO').toUpperCase() as NewsItem['category'],
    categoryColor: item?.categoryColor ?? '#171717',
    image:
      item?.image ??
      'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=400&q=80',
  };
}

export function normalizePost(item: any): PostItem {
  return {
    id: item?.id ?? item?.title ?? 'post-default',
    author: item?.author ?? 'Track Rebels',
    avatar:
      item?.avatar ??
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    community: item?.community ?? 'Track Rebels',
    timeAgo: item?.timeAgo ?? 'Hace un momento',
    content: item?.content ?? 'Sin contenido disponible.',
    image: item?.image,
    likes: Number(item?.likes ?? 0),
    comments: Number(item?.comments ?? 0),
    isLiked: Boolean(item?.isLiked ?? false),
    isSaved: Boolean(item?.isSaved ?? false),
  };
}

export function normalizeCoach(item: any): Coach {
  return {
    id: item?.id ?? item?.name ?? 'coach-default',
    name: item?.name ?? 'Entrenador',
    specialty: item?.specialty ?? 'Atletismo',
    rating: Number(item?.rating ?? 0),
    experienceYears: Number(item?.experienceYears ?? 0),
    image:
      item?.image ??
      'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=600&q=80',
    isFeatured: Boolean(item?.isFeatured ?? false),
    isVerified: Boolean(item?.isVerified ?? false),
    disciplines: Array.isArray(item?.disciplines) ? item.disciplines : ['Atletismo'],
    bio: item?.bio ?? '',
  };
}

export function normalizeCommunity(item: any): CommunityGroup {
  return {
    id: item?.id ?? item?.name ?? 'community-default',
    name: item?.name ?? 'Comunidad',
    discipline: item?.discipline ?? 'Atletismo',
    membersCount: item?.membersCount ?? '0 Miembros',
    image:
      item?.image ??
      'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=300&q=80',
    isMember: Boolean(item?.isMember ?? false),
    hasUnread: Boolean(item?.hasUnread ?? false),
  };
}

export function normalizeAdminCommunity(item: any): AdminCommunity {
  return {
    ...normalizeCommunity(item),
    image: item?.image ?? '',
    description: item?.description ?? '',
    location: item?.location ?? '',
    level: item?.level ?? 'PRINCIPIANTE',
    type: item?.type ?? 'RECREACION',
    visibility: item?.visibility ?? 'PUBLICA',
  };
}

export function normalizeGoal(item: any): UserGoal {
  return {
    id: item?.id ?? item?.title ?? 'goal-default',
    title: item?.title ?? 'Meta sin título',
    category: item?.category ?? 'Atletismo',
    percentage: Number(item?.percentage ?? 0),
    color: item?.color === 'orange' ? 'orange' : 'blue',
  };
}

export async function fetchEvents(): Promise<SportsEvent[]> {
  const data = await fetchJson<any[]>('/api/eventos');
  const events = data && data.length > 0 ? data.map(normalizeEvent) : INITIAL_EVENTS;
  const interactions = await fetchUserContentInteractions('EVENT', events.map(event => event.id));
  return events.map(event => {
    const state = interactions[event.id];
    return state ? { ...event, isInscribed: state.joined } : event;
  });
}

export async function fetchAdminEvents(): Promise<SportsEvent[]> {
  const data = await apiRequest<any[]>('/api/eventos');
  return data.map(normalizeEvent);
}

export async function createAdminEvent(event: Omit<SportsEvent, 'id'>): Promise<SportsEvent> {
  const created = await apiRequest<any>('/api/eventos', {
    method: 'POST',
    body: JSON.stringify(event),
  });
  return normalizeEvent(created);
}

export async function uploadAdminEventImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const result = await apiRequest<{ url: string }>('/api/eventos/imagenes', {
    method: 'POST',
    body: formData,
  });
  return new URL(result.url, API_BASE_URL).toString();
}

export async function updateAdminEvent(id: string, event: Omit<SportsEvent, 'id'>): Promise<SportsEvent> {
  const updated = await apiRequest<any>(`/api/eventos/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(event),
  });
  return normalizeEvent(updated);
}

export function deleteAdminEvent(id: string): Promise<void> {
  return apiRequest<void>(`/api/eventos/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchChallenges(): Promise<CommunityChallenge[]> {
  const data = await fetchJson<any[]>('/api/retos');
  const challenges = data && data.length > 0 ? data.map(normalizeChallenge) : INITIAL_CHALLENGES;
  const interactions = await fetchUserContentInteractions('CHALLENGE', challenges.map(challenge => challenge.id));
  return challenges.map(challenge => {
    const state = interactions[challenge.id];
    return state ? { ...challenge, isAccepted: state.accepted } : challenge;
  });
}

export async function fetchNews(): Promise<NewsItem[]> {
  const data = await fetchJson<any[]>('/api/noticias');
  if (!data) return NEWS_ITEMS;
  return data.map(normalizeNewsItem);
}

export async function fetchAdminNews(): Promise<NewsItem[]> {
  const data = await apiRequest<any[]>('/api/noticias');
  return data.map(normalizeAdminNewsItem);
}

export async function createAdminNews(news: Omit<NewsItem, 'id'>): Promise<NewsItem> {
  const created = await apiRequest<any>('/api/noticias', {
    method: 'POST',
    body: JSON.stringify(news),
  });
  return normalizeAdminNewsItem(created);
}

export async function updateAdminNews(id: string, news: Omit<NewsItem, 'id'>): Promise<NewsItem> {
  const updated = await apiRequest<any>(`/api/noticias/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(news),
  });
  return normalizeAdminNewsItem(updated);
}

export function deleteAdminNews(id: string): Promise<void> {
  return apiRequest<void>(`/api/noticias/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchPosts(): Promise<PostItem[]> {
  const data = await fetchJson<any[]>('/api/publicaciones');
  const posts = data && data.length > 0 ? data.map(normalizePost) : INITIAL_POSTS;
  const interactions = await fetchUserContentInteractions('POST', posts.map(post => post.id));
  const commentCounts = hasSupabaseConfig()
    ? await Promise.all(posts.map(post => fetchPostCommentCount(post.id)))
    : [];
  return posts.map((post, index) => {
    const state = interactions[post.id];
    return {
      ...post,
      ...(state && {
        isLiked: state.liked,
        isSaved: state.saved,
        likes: post.likes + (state.liked ? 1 : 0),
      }),
      ...(commentCounts.length > 0 && { comments: commentCounts[index] }),
    };
  });
}

export async function fetchAdminPosts(): Promise<PostItem[]> {
  const data = await apiRequest<any[]>('/api/publicaciones');
  return data.map(normalizePost);
}

export function deleteAdminPost(id: string): Promise<void> {
  return apiRequest<void>(`/api/publicaciones/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchCoaches(): Promise<Coach[]> {
  const data = await fetchJson<any[]>('/api/entrenadores');
  if (!data || data.length === 0) return COACHES;
  return data.map(normalizeCoach);
}

export async function fetchCommunities(): Promise<CommunityGroup[]> {
  const data = await fetchJson<any[]>('/api/comunidades');
  const communities = data
    ? data.map(normalizeCommunity)
    : [...MY_COMMUNITIES, ...SUGGESTED_COMMUNITIES];
  const interactions = await fetchUserContentInteractions('COMMUNITY', communities.map(community => community.id));
  return communities.map(community => {
    const state = interactions[community.id];
    return state ? { ...community, isMember: state.joined } : community;
  });
}

export async function fetchAdminCommunities(): Promise<AdminCommunity[]> {
  const data = await apiRequest<any[]>('/api/comunidades');
  return data.map(normalizeAdminCommunity);
}

export async function createAdminCommunity(community: Omit<AdminCommunity, 'id' | 'membersCount' | 'isMember' | 'hasUnread'>): Promise<AdminCommunity> {
  const created = await apiRequest<any>('/api/comunidades/admin', {
    method: 'POST',
    body: JSON.stringify(community),
  });
  return normalizeAdminCommunity(created);
}

export async function updateAdminCommunity(
  id: string,
  community: Omit<AdminCommunity, 'id' | 'membersCount' | 'isMember' | 'hasUnread'>,
): Promise<AdminCommunity> {
  const updated = await apiRequest<any>(`/api/comunidades/admin/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(community),
  });
  return normalizeAdminCommunity(updated);
}

export function deleteAdminCommunity(id: string): Promise<void> {
  return apiRequest<void>(`/api/comunidades/admin/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchGoals(): Promise<UserGoal[]> {
  const data = await fetchJson<any[]>('/api/objetivos');
  if (!data || data.length === 0) return USER_GOALS;
  return data.map(normalizeGoal);
}

export const API_URL = API_BASE_URL;

export async function fetchProtectedFile(endpoint: string): Promise<Response> {
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw new Error(`No se pudo recuperar la sesión: ${error.message}`);
  if (!data.session) throw new Error('Inicia sesión para ver este archivo.');
  return fetch(`${API_BASE_URL}${endpoint}`, {
    credentials: 'omit',
    headers: { Authorization: `Bearer ${data.session.access_token}` },
  });
}

export function fetchCourseCatalog(): Promise<Course[]> {
  return apiRequest<Course[]>('/api/courses');
}

export function fetchCoursesForCoach(coachId: string): Promise<Course[]> {
  return apiRequest<Course[]>(`/api/coaches/${encodeURIComponent(coachId)}/courses`);
}

export async function fetchCurrentUser(): Promise<AccountUser | null> {
  if (!hasSupabaseConfig()) return null;
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw new Error(`No se pudo recuperar la sesión: ${error.message}`);
  if (!data.session) return null;

  const response = await authenticatedFetch('/api/auth/profile');
  if (response.status === 204) return null;
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.detail ?? payload?.message ?? `No se pudo comprobar la sesión (${response.status})`);
  }
  return response.json() as Promise<AccountUser>;
}

export function createAccountProfile(name: string): Promise<AccountUser> {
  return apiRequest<AccountUser>('/api/auth/profile', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export function logout(): Promise<void> {
  return getSupabaseClient().auth.signOut().then(({ error }) => {
    if (error) throw new Error(`No se pudo cerrar sesión: ${error.message}`);
  });
}

export function fetchMyCourses(): Promise<Course[]> {
  return apiRequest<Course[]>('/api/courses/mine');
}

export function startCourseCheckout(courseId: string): Promise<{ enrollmentId: string; checkoutUrl: string }> {
  return apiRequest(`/api/courses/${encodeURIComponent(courseId)}/checkout`, { method: 'POST' });
}

export function verifyPaymentReturn(paymentId: string): Promise<{ status: string }> {
  return apiRequest(`/api/payments/return?paymentId=${encodeURIComponent(paymentId)}`, { method: 'POST' });
}

export function fetchCoachEnrollments(): Promise<Course[]> {
  return apiRequest<Course[]>('/api/coach/enrollments');
}

export async function fetchMyCoachApplication(): Promise<CoachApplication | null> {
  const response = await authenticatedFetch('/api/coach-applications/mine');
  if (response.status === 204) return null;
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.detail ?? payload?.message ?? `No se pudo consultar la solicitud (${response.status})`);
  }
  return response.json() as Promise<CoachApplication>;
}

export function submitCoachApplication(
  application: Pick<CoachApplication, 'specialty' | 'experienceYears' | 'disciplines' | 'bio'>,
  evidence: File,
): Promise<CoachApplication> {
  const form = new FormData();
  form.append('application', new Blob([JSON.stringify(application)], { type: 'application/json' }));
  form.append('evidence', evidence);
  return apiRequest<CoachApplication>('/api/coach-applications', {
    method: 'POST',
    body: form,
  });
}

export function fetchAdminCoachApplications(): Promise<CoachApplication[]> {
  return apiRequest<CoachApplication[]>('/api/coach-applications/admin/pending');
}

export async function fetchAdminCoachEvidence(id: string): Promise<Blob> {
  const response = await authenticatedFetch(
    `/api/coach-applications/admin/${encodeURIComponent(id)}/evidence`,
  );
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.detail ?? payload?.message ?? `No se pudo cargar el documento (${response.status})`);
  }
  return response.blob();
}

export function approveCoachApplication(id: string): Promise<CoachApplication> {
  return apiRequest<CoachApplication>(
    `/api/coach-applications/admin/${encodeURIComponent(id)}/approve`,
    { method: 'POST' },
  );
}

export function rejectCoachApplication(id: string, reason: string): Promise<CoachApplication> {
  return apiRequest<CoachApplication>(
    `/api/coach-applications/admin/${encodeURIComponent(id)}/reject`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  );
}

export function updateCourseProgress(enrollmentId: string, progressPercent: number): Promise<Course> {
  return apiRequest(
    `/api/coach/enrollments/${encodeURIComponent(enrollmentId)}/progress?progressPercent=${progressPercent}`,
    { method: 'PATCH' },
  );
}

export function fetchCourseMessages(enrollmentId: string): Promise<CourseMessage[]> {
  return apiRequest<CourseMessage[]>(`/api/enrollments/${encodeURIComponent(enrollmentId)}/messages`);
}

export function sendCourseMessage(enrollmentId: string, text: string, file?: File): Promise<CourseMessage> {
  const form = new FormData();
  if (text.trim()) form.set('text', text.trim());
  if (file) form.set('file', file);
  return apiRequest<CourseMessage>(
    `/api/enrollments/${encodeURIComponent(enrollmentId)}/messages`,
    { method: 'POST', body: form },
  );
}
