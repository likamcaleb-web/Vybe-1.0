import type {
  FeedTab,
  VybePost,
  VybeStory,
  VybeUser,
} from '../types';

export function validateUsername(raw: string): string | null {
  const value = raw.trim();
  if (value.length < 3 || value.length > 30) {
    return 'Username must be between 3 and 30 characters.';
  }
  if (!/^[a-zA-Z0-9._]{3,30}$/.test(value)) {
    return 'Username may only use letters, numbers, dots, and underscores.';
  }
  if (value.startsWith('.') || value.endsWith('.') || value.includes('..')) {
    return 'Username cannot start, end, or repeat dots consecutively.';
  }
  return null;
}

export function validateEmail(raw: string): string | null {
  const value = raw.trim();
  if (!value || value.length > 254) {
    return 'Please enter a valid email address.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePassword(raw: string): string | null {
  if (!raw || raw.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (raw.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  return null;
}

export function isSafeMediaUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return true;
  if (value.length > 2048) return false;
  if (value.startsWith('/src/assets/') || value.startsWith('/uploads/')) {
    return !value.includes('..') && /^\/[a-zA-Z0-9_./-]+$/.test(value);
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatRelativeTime(isoDate: string, nowMs = Date.now()): string {
  const parsed = new Date(isoDate).getTime();
  if (Number.isNaN(parsed)) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d`;
  return new Date(parsed).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatCompactCount(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe < 1000) return String(safe);
  if (safe < 1_000_000) {
    const val = (safe / 1000).toFixed(safe >= 10_000 ? 0 : 1);
    return `${val.replace(/\.0$/, '')}K`;
  }
  const val = (safe / 1_000_000).toFixed(1);
  return `${val.replace(/\.0$/, '')}M`;
}

export function extractHashtags(text: string): string[] {
  const matches = text.match(/#[a-zA-Z0-9_]{2,30}/g) ?? [];
  return Array.from(new Set(matches.map((tag) => tag.toLowerCase())));
}

export function extractMentions(text: string): string[] {
  const matches = text.match(/@[a-zA-Z0-9._]{3,30}/g) ?? [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
}

export function isStoryActive(story: VybeStory, nowMs = Date.now()): boolean {
  const exp = new Date(story.expiresAt).getTime();
  return !Number.isNaN(exp) && exp > nowMs;
}

export function filterVisiblePosts(
  posts: VybePost[],
  viewerId: string | null,
  followingIds: string[],
  blockedIds: string[],
  usersById: Record<string, VybeUser>
): VybePost[] {
  const followingSet = new Set(followingIds);
  const blockedSet = new Set(blockedIds);

  return posts.filter((post) => {
    if (blockedSet.has(post.authorId)) return false;
    const author = usersById[post.authorId];
    if (viewerId && post.authorId === viewerId) return true;
    if (author?.isPrivate && (!viewerId || !followingSet.has(post.authorId))) {
      return false;
    }
    if (post.visibility === 'followers') {
      return Boolean(viewerId && followingSet.has(post.authorId));
    }
    return true;
  });
}

export function buildFeedPosts(
  visiblePosts: VybePost[],
  viewerId: string | null,
  followingIds: string[],
  tab: FeedTab
): VybePost[] {
  const followingSet = new Set(followingIds);
  const filtered = visiblePosts.filter((post) => {
    if (tab === 'reels') {
      return post.mediaType === 'reel' || post.mediaType === 'video';
    }
    if (tab === 'following') {
      return Boolean(
        viewerId && (post.authorId === viewerId || followingSet.has(post.authorId))
      );
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (tab === 'for-you') {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      // Recency with engagement boost
      const scoreA = timeA + (a.likesCount * 2 + a.commentsCount * 4) * 60_000;
      const scoreB = timeB + (b.likesCount * 2 + b.commentsCount * 4) * 60_000;
      return scoreB - scoreA;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export interface StoryGroup {
  author: VybeUser;
  stories: VybeStory[];
}

export function groupActiveStoriesByAuthor(
  stories: VybeStory[],
  usersById: Record<string, VybeUser>,
  blockedIds: string[],
  viewerId: string | null,
  nowMs = Date.now()
): StoryGroup[] {
  const blockedSet = new Set(blockedIds);
  const groups = new Map<string, VybeStory[]>();

  for (const story of stories) {
    if (blockedSet.has(story.authorId)) continue;
    if (!isStoryActive(story, nowMs)) continue;
    if (!usersById[story.authorId]) continue;
    const list = groups.get(story.authorId) ?? [];
    list.push(story);
    groups.set(story.authorId, list);
  }

  const result: StoryGroup[] = [];
  for (const [authorId, authorStories] of groups.entries()) {
    authorStories.sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    result.push({
      author: usersById[authorId],
      stories: authorStories,
    });
  }

  result.sort((a, b) => {
    if (viewerId && a.author.uid === viewerId) return -1;
    if (viewerId && b.author.uid === viewerId) return 1;
    const latestA = new Date(a.stories[a.stories.length - 1].createdAt).getTime();
    const latestB = new Date(b.stories[b.stories.length - 1].createdAt).getTime();
    return latestB - latestA;
  });

  return result;
}

export function searchUsersAndPosts(
  rawQuery: string,
  users: VybeUser[],
  posts: VybePost[],
  blockedIds: string[]
): { users: VybeUser[]; posts: VybePost[] } {
  const q = rawQuery.trim().toLowerCase();
  const blockedSet = new Set(blockedIds);

  const safeUsers = users.filter((u) => !blockedSet.has(u.uid));
  const safePosts = posts.filter((p) => !blockedSet.has(p.authorId));

  if (!q) {
    return {
      users: safeUsers,
      posts: safePosts,
    };
  }

  return {
    users: safeUsers.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.bio.toLowerCase().includes(q) ||
        u.location.toLowerCase().includes(q)
    ),
    posts: safePosts.filter(
      (p) =>
        p.caption.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
    ),
  };
}

export function canSendMessageToUser(
  targetUser: VybeUser,
  viewerId: string,
  isTargetFollowingViewerOrViewerFollowingTarget: boolean,
  isBlocked: boolean
): { allowed: boolean; reason?: string } {
  if (targetUser.uid === viewerId) {
    return { allowed: false, reason: 'You cannot message yourself.' };
  }
  if (isBlocked) {
    return { allowed: false, reason: 'Messaging is unavailable with blocked accounts.' };
  }
  if (
    targetUser.allowMessagesFrom === 'followers' &&
    !isTargetFollowingViewerOrViewerFollowingTarget
  ) {
    return {
      allowed: false,
      reason: `@${targetUser.username} only accepts messages from followers.`,
    };
  }
  return { allowed: true };
}
