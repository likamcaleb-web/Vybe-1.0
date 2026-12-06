import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Sparkles,
  Image as ImageIcon,
  Film,
  UserPlus,
  UserCheck,
  TrendingUp,
} from 'lucide-react';
import { auth, testFirestoreConnection } from './firebase';
import {
  addPostComment,
  createPost,
  createStory,
  deletePost,
  deleteStory,
  fetchBootstrap,
  logoutLocalAccount,
  markAllNotificationsRead,
  markNotificationRead,
  sharePost,
  startOrOpenConversation,
  toggleBlockUser,
  toggleBookmarkPost,
  toggleFollowUser,
  toggleLikePost,
  updateMyProfile,
  type BootstrapPayload,
} from './services/vybeApi';
import {
  createFirestorePost,
  fetchPublicFirestorePosts,
  syncFirebaseUserProfile,
  toggleFirestoreLike,
  addFirestoreComment,
} from './services/firestoreService';
import type {
  FeedTab,
  MediaType,
  NavSection,
  VisibilityType,
  VybeNotification,
  VybePost,
  VybeUser,
} from './types';
import {
  buildFeedPosts,
  formatCompactCount,
  groupActiveStoriesByAuthor,
} from './utils/vybeLogic';
import { NavigationShell } from './components/NavigationShell';
import { StoriesBar } from './components/StoriesBar';
import { StoryViewerModal } from './components/StoryViewerModal';
import { PostCard } from './components/PostCard';
import { CreateModal } from './components/CreateModal';
import { ProfileView } from './components/ProfileView';
import { ExploreView } from './components/ExploreView';
import { MessagesView } from './components/MessagesView';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';
import { AuthModal } from './components/AuthModal';
import { ReportModal } from './components/ReportModal';
import { Avatar } from './components/Avatar';

