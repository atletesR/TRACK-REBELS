import React, { useCallback, useState } from 'react';
import { Bookmark, MessageSquare, Share2 } from 'lucide-react';
import { AccountUser, PostItem } from '../types';
import { toggleUserContentInteraction } from '../services/social';
import { MorphLikeIcon } from './MorphLikeIcon';
import { PostCommentsDialog } from './PostCommentsDialog';

interface SocialPostCardProps {
  post: PostItem;
  user: AccountUser | null;
  onRequireAuth: () => void;
  onPostChange: (postId: string, changes: Partial<PostItem>) => void;
  onToast: (message: string) => void;
}

export const SocialPostCard: React.FC<SocialPostCardProps> = ({
  post,
  user,
  onRequireAuth,
  onPostChange,
  onToast,
}) => {
  const [showComments, setShowComments] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [pendingAction, setPendingAction] = useState<'LIKE' | 'SAVE' | null>(null);
  const handleCommentCountChange = useCallback(
    (count: number) => onPostChange(post.id, { comments: count }),
    [onPostChange, post.id],
  );

  const toggleAction = async (action: 'LIKE' | 'SAVE') => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (pendingAction) return;

    setPendingAction(action);
    try {
      const active = await toggleUserContentInteraction('POST', post.id, action);
      if (action === 'LIKE') {
        onPostChange(post.id, {
          isLiked: active,
          likes: Math.max(0, post.likes + (active ? 1 : -1)),
        });
      } else {
        onPostChange(post.id, { isSaved: active });
        onToast(active ? 'Publicación guardada.' : 'Publicación quitada de guardados.');
      }
      setShowOptions(false);
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'No se pudo guardar la acción.');
    } finally {
      setPendingAction(null);
    }
  };

  const sharePost = async () => {
    const url = new URL(window.location.href);
    url.hash = `post-${encodeURIComponent(post.id)}`;

    try {
      if (navigator.share) {
        await navigator.share({ title: post.community, text: post.content, url: url.toString() });
        onToast('Publicación compartida.');
      } else {
        await navigator.clipboard.writeText(url.toString());
        onToast('Enlace copiado al portapapeles.');
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      onToast('No se pudo compartir la publicación desde este navegador.');
    }
  };

  return (
    <>
      <article id={`post-${post.id}`} className="relative rounded-2xl border border-[#e5e5e0] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <img src={post.avatar} alt="" className="h-11 w-11 rounded-full border border-[#deded8] object-cover" />
            <div className="min-w-0">
              <h4 className="truncate text-[14px] font-bold text-[#171717]">{post.author}</h4>
              <p className="truncate text-[11px] text-[#6f6f6a]">{post.community} · {post.timeAgo}</p>
            </div>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowOptions(open => !open)}
              aria-label="Opciones de publicación"
              aria-expanded={showOptions}
              aria-haspopup="menu"
              className="flex h-10 w-10 items-center justify-center rounded-full text-xl leading-none text-[#6f6f6a] hover:bg-[#f5f5f1] hover:text-[#0157a2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
            >
              ···
            </button>
            {showOptions && (
              <div role="menu" className="absolute right-0 top-full z-10 mt-1 min-w-48 rounded-xl border border-[#e5e5e0] bg-white p-1 shadow-lg">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void toggleAction('SAVE')}
                  disabled={pendingAction !== null}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-[#171717] hover:bg-[#f5f5f1] disabled:opacity-50"
                >
                  <Bookmark className="h-4 w-4 text-[#0157a2]" />
                  {post.isSaved ? 'Quitar de guardados' : 'Guardar publicación'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setShowOptions(false); void sharePost(); }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-[#171717] hover:bg-[#f5f5f1]"
                >
                  <Share2 className="h-4 w-4 text-[#0157a2]" />
                  Compartir enlace
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="mb-3 whitespace-pre-wrap text-[13px] leading-relaxed text-[#171717]">{post.content}</p>

        {post.image && (
          <div className="mb-3 overflow-hidden rounded-xl border border-[#ecece8]">
            <img src={post.image} alt="" className="h-56 w-full object-cover" loading="lazy" />
          </div>
        )}

        <div className="flex items-center gap-6 pt-1 text-xs font-semibold text-[#6f6f6a]">
          <button
            type="button"
            onClick={() => void toggleAction('LIKE')}
            disabled={pendingAction !== null}
            aria-label={post.isLiked ? 'Quitar me gusta' : 'Me gusta'}
            aria-pressed={Boolean(post.isLiked)}
            className={`flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors disabled:cursor-wait ${
              post.isLiked ? 'font-bold text-[#0157a2]' : 'hover:text-[#0157a2]'
            }`}
          >
            <MorphLikeIcon liked={Boolean(post.isLiked)} className="h-4 w-4" />
            <span>{post.likes}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowComments(true)}
            className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors hover:bg-[#f5f5f1] hover:text-[#0157a2]"
          >
            <MessageSquare className="h-4 w-4" />
            <span>{post.comments}</span>
          </button>
          <button
            type="button"
            onClick={() => void sharePost()}
            aria-label="Compartir publicación"
            className="ml-auto flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-full transition-colors hover:bg-[#f5f5f1] hover:text-[#0157a2]"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </article>

      {showComments && (
        <PostCommentsDialog
          post={post}
          user={user}
          onClose={() => setShowComments(false)}
          onRequireAuth={onRequireAuth}
          onCommentCountChange={handleCommentCountChange}
        />
      )}
    </>
  );
};
