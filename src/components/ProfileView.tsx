import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Link2,
  Lock,
  MessageCircle,
  Edit3,
  UserPlus,
  UserCheck,
  ShieldBan,
  Flag,
  X,
  Upload,
  Check,
} from 'lucide-react';
import type {
  VybeComment,
  VybeFollow,
  VybePost,
  VybeUser,
} from '../types';
import { formatCompactCount } from '../utils/vybeLogic';
import {
  fetchUserConnections,
  respondFollowRequest,
  updateMyProfile,
  uploadMediaFile,
} from '../services/vybeApi';
import { Avatar } from './Avatar';

interface ProfileViewProps {
  profileUser: VybeUser;
  currentUser: VybeUser | null;
  posts: VybePost[];
  comments: VybeComment[];
  usersById: Record<string, VybeUser>;
  followingIds: string[];
  pendingFollowTargets: string[];
  pendingFollowerRequests: VybeFollow[];
  bookmarkedPostIds: string[];
  onToggleFollow: (uid: string) => void;
  onStartMessage: (uid: string) => void;
  onBlockUser: (uid: string) => void;
  onOpenReport: (targetType: 'user' | 'post', targetId: string, label: string) => void;
  onOpenProfile: (uid: string) => void;
  onProfileUpdated: (user: VybeUser) => void;
  onRefreshData: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  renderPostCard: (post: VybePost) => React.ReactNode;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profileUser,
  currentUser,
  posts,
  usersById,
  followingIds,
  pendingFollowTargets,
  pendingFollowerRequests,
  bookmarkedPostIds,
  onToggleFollow,
  onStartMessage,
  onBlockUser,
  onOpenReport,
  onOpenProfile,
  onProfileUpdated,
  onRefreshData,
  onOpenAuth,
  renderPostCard,
}) => {
  const isSelf = currentUser?.uid === profileUser.uid;
  const isFollowing = followingIds.includes(profileUser.uid);
  const isPending = pendingFollowTargets.includes(profileUser.uid);
  const canViewPrivateContent = !profileUser.isPrivate || isSelf || isFollowing;

  const [tab, setTab] = useState<'posts' | 'media' | 'saved' | 'requests'>('posts');
  const [connectionsModal, setConnectionsModal] = useState<'followers' | 'following' | null>(null);
  const [connectionsData, setConnectionsData] = useState<{
    followers: VybeUser[];
    following: VybeUser[];
  }>({ followers: [], following: [] });
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  // Edit profile form state
  const [displayName, setDisplayName] = useState(profileUser.displayName);
  const [username, setUsername] = useState(profileUser.username);
  const [bio, setBio] = useState(profileUser.bio);
  const [location, setLocation] = useState(profileUser.location);
  const [website, setWebsite] = useState(profileUser.website);
  const [avatarUrl, setAvatarUrl] = useState(profileUser.avatarUrl);
  const [coverUrl, setCoverUrl] = useState(profileUser.coverUrl);
  const [isPrivate, setIsPrivate] = useState(profileUser.isPrivate);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState('');

  useEffect(() => {
    setDisplayName(profileUser.displayName);
    setUsername(profileUser.username);
    setBio(profileUser.bio);
    setLocation(profileUser.location);
    setWebsite(profileUser.website);
    setAvatarUrl(profileUser.avatarUrl);
    setCoverUrl(profileUser.coverUrl);
    setIsPrivate(profileUser.isPrivate);
    setTab('posts');
  }, [profileUser]);

  const userPosts = posts.filter((p) => p.authorId === profileUser.uid);
  const mediaPosts = userPosts.filter((p) => Boolean(p.mediaUrl));
  const savedPosts = posts.filter((p) => bookmarkedPostIds.includes(p.id));

  const openConnections = async (type: 'followers' | 'following') => {
    if (!canViewPrivateContent) return;
    setConnectionsModal(type);
    setLoadingConnections(true);
    try {
      const data = await fetchUserConnections(profileUser.uid);
      setConnectionsData(data);
    } catch {
      setConnectionsData({ followers: [], following: [] });
    } finally {
      setLoadingConnections(false);
    }
  };

  const handleFileUpload = async (
    file: File,
    target: 'avatar' | 'cover'
  ) => {
    try {
      const uploaded = await uploadMediaFile(file);
      if (target === 'avatar') setAvatarUrl(uploaded.url);
      else setCoverUrl(uploaded.url);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');
    setSavingProfile(true);
    try {
      const { user } = await updateMyProfile({
        displayName,
        username,
        bio,
        location,
        website,
        avatarUrl,
        coverUrl,
        isPrivate,
      });
      onProfileUpdated(user);
      setEditOpen(false);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleFollowRequestAction = async (
    followId: string,
    action: 'accept' | 'decline'
  ) => {
    await respondFollowRequest(followId, action);
    onRefreshData();
  };

  if (!currentUser && isSelf) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-8 text-center space-y-4">
        <h2 className="text-xl font-display font-bold">Your VYBE Profile</h2>
        <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA] max-w-md mx-auto">
          Sign in or create an account to customize your profile, publish posts, and connect with creators.
        </p>
        <button
          type="button"
          onClick={() => onOpenAuth('register')}
          className="px-5 py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold"
        >
          Sign In or Register
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Profile Hero Card */}
      <section className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 overflow-hidden">
        <div className="relative h-44 sm:h-56 bg-gradient-to-r from-[#6C2EFF] via-[#FF4FD8] to-[#FF9F1C]">
          {profileUser.coverUrl && (
            <img
              src={profileUser.coverUrl}
              alt={`${profileUser.displayName} cover`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
        </div>

        <div className="px-5 sm:px-7 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 relative z-10">
            <div className="rounded-full p-1 bg-white dark:bg-[#14141D] w-fit">
              <Avatar
                src={profileUser.avatarUrl}
                name={profileUser.displayName}
                size="xl"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isSelf ? (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-[#F5F7FF] dark:bg-[#1A1A24] text-sm font-medium hover:border-[#6C2EFF] transition-colors min-h-[42px]"
                >
                  <Edit3 className="w-4 h-4" />
                  Edit Profile
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      currentUser ? onToggleFollow(profileUser.uid) : onOpenAuth('login')
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors min-h-[42px] ${
                      isFollowing || isPending
                        ? 'border border-black/15 dark:border-white/15 bg-[#F5F7FF] dark:bg-[#1A1A24] text-[#0A0A0F] dark:text-[#F5F7FF]'
                        : 'vybe-gradient-bg text-white'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="w-4 h-4" />
                        Following
                      </>
                    ) : isPending ? (
                      <>
                        <Lock className="w-4 h-4" />
                        Requested
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        Follow
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      currentUser ? onStartMessage(profileUser.uid) : onOpenAuth('login')
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-[#F5F7FF] dark:bg-[#1A1A24] text-sm font-medium hover:border-[#00D4FF] transition-colors min-h-[42px]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Message
                  </button>

                  {currentUser && (
                    <>
                      <button
                        type="button"
                        onClick={() => onBlockUser(profileUser.uid)}
                        aria-label={`Block @${profileUser.username}`}
                        className="w-10 h-10 rounded-xl border border-black/10 dark:border-white/10 flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA] hover:text-rose-500 transition-colors"
                      >
                        <ShieldBan className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenReport('user', profileUser.uid, `@${profileUser.username}`)
                        }
                        aria-label={`Report @${profileUser.username}`}
                        className="w-10 h-10 rounded-xl border border-black/10 dark:border-white/10 flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA] hover:text-[#FF9F1C] transition-colors"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-display font-bold text-[#0A0A0F] dark:text-[#F5F7FF]">
                {profileUser.displayName}
              </h1>
              {profileUser.isPrivate && (
                <span className="inline-flex items-center gap-1 text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
                  <Lock className="w-3.5 h-3.5" /> Private
                </span>
              )}
            </div>
            <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
              @{profileUser.username}
            </p>

            {profileUser.bio && (
              <p className="mt-3 text-sm leading-relaxed text-[#0A0A0F] dark:text-[#F5F7FF] max-w-2xl">
                {profileUser.bio}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
              {profileUser.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {profileUser.location}
                </span>
              )}
              {profileUser.website && (
                <a
                  href={profileUser.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#6C2EFF] dark:text-[#00D4FF] hover:underline"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  {profileUser.website.replace(/^https?:\/\//, '')}
                </a>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-5 text-sm">
              <span>
                <strong className="font-mono-num font-semibold text-[#0A0A0F] dark:text-[#F5F7FF]">
                  {formatCompactCount(userPosts.length)}
                </strong>{' '}
                <span className="text-[#5A5F7A] dark:text-[#9CA1BA]">Posts</span>
              </span>
              <button
                type="button"
                onClick={() => openConnections('followers')}
                className="hover:underline text-left"
              >
                <strong className="font-mono-num font-semibold text-[#0A0A0F] dark:text-[#F5F7FF]">
                  {formatCompactCount(profileUser.followersCount)}
                </strong>{' '}
                <span className="text-[#5A5F7A] dark:text-[#9CA1BA]">Followers</span>
              </button>
              <button
                type="button"
                onClick={() => openConnections('following')}
                className="hover:underline text-left"
              >
                <strong className="font-mono-num font-semibold text-[#0A0A0F] dark:text-[#F5F7FF]">
                  {formatCompactCount(profileUser.followingCount)}
                </strong>{' '}
                <span className="text-[#5A5F7A] dark:text-[#9CA1BA]">Following</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {!canViewPrivateContent ? (
        <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-10 text-center space-y-2">
          <Lock className="w-8 h-8 mx-auto text-[#6C2EFF]" />
          <h2 className="text-base font-display font-semibold">This account is private</h2>
          <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
            Follow @{profileUser.username} to view their posts, photos, and videos.
          </p>
        </div>
      ) : (
        <>
          {/* Profile Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EBEEF8] dark:bg-[#14141D] border border-black/8 dark:border-white/8 w-fit">
            <button
              type="button"
              onClick={() => setTab('posts')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                tab === 'posts'
                  ? 'bg-white dark:bg-[#1A1A24] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                  : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
              }`}
            >
              Posts ({userPosts.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('media')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                tab === 'media'
                  ? 'bg-white dark:bg-[#1A1A24] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                  : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
              }`}
            >
              Photos & Reels ({mediaPosts.length})
            </button>
            {isSelf && (
              <button
                type="button"
                onClick={() => setTab('saved')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  tab === 'saved'
                    ? 'bg-white dark:bg-[#1A1A24] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                    : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
                }`}
              >
                Saved ({savedPosts.length})
              </button>
            )}
            {isSelf && pendingFollowerRequests.length > 0 && (
              <button
                type="button"
                onClick={() => setTab('requests')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  tab === 'requests'
                    ? 'bg-white dark:bg-[#1A1A24] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                    : 'text-[#FF4FD8]'
                }`}
              >
                Requests ({pendingFollowerRequests.length})
              </button>
            )}
          </div>

          {tab === 'posts' && (
            <div className="space-y-5">
              {userPosts.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-10 text-center text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
                  No posts shared yet.
                </div>
              ) : (
                userPosts.map((post) => renderPostCard(post))
              )}
            </div>
          )}

          {tab === 'media' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {mediaPosts.length === 0 ? (
                <div className="col-span-full rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-10 text-center text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
                  No photos or videos yet.
                </div>
              ) : (
                mediaPosts.map((post) => (
                  <div
                    key={post.id}
                    className="aspect-square rounded-xl overflow-hidden bg-[#1A1A24] border border-black/8 dark:border-white/8 relative group"
                  >
                    {post.mediaType === 'video' ? (
                      <video
                        src={post.mediaUrl}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                      />
                    ) : (
                      <img
                        src={post.mediaUrl}
                        alt={post.caption || 'Media post'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-3 text-center text-xs text-white">
                      {post.caption.slice(0, 80)}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'saved' && isSelf && (
            <div className="space-y-5">
              {savedPosts.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-10 text-center text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
                  Bookmark posts from your feed to save them here.
                </div>
              ) : (
                savedPosts.map((post) => renderPostCard(post))
              )}
            </div>
          )}

          {tab === 'requests' && isSelf && (
            <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 divide-y divide-black/8 dark:divide-white/8">
              {pendingFollowerRequests.map((req) => {
                const requester = usersById[req.followerId];
                if (!requester) return null;
                return (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-4 p-4"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenProfile(requester.uid)}
                      className="flex items-center gap-3 text-left min-w-0"
                    >
                      <Avatar
                        src={requester.avatarUrl}
                        name={requester.displayName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {requester.displayName}
                        </p>
                        <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] truncate">
                          @{requester.username}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleFollowRequestAction(req.id, 'accept')}
                        className="px-3.5 py-1.5 rounded-lg vybe-gradient-bg text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFollowRequestAction(req.id, 'decline')}
                        className="px-3.5 py-1.5 rounded-lg border border-black/15 dark:border-white/15 text-xs font-medium"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Followers / Following Modal */}
      {connectionsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="connections-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-black/8 dark:border-white/8">
              <h2 id="connections-title" className="text-base font-display font-bold capitalize">
                {connectionsModal}
              </h2>
              <button
                type="button"
                onClick={() => setConnectionsModal(null)}
                aria-label="Close list"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-black/8 dark:divide-white/8">
              {loadingConnections ? (
                <p className="p-6 text-sm text-center text-[#5A5F7A] dark:text-[#9CA1BA]">
                  Loading...
                </p>
              ) : connectionsData[connectionsModal].length === 0 ? (
                <p className="p-6 text-sm text-center text-[#5A5F7A] dark:text-[#9CA1BA]">
                  No {connectionsModal} yet.
                </p>
              ) : (
                connectionsData[connectionsModal].map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => {
                      setConnectionsModal(null);
                      onOpenProfile(u.uid);
                    }}
                    className="w-full flex items-center gap-3 p-4 hover:bg-black/5 dark:hover:bg-white/5 text-left"
                  >
                    <Avatar src={u.avatarUrl} name={u.displayName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{u.displayName}</p>
                      <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] truncate">
                        @{u.username}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-5">
              <h2 id="edit-profile-title" className="text-lg font-display font-bold">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit profile"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-500">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1.5">
                    Profile Picture
                  </span>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-[#F5F7FF] dark:bg-[#1A1A24] text-xs font-medium cursor-pointer hover:border-[#6C2EFF]">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Avatar
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'avatar');
                      }}
                    />
                  </label>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1.5">
                    Cover Image
                  </span>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-[#F5F7FF] dark:bg-[#1A1A24] text-xs font-medium cursor-pointer hover:border-[#6C2EFF]">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Cover
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'cover');
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-display-name"
                    className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
                  >
                    Display name
                  </label>
                  <input
                    id="edit-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={60}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-username"
                    className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
                  >
                    Username
                  </label>
                  <input
                    id="edit-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={30}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-bio"
                  className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
                >
                  Biography
                </label>
                <textarea
                  id="edit-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={300}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-location"
                    className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
                  >
                    Location
                  </label>
                  <input
                    id="edit-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    maxLength={80}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-website"
                    className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
                  >
                    Website
                  </label>
                  <input
                    id="edit-website"
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/8 dark:border-white/8 cursor-pointer">
                <div>
                  <p className="text-sm font-medium">Private account</p>
                  <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
                    Only approved followers can see your posts and stories.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="w-5 h-5 accent-[#6C2EFF]"
                />
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-4 py-2 rounded-xl border border-black/15 dark:border-white/15 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2 rounded-xl vybe-gradient-bg text-white text-sm font-semibold disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
