import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MoreHorizontal,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Trash2,
  Flag,
  ShieldBan,
  Send,
  CornerDownRight,
  Film,
} from 'lucide-react';
import type { VybeComment, VybePost, VybeUser } from '../types';
import { formatCompactCount, formatRelativeTime } from '../utils/vybeLogic';
import { Avatar } from './Avatar';

interface PostCardProps {
  post: VybePost;
  author: VybeUser;
  comments: VybeComment[];
  usersById: Record<string, VybeUser>;
  currentUserId: string | null;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onShare: (postId: string) => void;
  onAddComment: (postId: string, text: string, parentId?: string) => Promise<void>;
  onDeletePost: (postId: string) => void;
  onOpenProfile: (uid: string) => void;
  onBlockUser: (uid: string) => void;
  onOpenReport: (targetType: 'post' | 'user', targetId: string, label: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  author,
  comments,
  usersById,
  currentUserId,
  onToggleLike,
  onToggleBookmark,
  onShare,
  onAddComment,
  onDeletePost,
  onOpenProfile,
  onBlockUser,
  onOpenReport,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState<VybeComment | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  // Reel / video controls state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [reelProgress, setReelProgress] = useState(0);

  const isVideoFile =
    post.mediaType === 'video' ||
    (post.mediaType === 'reel' && /\.(mp4|webm)(\?.*)?$/i.test(post.mediaUrl));

  useEffect(() => {
    if (post.mediaType !== 'reel' || isVideoFile || !isPlaying) return;
    const id = setInterval(() => {
      setReelProgress((p) => (p >= 100 ? 0 : p + 2));
    }, 120);
    return () => clearInterval(id);
  }, [post.mediaType, isVideoFile, isPlaying]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    setIsPlaying((p) => !p);
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
    }
    setIsMuted((m) => !m);
  };

