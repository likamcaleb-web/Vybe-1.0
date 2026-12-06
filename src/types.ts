export type MediaType = 'text' | 'image' | 'video' | 'reel';
export type VisibilityType = 'public' | 'followers';
export type NavSection =
  | 'home'
  | 'explore'
  | 'create'
  | 'messages'
  | 'notifications'
  | 'profile'
  | 'settings';

export type FeedTab = 'for-you' | 'following' | 'reels';

export interface VybeUser {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  location: string;
  website: string;
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt: string;
  updatedAt: string;
  // Owner-only private fields
  email?: string;
  themePreference?: 'dark' | 'light';
  allowMessagesFrom?: 'everyone' | 'followers';
  notifyLikes?: boolean;
  notifyComments?: boolean;
  notifyFollows?: boolean;
  notifyMessages?: boolean;
  authProvider?: 'local' | 'firebase';
}

export interface VybePost {
  id: string;
  authorId: string;
  caption: string;
  mediaUrl: string;
  mediaType: MediaType;
  topic: string;
  location: string;
  visibility: VisibilityType;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  createdAt: string;
  updatedAt: string;
  isLiked?: boolean;
  isBookmarked?: boolean;
}

export interface VybeComment {
  id: string;
  postId: string;
  parentId: string;
  authorId: string;
  text: string;
  createdAt: string;
}

export interface VybeStory {
  id: string;
  authorId: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption: string;
  expiresAt: string;
  createdAt: string;
}

export interface VybeConversation {
  id: string;
  participantIds: string[];
  lastMessageText: string;
  lastSenderId: string;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface VybeMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  mediaUrl: string;
  mediaType: 'none' | 'image' | 'video';
  readBy: string[];
  createdAt: string;
}

export interface VybeNotification {
  id: string;
  recipientId: string;
  actorId: string;
  type: 'follow' | 'like' | 'comment' | 'reply' | 'mention' | 'message';
  postId?: string;
  conversationId?: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface VybeFollow {
  id: string;
  followerId: string;
  followingId: string;
  status: 'active' | 'pending';
  createdAt: string;
}

export interface VybeReport {
  id: string;
  reporterId: string;
  targetType: 'post' | 'user' | 'comment';
  targetId: string;
  reason: string;
  details: string;
  status: 'submitted' | 'reviewed';
  createdAt: string;
}

export interface VybeCommunityTopic {
  slug: string;
  name: string;
  description: string;
  membersCount: number;
  accentHex: string;
}
