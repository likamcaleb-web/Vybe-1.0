import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateUsername,
  validateEmail,
  validatePassword,
  isSafeMediaUrl,
  formatRelativeTime,
  formatCompactCount,
  extractHashtags,
  extractMentions,
  filterVisiblePosts,
  buildFeedPosts,
  groupActiveStoriesByAuthor,
  searchUsersAndPosts,
  canSendMessageToUser,
} from './vybeLogic';
import type { VybePost, VybeStory, VybeUser } from '../types';

const makeUser = (overrides: Partial<VybeUser> = {}): VybeUser => ({
  uid: 'u1',
  username: 'jay.vybe',
  displayName: 'Jay Rivera',
  bio: 'Visual storyteller',
  avatarUrl: '/src/assets/images/vybe_avatar_jay_1796593957668.jpg',
  coverUrl: '/src/assets/images/vybe_hero_sunset_1796593958389.jpg',
  location: 'Nairobi',
  website: 'https://vybe.social',
  isPrivate: false,
  followersCount: 100,
  followingCount: 40,
  postsCount: 5,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
});

const makePost = (overrides: Partial<VybePost> = {}): VybePost => ({
  id: 'p1',
  authorId: 'u1',
  caption: 'Golden hour #vybe @nala.creates',
  mediaUrl: '/src/assets/images/vybe_hero_sunset_1796593958389.jpg',
  mediaType: 'image',
  topic: 'Photography',
  location: 'Big Sur',
  visibility: 'public',
  likesCount: 12,
  commentsCount: 3,
  sharesCount: 1,
  createdAt: '2026-12-06T12:00:00.000Z',
  updatedAt: '2026-12-06T12:00:00.000Z',
  ...overrides,
});

test('username, email, password, and media URL validation enforce safety bounds', () => {
  assert.equal(validateUsername('jay.vybe'), null);
  assert.ok(validateUsername('ab') !== null);
  assert.ok(validateUsername('.badname') !== null);
  assert.ok(validateUsername('bad..name') !== null);

  assert.equal(validateEmail('creator@vybe.social'), null);
  assert.ok(validateEmail('invalid-email') !== null);

  assert.equal(validatePassword('StrongPass1!'), null);
  assert.ok(validatePassword('short') !== null);

  assert.equal(isSafeMediaUrl('https://cdn.example.com/photo.jpg'), true);
  assert.equal(isSafeMediaUrl('/uploads/photo_1.png'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeMediaUrl('/uploads/../../etc/passwd'), false);
});

test('time and compact count formatting produce deterministic strings', () => {
  const now = new Date('2026-12-06T12:10:00.000Z').getTime();
  assert.equal(formatRelativeTime('2026-12-06T12:09:40.000Z', now), 'Just now');
  assert.equal(formatRelativeTime('2026-12-06T12:05:00.000Z', now), '5m');
  assert.equal(formatRelativeTime('2026-12-06T10:10:00.000Z', now), '2h');
  assert.equal(formatCompactCount(950), '950');
  assert.equal(formatCompactCount(1248), '1.2K');
  assert.equal(formatCompactCount(1460000), '1.5M');
});

test('extractHashtags and extractMentions deduplicate normalized tokens', () => {
  assert.deepEqual(
    extractHashtags('Chasing sunsets #Vybe #Sunset #vybe'),
    ['#vybe', '#sunset']
  );
  assert.deepEqual(
    extractMentions('Shot with @Nala.Creates and @jay.vybe @nala.creates'),
    ['nala.creates', 'jay.vybe']
  );
});

test('filterVisiblePosts respects privacy, followers-only visibility, and block lists', () => {
  const users = {
    u1: makeUser({ uid: 'u1', isPrivate: false }),
    u2: makeUser({ uid: 'u2', username: 'private.user', isPrivate: true }),
    u3: makeUser({ uid: 'u3', username: 'blocked.user', isPrivate: false }),
  };
  const posts = [
    makePost({ id: 'p_pub', authorId: 'u1', visibility: 'public' }),
    makePost({ id: 'p_priv_author', authorId: 'u2', visibility: 'public' }),
    makePost({ id: 'p_followers', authorId: 'u1', visibility: 'followers' }),
    makePost({ id: 'p_blocked', authorId: 'u3', visibility: 'public' }),
  ];

  const guestVisible = filterVisiblePosts(posts, null, [], ['u3'], users);
  assert.deepEqual(guestVisible.map((p) => p.id), ['p_pub']);

  const followerVisible = filterVisiblePosts(posts, 'viewer', ['u1', 'u2'], ['u3'], users);
  assert.deepEqual(
    followerVisible.map((p) => p.id),
    ['p_pub', 'p_priv_author', 'p_followers']
  );
});

test('buildFeedPosts filters tabs for following and reels', () => {
  const posts = [
    makePost({ id: 'p1', authorId: 'u1', mediaType: 'image', createdAt: '2026-12-06T11:00:00.000Z' }),
    makePost({ id: 'p2', authorId: 'u2', mediaType: 'reel', createdAt: '2026-12-06T12:00:00.000Z' }),
  ];
  assert.deepEqual(buildFeedPosts(posts, 'viewer', ['u1'], 'following').map((p) => p.id), ['p1']);
  assert.deepEqual(buildFeedPosts(posts, 'viewer', ['u1'], 'reels').map((p) => p.id), ['p2']);
});

test('groupActiveStoriesByAuthor excludes expired stories and blocked authors', () => {
  const now = new Date('2026-12-06T12:00:00.000Z').getTime();
  const users = {
    u1: makeUser({ uid: 'u1' }),
    u2: makeUser({ uid: 'u2' }),
  };
  const stories: VybeStory[] = [
    {
      id: 's1',
      authorId: 'u1',
      mediaUrl: '/src/assets/images/vybe_story_coffee_1796593957764.jpg',
      mediaType: 'image',
      caption: 'Morning pour-over',
      createdAt: '2026-12-06T10:00:00.000Z',
      expiresAt: '2026-12-07T10:00:00.000Z',
    },
    {
      id: 's_expired',
      authorId: 'u2',
      mediaUrl: '/src/assets/images/vybe_story_coffee_1796593957764.jpg',
      mediaType: 'image',
      caption: 'Old story',
      createdAt: '2026-12-04T10:00:00.000Z',
      expiresAt: '2026-12-05T10:00:00.000Z',
    },
  ];
  const groups = groupActiveStoriesByAuthor(stories, users, [], null, now);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].author.uid, 'u1');
});

test('searchUsersAndPosts and canSendMessageToUser enforce blocking and DM privacy', () => {
  const u1 = makeUser({ uid: 'u1', username: 'jay.vybe', allowMessagesFrom: 'followers' });
  const u2 = makeUser({ uid: 'u2', username: 'nala.creates', allowMessagesFrom: 'everyone' });
  const posts = [makePost({ id: 'p1', authorId: 'u1', topic: 'Skate' })];

  const searchRes = searchUsersAndPosts('skate', [u1, u2], posts, []);
  assert.equal(searchRes.posts.length, 1);

  assert.equal(canSendMessageToUser(u1, 'viewer', false, false).allowed, false);
  assert.equal(canSendMessageToUser(u1, 'viewer', true, false).allowed, true);
  assert.equal(canSendMessageToUser(u2, 'viewer', false, true).allowed, false);
});
