import React, { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AccountUser, PostItem } from '../types';
import { addPostComment, fetchPostCommentCount, fetchPostComments, PostComment } from '../services/social';

interface PostCommentsDialogProps {
  post: PostItem;
  user: AccountUser | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onCommentCountChange: (count: number) => void;
}

export const PostCommentsDialog: React.FC<PostCommentsDialogProps> = ({
  post,
  user,
  onClose,
  onRequireAuth,
  onCommentCountChange,
}) => {
  const [comments, setComments] = useState<PostComment[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchPostComments(post.id), fetchPostCommentCount(post.id)])
      .then(([nextComments, count]) => {
        if (!active) return;
        setComments(nextComments);
        setTotalCount(count);
        onCommentCountChange(count);
      })
      .catch(error => {
        if (active) setErrorMessage(error instanceof Error ? error.message : 'No se pudieron cargar los comentarios.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [post.id, onCommentCountChange]);

  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }

    setSaving(true);
    setErrorMessage('');
    try {
      const comment = await addPostComment(post.id, user.name, draft);
      const nextCount = totalCount + 1;
      setComments(current => [...current, comment]);
      setTotalCount(nextCount);
      onCommentCountChange(nextCount);
      setDraft('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo publicar el comentario.');
    } finally {
      setSaving(false);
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
        aria-labelledby="post-comments-title"
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#e5e5e0] bg-white p-5 shadow-lg sm:rounded-2xl sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="post-comments-title" className="text-lg font-bold text-[#171717]">Comentarios</h2>
            <p className="mt-0.5 text-xs text-[#6f6f6a]">{post.author} · {totalCount}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar comentarios"
            className="rounded-full bg-[#ecece8] p-2 text-[#6f6f6a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 max-h-[45dvh] space-y-3 overflow-y-auto">
          {loading && <p className="py-6 text-center text-sm text-[#6f6f6a]">Cargando comentarios…</p>}
          {!loading && !errorMessage && comments.length === 0 && (
            <p className="py-6 text-center text-sm text-[#6f6f6a]">Todavía no hay comentarios. Inicia la conversación.</p>
          )}
          {comments.map(comment => (
            <article key={comment.id} className="rounded-sm border border-[#e5e5e0] bg-[#f8f8f5] p-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xs font-bold text-[#171717]">{comment.authorName}</h3>
                <time className="text-[10px] text-[#6f6f6a]" dateTime={comment.createdAt}>
                  {new Date(comment.createdAt).toLocaleString()}
                </time>
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#3f3f3b]">{comment.body}</p>
            </article>
          ))}
        </div>

        {errorMessage && (
          <p role="alert" className="mb-3 rounded-sm bg-red-50 px-3 py-2 text-xs text-red-700">{errorMessage}</p>
        )}

        <form onSubmit={submitComment} className="space-y-2 border-t border-[#e5e5e0] pt-4">
          <label htmlFor="post-comment-draft" className="sr-only">Escribe un comentario</label>
          <textarea
            id="post-comment-draft"
            value={draft}
            onChange={event => setDraft(event.target.value)}
            maxLength={2000}
            rows={3}
            placeholder={user ? 'Escribe un comentario…' : 'Inicia sesión para comentar'}
            className="w-full resize-y rounded-sm border border-[#deded8] px-3 py-2 text-sm text-[#171717] outline-none focus:border-[#0157a2] focus:ring-1 focus:ring-[#0157a2]"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] text-[#6f6f6a]">{draft.length}/2000</span>
            <button
              type="submit"
              disabled={saving || loading || (Boolean(user) && !draft.trim())}
              className="rounded-sm bg-[#0157a2] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#034579] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'PUBLICANDO…' : user ? 'PUBLICAR' : 'INICIAR SESIÓN'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