export default function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<VybeUser | null>(null);
  const [cloudPosts, setCloudPosts] = useState<VybePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');
  const [toast, setToast] = useState('');

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [feedTab, setFeedTab] = useState<FeedTab>('for-you');
  const [viewedProfileUid, setViewedProfileUid] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [liveMessageTick, setLiveMessageTick] = useState(0);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = window.localStorage.getItem('vybe_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  // Modals
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    mode: 'login' | 'register';
  }>({ open: false, mode: 'login' });
  const [createModal, setCreateModal] = useState<{
    open: boolean;
    mode: 'post' | 'reel' | 'story';
  }>({ open: false, mode: 'post' });
  const [storyViewerIndex, setStoryViewerIndex] = useState<number | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    targetType: 'post' | 'user' | 'comment';
    targetId: string;
    label: string;
  } | null>(null);

  // Quick inline post input
  const [quickText, setQuickText] = useState('');
  const [postingQuick, setPostingQuick] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  // Sync theme to <html class="dark">
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('vybe_theme', theme);
  }, [theme]);

  const loadAppData = useCallback(async () => {
    try {
      const payload = await fetchBootstrap();
      setData(payload);
      setErrorBanner('');
      if (payload.currentUser?.themePreference) {
        setTheme(payload.currentUser.themePreference);
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to connect to VYBE server.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection().catch(() => {});
    loadAppData();
  }, [loadAppData]);

  // Listen to Firebase Auth state for Google Sign-In Cloud Sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setFirebaseUser(null);
        return;
      }
      try {
        const synced = await syncFirebaseUserProfile(fbUser);
        setFirebaseUser(synced);
        const publicCloud = await fetchPublicFirestorePosts().catch(() => []);
        setCloudPosts(publicCloud);
      } catch (err) {
        console.error('Firebase sync note:', err);
      }
    });
    return unsub;
  }, []);

  // Subscribe to SSE live events when signed into Express session
  useEffect(() => {
    if (!data?.currentUser) return;
    const evtSource = new EventSource('/api/events', { withCredentials: true });
    evtSource.addEventListener('message', () => {
      setLiveMessageTick((t) => t + 1);
      loadAppData();
    });
    evtSource.addEventListener('notification', () => {
      loadAppData();
    });
    return () => {
      evtSource.close();
    };
  }, [data?.currentUser?.uid, loadAppData]);

  const currentUser = data?.currentUser ?? firebaseUser ?? null;

  const usersById = useMemo(() => {
    const map: Record<string, VybeUser> = {};
    for (const u of data?.users ?? []) {
      map[u.uid] = u;
    }
    if (firebaseUser) {
      map[firebaseUser.uid] = firebaseUser;
    }
    return map;
  }, [data?.users, firebaseUser]);

  const mergedUsers = useMemo(() => Object.values(usersById), [usersById]);

  const mergedPosts = useMemo(() => {
    const localPosts = data?.posts ?? [];
    const seen = new Set(localPosts.map((p) => p.id));
    const combined = [...localPosts];
    for (const cp of cloudPosts) {
      if (!seen.has(cp.id)) combined.push(cp);
    }
    return combined;
  }, [data?.posts, cloudPosts]);

  const feedPosts = useMemo(
    () =>
      buildFeedPosts(
        mergedPosts,
        currentUser?.uid ?? null,
        data?.followingIds ?? [],
        feedTab
      ),
    [mergedPosts, currentUser?.uid, data?.followingIds, feedTab]
  );

  const storyGroups = useMemo(
    () =>
      groupActiveStoriesByAuthor(
        data?.stories ?? [],
        usersById,
        data?.blockedIds ?? [],
        currentUser?.uid ?? null
      ),
    [data?.stories, usersById, data?.blockedIds, currentUser?.uid]
  );

  const unreadMessagesCount = useMemo(
    () =>
      (data?.conversations ?? []).reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [data?.conversations]
  );

  const unreadNotificationsCount = useMemo(
    () => (data?.notifications ?? []).filter((n) => !n.isRead).length,
    [data?.notifications]
  );

  const handleToggleTheme = async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (data?.currentUser) {
      try {
        await updateMyProfile({ themePreference: next });
      } catch {
        // non-blocking
      }
    }
  };

  const requireSignedIn = (action?: () => void) => {
    if (!currentUser) {
      setAuthModal({ open: true, mode: 'login' });
      return false;
    }
    if (action) action();
    return true;
  };

  const handleNavigate = (section: NavSection) => {
    if (section === 'profile') {
      setViewedProfileUid(currentUser?.uid ?? null);
    }
    setActiveSection(section);
  };

  const handleOpenProfile = (uid: string) => {
    setViewedProfileUid(uid);
    setActiveSection('profile');
  };

  const handleToggleLike = async (postId: string) => {
    if (!requireSignedIn()) return;
    if (currentUser?.authProvider === 'firebase') {
      const target = mergedPosts.find((p) => p.id === postId);
      if (target) {
        const nextLiked = await toggleFirestoreLike(
          postId,
          currentUser.uid,
          Boolean(target.isLiked)
        );
        setCloudPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  isLiked: nextLiked,
                  likesCount: Math.max(0, p.likesCount + (nextLiked ? 1 : -1)),
                }
              : p
          )
        );
      }
      return;
    }
    const res = await toggleLikePost(postId);
    setData((prev) =>
      prev
        ? {
            ...prev,
            posts: prev.posts.map((p) =>
              p.id === postId
                ? { ...p, isLiked: res.isLiked, likesCount: res.likesCount }
                : p
            ),
          }
        : prev
    );
  };

  const handleToggleBookmark = async (postId: string) => {
    if (!requireSignedIn()) return;
    const res = await toggleBookmarkPost(postId);
    setData((prev) => {
      if (!prev) return prev;
      const nextBookmarks = res.isBookmarked
        ? [postId, ...prev.bookmarkedPostIds.filter((id) => id !== postId)]
        : prev.bookmarkedPostIds.filter((id) => id !== postId);
      return {
        ...prev,
        bookmarkedPostIds: nextBookmarks,
        posts: prev.posts.map((p) =>
          p.id === postId ? { ...p, isBookmarked: res.isBookmarked } : p
        ),
      };
    });
    showToast(res.isBookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.');
  };

  const handleShare = async (postId: string) => {
    try {
      const res = await sharePost(postId);
      setData((prev) =>
        prev
          ? {
              ...prev,
              posts: prev.posts.map((p) =>
                p.id === postId ? { ...p, sharesCount: res.sharesCount } : p
              ),
            }
          : prev
      );
      showToast('Post link copied to clipboard.');
    } catch {
      showToast('Post link copied.');
    }
  };

  const handleAddComment = async (postId: string, text: string, parentId = '') => {
    if (!requireSignedIn()) return;
    if (currentUser?.authProvider === 'firebase') {
      const comment = await addFirestoreComment(postId, currentUser.uid, text, parentId);
      setData((prev) =>
        prev ? { ...prev, comments: [...prev.comments, comment] } : prev
      );
      return;
    }
    const res = await addPostComment(postId, text, parentId);
    setData((prev) =>
      prev
        ? {
            ...prev,
            comments: [...prev.comments, res.comment],
            posts: prev.posts.map((p) =>
              p.id === postId ? { ...p, commentsCount: res.commentsCount } : p
            ),
          }
        : prev
    );
  };

  const handleDeletePost = async (postId: string) => {
    await deletePost(postId);
    await loadAppData();
    showToast('Post deleted.');
  };

  const handleCreatePost = async (payload: {
    caption: string;
    mediaUrl: string;
    mediaType: MediaType;
    topic: string;
    location: string;
    visibility: VisibilityType;
  }) => {
    if (currentUser?.authProvider === 'firebase') {
      const post = await createFirestorePost(currentUser.uid, payload);
      setCloudPosts((prev) => [post, ...prev]);
      showToast('Vibe published to Cloud Firestore.');
      return;
    }
    await createPost(payload);
    await loadAppData();
    showToast('Vibe published.');
  };

  const handleQuickPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireSignedIn()) return;
    const trimmed = quickText.trim();
    if (!trimmed) return;
    setPostingQuick(true);
    try {
      await handleCreatePost({
        caption: trimmed,
        mediaUrl: '',
        mediaType: 'text',
        topic: 'General',
        location: currentUser?.location || '',
        visibility: 'public',
      });
      setQuickText('');
    } finally {
      setPostingQuick(false);
    }
  };

  const handleCreateStory = async (payload: {
    mediaUrl: string;
    mediaType: 'image' | 'video';
    caption: string;
  }) => {
    await createStory(payload);
    await loadAppData();
    showToast('Story shared for 24 hours.');
  };

  const handleDeleteStory = async (storyId: string) => {
    await deleteStory(storyId);
    await loadAppData();
    showToast('Story deleted.');
  };

  const handleToggleFollow = async (targetUid: string) => {
    if (!requireSignedIn()) return;
    const res = await toggleFollowUser(targetUid);
    await loadAppData();
    showToast(
      res.status === 'pending'
        ? 'Follow request sent.'
        : res.following
        ? 'Following creator.'
        : 'Unfollowed creator.'
    );
  };

  const handleStartMessage = async (recipientUid: string) => {
    if (!requireSignedIn()) return;
    try {
      const { conversation } = await startOrOpenConversation(recipientUid);
      await loadAppData();
      setActiveConversationId(conversation.id);
      setActiveSection('messages');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start conversation.');
    }
  };

  const handleBlockUser = async (targetUid: string) => {
    if (!requireSignedIn()) return;
    const res = await toggleBlockUser(targetUid);
    await loadAppData();
    if (res.blocked && viewedProfileUid === targetUid) {
      setActiveSection('home');
      setViewedProfileUid(null);
    }
    showToast(res.blocked ? 'User blocked.' : 'User unblocked.');
  };

  const handleNotificationClick = async (notif: VybeNotification) => {
    if (!notif.isRead) {
      await markNotificationRead(notif.id).catch(() => {});
      setData((prev) =>
        prev
          ? {
              ...prev,
              notifications: prev.notifications.map((n) =>
                n.id === notif.id ? { ...n, isRead: true } : n
              ),
            }
          : prev
      );
    }
    if (notif.type === 'message' && notif.conversationId) {
      setActiveConversationId(notif.conversationId);
      setActiveSection('messages');
    } else if (notif.type === 'follow') {
      handleOpenProfile(notif.actorId);
    } else {
      setActiveSection('home');
    }
  };

  const handleLogout = async () => {
    await logoutLocalAccount().catch(() => {});
    if (auth.currentUser) {
      await signOut(auth).catch(() => {});
    }
    setFirebaseUser(null);
    await loadAppData();
    setActiveSection('home');
    showToast('Signed out.');
  };

  const renderPostCard = (post: VybePost) => {
    const author = usersById[post.authorId];
    if (!author) return null;
    return (
      <PostCard
        key={post.id}
        post={post}
        author={author}
        comments={data?.comments ?? []}
        usersById={usersById}
        currentUserId={currentUser?.uid ?? null}
        onToggleLike={handleToggleLike}
        onToggleBookmark={handleToggleBookmark}
        onShare={handleShare}
        onAddComment={handleAddComment}
        onDeletePost={handleDeletePost}
        onOpenProfile={handleOpenProfile}
        onBlockUser={handleBlockUser}
        onOpenReport={(targetType, targetId, label) =>
          requireSignedIn(() =>
            setReportTarget({ targetType, targetId, label })
          )
        }
      />
    );
  };

  const activeProfileUser =
    viewedProfileUid && usersById[viewedProfileUid]
      ? usersById[viewedProfileUid]
      : currentUser;

  const suggestedCreators = useMemo(
    () =>
      mergedUsers
        .filter((u) => u.uid !== currentUser?.uid)
        .slice(0, 4),
    [mergedUsers, currentUser?.uid]
  );

  return (
    <NavigationShell
      activeSection={activeSection}
      onNavigate={handleNavigate}
      currentUser={currentUser}
      unreadMessagesCount={unreadMessagesCount}
      unreadNotificationsCount={unreadNotificationsCount}
      theme={theme}
      onToggleTheme={handleToggleTheme}
      onOpenAuth={(mode = 'login') => setAuthModal({ open: true, mode })}
      onOpenCreate={() =>
        requireSignedIn(() => setCreateModal({ open: true, mode: 'post' }))
      }
    >
      {errorBanner && (
        <div
          role="alert"
          className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500 flex items-center justify-between gap-4"
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={loadAppData}
            className="text-xs font-semibold underline shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-5 animate-pulse">
          <div className="h-24 rounded-2xl bg-white dark:bg-[#14141D]" />
          <div className="h-80 rounded-2xl bg-white dark:bg-[#14141D]" />
          <div className="h-80 rounded-2xl bg-white dark:bg-[#14141D]" />
        </div>
      ) : (
        <>
          {activeSection === 'home' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
              <div className="xl:col-span-8 space-y-5">
                {/* Guest Hero Banner inspired by VYBE brand sheet */}
                {!currentUser && (
                  <section className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#12121B] min-h-[196px] flex items-end">
                    <div
                      className="absolute inset-0 opacity-90"
                      style={{
                        background:
                          'radial-gradient(circle at 12% 20%, rgba(0, 212, 255, 0.28), transparent 45%), radial-gradient(circle at 82% 25%, rgba(255, 79, 216, 0.28), transparent 48%), radial-gradient(circle at 52% 95%, rgba(108, 46, 255, 0.36), transparent 55%)',
                      }}
                    />
                    <div className="relative z-10 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4 w-full">
                      <div>
                        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white leading-tight [text-wrap:balance]">
                          Find Your <span className="text-[#00D4FF]">Vibe.</span>
                        </h1>
                        <p className="mt-1.5 text-sm text-white/85 max-w-md">
                          Discover, create, share, and connect with bold creators worldwide.
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setAuthModal({ open: true, mode: 'register' })
                          }
                          className="px-5 py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold hover:opacity-95 min-h-[44px]"
                        >
                          Get Started
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAuthModal({ open: true, mode: 'login' })
                          }
                          className="px-4 py-2.5 rounded-xl bg-white/12 border border-white/15 text-white text-sm font-medium hover:bg-white/20 min-h-[44px]"
                        >
                          Sign In
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {/* Stories Strip */}
                <StoriesBar
                  storyGroups={storyGroups}
                  currentUser={currentUser}
                  onOpenStoryGroup={(idx) => setStoryViewerIndex(idx)}
                  onCreateStory={() =>
                    requireSignedIn(() =>
                      setCreateModal({ open: true, mode: 'story' })
                    )
                  }
                />

                {/* Inline Quick Post Composer */}
                {currentUser && (
                  <form
                    onSubmit={handleQuickPost}
                    className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-4 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={currentUser.avatarUrl}
                        name={currentUser.displayName}
                        size="sm"
                      />
                      <input
                        type="text"
                        value={quickText}
                        onChange={(e) => setQuickText(e.target.value)}
                        placeholder={`What's your vibe today, ${currentUser.displayName.split(' ')[0]}?`}
                        aria-label="Create a quick text post"
                        maxLength={2000}
                        className="flex-1 px-4 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/8 dark:border-white/8 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
                      />
                      <button
                        type="submit"
                        disabled={postingQuick || !quickText.trim()}
                        className="px-4 py-2.5 rounded-xl vybe-gradient-bg text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap shrink-0 min-h-[40px]"
                      >
                        {postingQuick ? 'Posting...' : 'Post'}
                      </button>
                    </div>
                    <div className="flex items-center gap-2 pt-1 border-t border-black/6 dark:border-white/6">
                      <button
                        type="button"
                        onClick={() => setCreateModal({ open: true, mode: 'post' })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <ImageIcon className="w-4 h-4 text-[#00D4FF]" /> Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreateModal({ open: true, mode: 'reel' })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Film className="w-4 h-4 text-[#FF4FD8]" /> Short Reel
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreateModal({ open: true, mode: 'story' })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Sparkles className="w-4 h-4 text-[#FF9F1C]" /> Story
                      </button>
                    </div>
                  </form>
                )}

                {/* Feed Segmented Tabs */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EBEEF8] dark:bg-[#14141D] border border-black/8 dark:border-white/8">
                    {(
                      [
                        { id: 'for-you', label: 'For You' },
                        { id: 'following', label: 'Following' },
                        { id: 'reels', label: 'Short Reels' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setFeedTab(t.id)}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          feedTab === t.id
                            ? 'bg-white dark:bg-[#1A1A24] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                            : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Feed Stream */}
                {feedPosts.length === 0 ? (
                  <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-10 text-center space-y-3">
                    <h2 className="text-base font-display font-bold">
                      {feedTab === 'following'
                        ? 'Your Following feed is quiet'
                        : 'No posts yet'}
                    </h2>
                    <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA] max-w-sm mx-auto">
                      {feedTab === 'following'
                        ? 'Follow creators in Explore to fill this feed with their latest posts and reels.'
                        : 'Be the first to share a moment on VYBE.'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        feedTab === 'following'
                          ? setActiveSection('explore')
                          : requireSignedIn(() =>
                              setCreateModal({ open: true, mode: 'post' })
                            )
                      }
                      className="px-4 py-2 rounded-xl vybe-gradient-bg text-white text-xs font-semibold"
                    >
                      {feedTab === 'following' ? 'Explore Creators' : 'Create Post'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {feedPosts.map((post) => renderPostCard(post))}
                  </div>
                )}
              </div>

              {/* Desktop Right Discovery Rail */}
              <aside className="hidden xl:block xl:col-span-4 space-y-5 sticky top-24">
                <section className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-display font-bold">
                      Suggested Creators
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('explore')}
                      className="text-xs font-medium text-[#6C2EFF] dark:text-[#00D4FF] hover:underline"
                    >
                      See all
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    {suggestedCreators.map((creator) => {
                      const isFollowing = (data?.followingIds ?? []).includes(
                        creator.uid
                      );
                      return (
                        <div
                          key={creator.uid}
                          className="flex items-center justify-between gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenProfile(creator.uid)}
                            className="flex items-center gap-2.5 min-w-0 text-left"
                          >
                            <Avatar
                              src={creator.avatarUrl}
                              name={creator.displayName}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate hover:underline">
                                {creator.displayName}
                              </p>
                              <p className="text-[11px] text-[#5A5F7A] dark:text-[#9CA1BA] truncate">
                                @{creator.username}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleFollow(creator.uid)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                              isFollowing
                                ? 'border border-black/15 dark:border-white/15'
                                : 'bg-[#6C2EFF]/15 text-[#6C2EFF] dark:text-[#00D4FF]'
                            }`}
                          >
                            {isFollowing ? (
                              <>
                                <UserCheck className="w-3.5 h-3.5" /> Following
                              </>
                            ) : (
                              <>
                                <UserPlus className="w-3.5 h-3.5" /> Follow
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-5 space-y-3">
                  <h2 className="text-sm font-display font-bold flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#FF9F1C]" />
                    Trending Topics
                  </h2>
                  <div className="divide-y divide-black/6 dark:divide-white/6">
                    {(data?.topics ?? []).map((topic) => (
                      <button
                        key={topic.slug}
                        type="button"
                        onClick={() => setActiveSection('explore')}
                        className="w-full py-2.5 flex items-center justify-between text-left hover:opacity-80"
                      >
                        <span className="text-xs font-semibold">
                          {topic.name}
                        </span>
                        <span className="text-[11px] font-mono-num text-[#5A5F7A] dark:text-[#9CA1BA]">
                          {formatCompactCount(topic.membersCount)} creators
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              </aside>
            </div>
          )}

          {activeSection === 'explore' && (
            <ExploreView
              users={mergedUsers}
              posts={mergedPosts}
              topics={data?.topics ?? []}
              currentUserId={currentUser?.uid ?? null}
              followingIds={data?.followingIds ?? []}
              blockedIds={data?.blockedIds ?? []}
              onToggleFollow={handleToggleFollow}
              onOpenProfile={handleOpenProfile}
              renderPostCard={renderPostCard}
            />
          )}

          {activeSection === 'messages' && (
            <MessagesView
              currentUser={currentUser}
              users={mergedUsers}
              usersById={usersById}
              conversations={data?.conversations ?? []}
              activeConversationId={activeConversationId}
              onSelectConversation={setActiveConversationId}
              onConversationsUpdated={loadAppData}
              onOpenAuth={(mode = 'login') => setAuthModal({ open: true, mode })}
              onOpenProfile={handleOpenProfile}
              liveMessageTick={liveMessageTick}
            />
          )}

          {activeSection === 'notifications' && (
            <NotificationsView
              currentUser={currentUser}
              notifications={data?.notifications ?? []}
              usersById={usersById}
              onMarkAllRead={async () => {
                await markAllNotificationsRead();
                await loadAppData();
              }}
              onNotificationClick={handleNotificationClick}
              onOpenAuth={(mode = 'login') => setAuthModal({ open: true, mode })}
            />
          )}

          {activeSection === 'profile' && (
            activeProfileUser ? (
              <ProfileView
                profileUser={activeProfileUser}
                currentUser={currentUser}
                posts={mergedPosts}
                comments={data?.comments ?? []}
                usersById={usersById}
                followingIds={data?.followingIds ?? []}
                pendingFollowTargets={data?.pendingFollowTargets ?? []}
                pendingFollowerRequests={data?.pendingFollowerRequests ?? []}
                bookmarkedPostIds={data?.bookmarkedPostIds ?? []}
                onToggleFollow={handleToggleFollow}
                onStartMessage={handleStartMessage}
                onBlockUser={handleBlockUser}
                onOpenReport={(targetType, targetId, label) =>
                  requireSignedIn(() =>
                    setReportTarget({ targetType, targetId, label })
                  )
                }
                onOpenProfile={handleOpenProfile}
                onProfileUpdated={(updated) => {
                  setData((prev) =>
                    prev
                      ? {
                          ...prev,
                          currentUser: updated,
                          users: prev.users.map((u) =>
                            u.uid === updated.uid ? updated : u
                          ),
                        }
                      : prev
                  );
                  showToast('Profile updated.');
                }}
                onRefreshData={loadAppData}
                onOpenAuth={(mode = 'login') => setAuthModal({ open: true, mode })}
                renderPostCard={renderPostCard}
              />
            ) : (
              <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-10 text-center space-y-4">
                <h1 className="text-xl font-display font-bold">Your VYBE Profile</h1>
                <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA] max-w-md mx-auto">
                  Sign in or register to customize your profile, manage privacy, and share your posts.
                </p>
                <button
                  type="button"
                  onClick={() => setAuthModal({ open: true, mode: 'register' })}
                  className="px-5 py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold"
                >
                  Create Account
                </button>
              </div>
            )
          )}

          {activeSection === 'settings' && (
            <SettingsView
              currentUser={currentUser}
              blockedProfiles={data?.blockedProfiles ?? []}
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onUserUpdated={(updated) => {
                setData((prev) =>
                  prev ? { ...prev, currentUser: updated } : prev
                );
                if (updated.themePreference) setTheme(updated.themePreference);
              }}
              onUnblockUser={handleBlockUser}
              onLogout={handleLogout}
              onOpenAuth={(mode = 'login') => setAuthModal({ open: true, mode })}
            />
          )}
        </>
      )}

      {/* Modals */}
      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((m) => ({ ...m, open: false }))}
        onAuthenticated={async (user) => {
          if (user.authProvider === 'firebase') {
            setFirebaseUser(user);
          }
          await loadAppData();
          showToast(`Welcome, ${user.displayName}!`);
        }}
      />

      <CreateModal
        isOpen={createModal.open}
        initialMode={createModal.mode}
        onClose={() => setCreateModal((m) => ({ ...m, open: false }))}
        onCreatePost={handleCreatePost}
        onCreateStory={handleCreateStory}
      />

      {storyViewerIndex !== null && storyGroups.length > 0 && (
        <StoryViewerModal
          groups={storyGroups}
          initialGroupIndex={storyViewerIndex}
          currentUserId={currentUser?.uid ?? null}
          onClose={() => setStoryViewerIndex(null)}
          onDeleteStory={handleDeleteStory}
          onOpenProfile={handleOpenProfile}
        />
      )}

      {reportTarget && (
        <ReportModal
          targetType={reportTarget.targetType}
          targetId={reportTarget.targetId}
          targetLabel={reportTarget.label}
          onClose={() => setReportTarget(null)}
          onSubmitted={() => showToast('Report submitted. Thank you for keeping VYBE safe.')}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-3 rounded-xl bg-[#0A0A0F] dark:bg-white text-white dark:text-[#0A0A0F] text-xs font-semibold shadow-xl"
        >
          {toast}
        </div>
      )}
    </NavigationShell>
  );
}
