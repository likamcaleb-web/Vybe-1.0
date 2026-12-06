import type {
  VybeComment,
  VybeCommunityTopic,
  VybeConversation,
  VybeFollow,
  VybeMessage,
  VybeNotification,
  VybePost,
  VybeReport,
  VybeStory,
  VybeUser,
} from '../types';

export interface BootstrapPayload {
  currentUser: VybeUser | null;
  users: VybeUser[];
  posts: VybePost[];
  comments: VybeComment[];
  stories: VybeStory[];
  topics: VybeCommunityTopic[];
  followingIds: string[];
  followerIds: string[];
  pendingFollowTargets: string[];
  pendingFollowerRequests: VybeFollow[];
  blockedIds: string[];
  blockedProfiles: VybeUser[];
  bookmarkedPostIds: string[];
  conversations: VybeConversation[];
  notifications: VybeNotification[];
  follows: VybeFollow[];
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'VYBE-Client',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchBootstrap(): Promise<BootstrapPayload> {
  return apiRequest<BootstrapPayload>('/api/bootstrap');
}

export async function registerLocalAccount(payload: {
  displayName: string;
  username: string;
  email: string;
  password: string;
}): Promise<{ user: VybeUser }> {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginLocalAccount(payload: {
  identifier: string;
  password: string;
}): Promise<{ user: VybeUser }> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function logoutLocalAccount(): Promise<{ ok: boolean }> {
  return apiRequest('/api/auth/logout', { method: 'POST' });
}

export async function requestPasswordReset(email: string): Promise<{
  ok: boolean;
  deliveryMode: string;
  previewResetCode?: string;
  message: string;
}> {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function confirmPasswordReset(payload: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<{ user: VybeUser }> {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function uploadMediaFile(file: File): Promise<{
  url: string;
  mediaType: 'image' | 'video';
}> {
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

  return apiRequest('/api/upload', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      base64,
    }),
  });
}

export async function updateMyProfile(
  patch: Partial<VybeUser>
): Promise<{ user: VybeUser }> {
  return apiRequest('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function toggleFollowUser(targetUid: string): Promise<{
  following: boolean;
  status: 'active' | 'pending' | null;
  followersCount: number;
}> {
  return apiRequest(`/api/users/${encodeURIComponent(targetUid)}/follow`, {
    method: 'POST',
  });
}

export async function respondFollowRequest(
  followId: string,
  action: 'accept' | 'decline'
): Promise<{ ok: boolean }> {
  return apiRequest(`/api/follows/${encodeURIComponent(followId)}/respond`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
}

export async function fetchUserConnections(uid: string): Promise<{
  followers: VybeUser[];
  following: VybeUser[];
}> {
  return apiRequest(`/api/users/${encodeURIComponent(uid)}/connections`);
}

export async function toggleBlockUser(targetUid: string): Promise<{
  blocked: boolean;
}> {
  return apiRequest(`/api/users/${encodeURIComponent(targetUid)}/block`, {
    method: 'POST',
  });
}

export async function createPost(payload: {
  caption: string;
  mediaUrl: string;
  mediaType: VybePost['mediaType'];
  topic: string;
  location: string;
  visibility: VybePost['visibility'];
}): Promise<{ post: VybePost }> {
  return apiRequest('/api/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deletePost(postId: string): Promise<{ ok: boolean }> {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
}

export async function toggleLikePost(postId: string): Promise<{
  isLiked: boolean;
  likesCount: number;
}> {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}/like`, {
    method: 'POST',
  });
}

export async function toggleBookmarkPost(postId: string): Promise<{
  isBookmarked: boolean;
}> {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}/bookmark`, {
    method: 'POST',
  });
}

export async function sharePost(postId: string): Promise<{ sharesCount: number }> {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}/share`, {
    method: 'POST',
  });
}

export async function addPostComment(
  postId: string,
  text: string,
  parentId = ''
): Promise<{ comment: VybeComment; commentsCount: number }> {
  return apiRequest(`/api/posts/${encodeURIComponent(postId)}/comments`, {
    method: 'POST',
    body: JSON.stringify({ text, parentId }),
  });
}

export async function createStory(payload: {
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption: string;
}): Promise<{ story: VybeStory }> {
  return apiRequest('/api/stories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteStory(storyId: string): Promise<{ ok: boolean }> {
  return apiRequest(`/api/stories/${encodeURIComponent(storyId)}`, {
    method: 'DELETE',
  });
}

export async function startOrOpenConversation(
  recipientId: string
): Promise<{ conversation: VybeConversation }> {
  return apiRequest('/api/conversations', {
    method: 'POST',
    body: JSON.stringify({ recipientId }),
  });
}

export async function fetchConversationMessages(
  conversationId: string
): Promise<{ messages: VybeMessage[] }> {
  return apiRequest(`/api/conversations/${encodeURIComponent(conversationId)}/messages`);
}

export async function sendDirectMessage(
  conversationId: string,
  payload: {
    text: string;
    mediaUrl?: string;
    mediaType?: 'none' | 'image' | 'video';
  }
): Promise<{ message: VybeMessage; conversation: VybeConversation }> {
  return apiRequest(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function markAllNotificationsRead(): Promise<{ ok: boolean }> {
  return apiRequest('/api/notifications/read-all', { method: 'POST' });
}

export async function markNotificationRead(id: string): Promise<{ ok: boolean }> {
  return apiRequest(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'POST',
  });
}

export async function submitModerationReport(payload: {
  targetType: 'post' | 'user' | 'comment';
  targetId: string;
  reason: string;
  details: string;
}): Promise<{ report: VybeReport }> {
  return apiRequest('/api/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
