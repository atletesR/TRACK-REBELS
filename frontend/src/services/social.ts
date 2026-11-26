import { getSupabaseClient, hasSupabaseConfig } from './supabase';

export type SocialContentType = 'POST' | 'EVENT' | 'CHALLENGE' | 'COMMUNITY';
export type SocialAction = 'LIKE' | 'SAVE' | 'JOIN' | 'ACCEPT';

export interface UserContentInteractions {
  liked: boolean;
  saved: boolean;
  joined: boolean;
  accepted: boolean;
}

export interface PostComment {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

function emptyInteractions(): UserContentInteractions {
  return { liked: false, saved: false, joined: false, accepted: false };
}

export async function fetchUserContentInteractions(
  contentType: SocialContentType,
  contentIds: string[],
): Promise<Record<string, UserContentInteractions>> {
  if (!hasSupabaseConfig() || contentIds.length === 0) return {};

  const client = getSupabaseClient();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw new Error(`No se pudo recuperar la sesión: ${sessionError.message}`);
  if (!sessionData.session) return {};

  const { data, error } = await client
    .from('content_interactions')
    .select('content_id, action')
    .eq('content_type', contentType)
    .in('content_id', contentIds);
  if (error) throw new Error(`No se pudieron cargar las interacciones: ${error.message}`);

  const interactions = Object.fromEntries(
    contentIds.map(id => [id, emptyInteractions()]),
  ) as Record<string, UserContentInteractions>;

  for (const row of data ?? []) {
    const state = interactions[row.content_id];
    if (!state) continue;
    if (row.action === 'LIKE') state.liked = true;
    if (row.action === 'SAVE') state.saved = true;
    if (row.action === 'JOIN') state.joined = true;
    if (row.action === 'ACCEPT') state.accepted = true;
  }

  return interactions;
}

export async function toggleUserContentInteraction(
  contentType: SocialContentType,
  contentId: string,
  action: SocialAction,
): Promise<boolean> {
  if (!hasSupabaseConfig()) {
    throw new Error('Configura Supabase para guardar esta acción.');
  }

  const client = getSupabaseClient();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw new Error(`No se pudo recuperar la sesión: ${sessionError.message}`);
  if (!sessionData.session) throw new Error('Inicia sesión para guardar esta acción.');

  const { data: existing, error: lookupError } = await client
    .from('content_interactions')
    .select('id')
    .eq('content_type', contentType)
    .eq('content_id', contentId)
    .eq('action', action)
    .maybeSingle();
  if (lookupError) throw new Error(`No se pudo consultar la acción: ${lookupError.message}`);

  if (existing) {
    const { data: deleted, error: deleteError } = await client
      .from('content_interactions')
      .delete()
      .eq('id', existing.id)
      .select('id');
    if (deleteError) throw new Error(`No se pudo quitar la acción: ${deleteError.message}`);
    if (!deleted?.length) throw new Error('No se pudo confirmar la eliminación de la acción.');
    return false;
  }

  const { error: insertError } = await client
    .from('content_interactions')
    .insert({ content_type: contentType, content_id: contentId, action });
  if (insertError) throw new Error(`No se pudo guardar la acción: ${insertError.message}`);
  return true;
}

export async function fetchPostComments(postId: string): Promise<PostComment[]> {
  if (!hasSupabaseConfig()) throw new Error('Configura Supabase para cargar comentarios.');

  const { data, error } = await getSupabaseClient()
    .from('post_comments')
    .select('id, author_name, body, created_at')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
    .limit(100);
  if (error) throw new Error(`No se pudieron cargar los comentarios: ${error.message}`);

  return (data ?? []).map(comment => ({
    id: comment.id,
    authorName: comment.author_name,
    body: comment.body,
    createdAt: comment.created_at,
  }));
}

export async function fetchPostCommentCount(postId: string): Promise<number> {
  if (!hasSupabaseConfig()) throw new Error('Configura Supabase para consultar los comentarios.');

  const { count, error } = await getSupabaseClient()
    .from('post_comments')
    .select('id', { count: 'exact', head: true })
    .eq('post_id', postId);
  if (error) throw new Error(`No se pudo consultar el total de comentarios: ${error.message}`);
  return count ?? 0;
}

export async function addPostComment(
  postId: string,
  authorName: string,
  body: string,
): Promise<PostComment> {
  const normalizedBody = body.trim();
  const normalizedAuthor = authorName.trim();
  if (!normalizedBody || normalizedBody.length > 2000) {
    throw new Error('El comentario debe tener entre 1 y 2000 caracteres.');
  }
  if (!normalizedAuthor || normalizedAuthor.length > 80) {
    throw new Error('No se pudo identificar el nombre del autor.');
  }
  if (!hasSupabaseConfig()) throw new Error('Configura Supabase para publicar comentarios.');

  const client = getSupabaseClient();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw new Error(`No se pudo recuperar la sesión: ${sessionError.message}`);
  if (!sessionData.session) throw new Error('Inicia sesión para publicar un comentario.');

  const { data, error } = await client
    .from('post_comments')
    .insert({ post_id: postId, author_name: normalizedAuthor, body: normalizedBody })
    .select('id, author_name, body, created_at')
    .single();
  if (error) throw new Error(`No se pudo publicar el comentario: ${error.message}`);

  return {
    id: data.id,
    authorName: data.author_name,
    body: data.body,
    createdAt: data.created_at,
  };
}