  const postComments = comments.filter((c) => c.postId === post.id);
  const topComments = postComments.filter((c) => !c.parentId);
  const repliesByParent = new Map<string, VybeComment[]>();
  for (const c of postComments) {
    if (c.parentId) {
      const list = repliesByParent.get(c.parentId) ?? [];
      list.push(c);
      repliesByParent.set(c.parentId, list);
    }
  }

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    setSubmittingComment(true);
    try {
      await onAddComment(post.id, trimmed, replyingTo?.id || '');
      setCommentText('');
      setReplyingTo(null);
      setCommentsOpen(true);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleShareClick = () => {
    onShare(post.id);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${window.location.origin}/?post=${post.id}`).catch(() => {});
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 1800);
  };

  return (
    <article className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 overflow-hidden transition-colors">
      {/* Author Header */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-3">
        <button
          type="button"
          onClick={() => onOpenProfile(author.uid)}
          className="flex items-center gap-3 text-left min-w-0 group"
        >
          <Avatar src={author.avatarUrl} name={author.displayName} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold text-[#0A0A0F] dark:text-[#F5F7FF] truncate group-hover:underline">
                {author.displayName}
              </span>
              <span className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] truncate">
                @{author.username}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
              <span>{formatRelativeTime(post.createdAt)}</span>
              {post.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[140px]">{post.location}</span>
                </>
              )}
              {post.topic && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{post.topic}</span>
                </>
              )}
            </div>
          </div>
        </button>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Post options"
            aria-expanded={menuOpen}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 shadow-xl py-1.5 z-20">
              {currentUserId === post.authorId ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeletePost(post.id);
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-rose-500 hover:bg-rose-500/10 flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete post
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenReport('post', post.id, `post by @${author.username}`);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#0A0A0F] dark:text-[#F5F7FF] hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2"
                  >
                    <Flag className="w-3.5 h-3.5 text-[#FF9F1C]" /> Report post
                  </button>
                  {currentUserId && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onBlockUser(author.uid);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-rose-500 hover:bg-rose-500/10 flex items-center gap-2"
                    >
                      <ShieldBan className="w-3.5 h-3.5" /> Block @{author.username}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Caption */}
      {post.caption && (
        <div className="px-4 sm:px-5 pb-3">
          <p className="text-[15px] leading-relaxed text-[#0A0A0F] dark:text-[#F5F7FF] whitespace-pre-wrap">
            {post.caption}
          </p>
        </div>
      )}

      {/* Media Slot */}
      {post.mediaUrl && (
        <div className="relative bg-[#0A0A0F] overflow-hidden max-h-[540px]">
          {isVideoFile ? (
            <div className="relative">
              <video
                ref={videoRef}
                src={post.mediaUrl}
                muted={isMuted}
                loop
                playsInline
                onTimeUpdate={(e) => {
                  const vid = e.currentTarget;
                  if (vid.duration) {
                    setReelProgress((vid.currentTime / vid.duration) * 100);
                  }
                }}
                className="w-full max-h-[520px] object-cover"
              />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause video' : 'Play video'}
                  className="w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <div className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden">
                  <div
                    className="h-full bg-[#00D4FF]"
                    style={{ width: `${reelProgress}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                  className="w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ) : !imgFailed ? (
            <div className="relative">
              <img
                src={post.mediaUrl}
                alt={post.caption || `Post by ${author.displayName}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className={`w-full max-h-[520px] object-cover transition-transform duration-700 ${
                  post.mediaType === 'reel' && isPlaying ? 'scale-105' : 'scale-100'
                }`}
              />
              {post.mediaType === 'reel' && (
                <>
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-xs font-medium text-white">
                    <Film className="w-3.5 h-3.5 text-[#FF4FD8]" />
                    <span>Reel</span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center gap-3 bg-black/55 backdrop-blur-sm rounded-xl px-3 py-2">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? 'Pause reel' : 'Play reel'}
                      className="w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <div className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
                      <div
                        className="h-full vybe-gradient-bg transition-all duration-100"
                        style={{ width: `${reelProgress}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? 'Unmute reel' : 'Mute reel'}
                      className="w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
                    >
                      {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="h-56 bg-gradient-to-br from-[#6C2EFF]/20 via-[#FF4FD8]/15 to-[#00D4FF]/20 flex flex-col items-center justify-center p-6 text-center">
              <p className="text-sm font-medium text-white">Media unavailable</p>
              <p className="text-xs text-white/70 mt-1">{post.topic}</p>
            </div>
          )}
        </div>
      )}

      {/* Action Row */}
      <div className="px-4 sm:px-5 py-3 flex items-center justify-between border-t border-black/6 dark:border-white/6">
        <div className="flex items-center gap-1 sm:gap-3">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            aria-label={post.isLiked ? `Unlike post` : `Like post`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors min-h-[40px] ${
              post.isLiked
                ? 'text-[#FF4FD8] bg-[#FF4FD8]/10'
                : 'text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Heart className={`w-4 h-4 ${post.isLiked ? 'fill-current' : ''}`} />
            <span className="font-mono-num">{formatCompactCount(post.likesCount)}</span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen((v) => !v)}
            aria-label="Toggle comments"
            aria-expanded={commentsOpen}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[40px]"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="font-mono-num">{formatCompactCount(post.commentsCount)}</span>
          </button>

          <button
            type="button"
            onClick={handleShareClick}
            aria-label="Share post"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[40px]"
          >
            <Share2 className="w-4 h-4" />
            <span className="font-mono-num">
              {shareCopied ? 'Copied' : formatCompactCount(post.sharesCount)}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleBookmark(post.id)}
          aria-label={post.isBookmarked ? 'Remove bookmark' : 'Bookmark post'}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
            post.isBookmarked
              ? 'text-[#FF9F1C] bg-[#FF9F1C]/12'
              : 'text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${post.isBookmarked ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Expandable Comments & Replies */}
      {commentsOpen && (
        <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-black/6 dark:border-white/6 space-y-3 bg-[#F5F7FF]/50 dark:bg-[#0A0A0F]/40">
          {topComments.length === 0 ? (
            <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] py-1">
              No comments yet. Start the conversation!
            </p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {topComments.map((comment) => {
                const cAuthor = usersById[comment.authorId];
                const replies = repliesByParent.get(comment.id) ?? [];
                return (
                  <div key={comment.id} className="space-y-2">
                    <div className="flex items-start gap-2.5">
                      <Avatar
                        src={cAuthor?.avatarUrl}
                        name={cAuthor?.displayName || 'Creator'}
                        size="xs"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs">
                          <button
                            type="button"
                            onClick={() => cAuthor && onOpenProfile(cAuthor.uid)}
                            className="font-semibold text-[#0A0A0F] dark:text-[#F5F7FF] hover:underline mr-1.5"
                          >
                            {cAuthor?.username || 'creator'}
                          </button>
                          <span className="text-[#0A0A0F] dark:text-[#F5F7FF]">
                            {comment.text}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-[11px] text-[#5A5F7A] dark:text-[#9CA1BA]">
                          <span>{formatRelativeTime(comment.createdAt)}</span>
                          <button
                            type="button"
                            onClick={() => setReplyingTo(comment)}
                            className="font-medium hover:text-[#6C2EFF] dark:hover:text-[#00D4FF]"
                          >
                            Reply
                          </button>
                        </div>
                      </div>
                    </div>

                    {replies.length > 0 && (
                      <div className="pl-8 space-y-2">
                        {replies.map((reply) => {
                          const rAuthor = usersById[reply.authorId];
                          return (
                            <div key={reply.id} className="flex items-start gap-2">
                              <CornerDownRight className="w-3.5 h-3.5 text-[#5A5F7A] dark:text-[#9CA1BA] mt-1 shrink-0" />
                              <Avatar
                                src={rAuthor?.avatarUrl}
                                name={rAuthor?.displayName || 'Creator'}
                                size="xs"
                              />
                              <div className="min-w-0 text-xs">
                                <button
                                  type="button"
                                  onClick={() => rAuthor && onOpenProfile(rAuthor.uid)}
                                  className="font-semibold text-[#0A0A0F] dark:text-[#F5F7FF] hover:underline mr-1.5"
                                >
                                  {rAuthor?.username || 'creator'}
                                </button>
                                <span className="text-[#0A0A0F] dark:text-[#F5F7FF]">
                                  {reply.text}
                                </span>
                                <span className="ml-2 text-[11px] text-[#5A5F7A] dark:text-[#9CA1BA]">
                                  {formatRelativeTime(reply.createdAt)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={handleCommentSubmit} className="space-y-1.5 pt-1">
            {replyingTo && (
              <div className="flex items-center justify-between text-[11px] text-[#6C2EFF] dark:text-[#00D4FF]">
                <span>
                  Replying to @{usersById[replyingTo.authorId]?.username || 'creator'}
                </span>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="underline"
                >
                  Cancel
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={replyingTo ? 'Write a reply...' : 'Add a comment...'}
                aria-label="Write a comment"
                maxLength={600}
                className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
              />
              <button
                type="submit"
                disabled={submittingComment || !commentText.trim()}
                aria-label="Send comment"
                className="w-10 h-10 rounded-xl vybe-gradient-bg text-white flex items-center justify-center disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
};
