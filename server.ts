import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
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
} from './src/types.ts';
import {
  canSendMessageToUser,
  extractMentions,
  filterVisiblePosts,
  isSafeMediaUrl,
  isStoryActive,
  validateEmail,
  validatePassword,
  validateUsername,
} from './src/utils/vybeLogic.ts';

interface StoredUser extends VybeUser {
  passwordHash?: string;
}

interface PasswordResetRecord {
  email: string;
  codeHash: string;
  expiresAt: number;
}

interface VybeDatabase {
  users: Record<string, StoredUser>;
  posts: VybePost[];
  comments: VybeComment[];
  likes: Record<string, string[]>; // postId -> userIds
  bookmarks: Record<string, string[]>; // userId -> postIds
  follows: VybeFollow[];
  stories: VybeStory[];
  conversations: VybeConversation[];
  messages: VybeMessage[];
  notifications: VybeNotification[];
  blocks: Record<string, string[]>; // userId -> blockedUserIds
  reports: VybeReport[];
  topics: VybeCommunityTopic[];
  resets: PasswordResetRecord[];
}

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, '.vybe-data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_PATH = path.resolve(DATA_DIR, 'vybe-db.json');
const SESSION_SECRET =
  process.env.VYBE_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_COOKIE_NAME = 'vybe_session';

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function makeInitialDb(): VybeDatabase {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
  const hoursFromNow = (h: number) => new Date(now + h * 3600_000).toISOString();

  const users: Record<string, StoredUser> = {
    creator_jay: {
      uid: 'creator_jay',
      username: 'jay.vybe',
      displayName: 'Jay Rivera',
      bio: 'Golden hour filmmaker & coastal skater. Capturing real light across Nairobi & Big Sur.',
      avatarUrl: '/src/assets/images/vybe_avatar_jay_1796593957668.jpg',
      coverUrl: '/src/assets/images/vybe_hero_sunset_1796593958389.jpg',
      location: 'Nairobi, Kenya',
      website: 'https://vybe.social/jay',
      isPrivate: false,
      followersCount: 1248,
      followingCount: 184,
      postsCount: 2,
      allowMessagesFrom: 'everyone',
      themePreference: 'dark',
      notifyLikes: true,
      notifyComments: true,
      notifyFollows: true,
      notifyMessages: true,
      createdAt: hoursAgo(240),
      updatedAt: hoursAgo(4),
    },
    creator_nala: {
      uid: 'creator_nala',
      username: 'nala.creates',
      displayName: 'Nala Okafor',
      bio: 'Analog synth producer & sound designer. Making warm textures for late-night drives.',
      avatarUrl: '/src/assets/images/vybe_avatar_nala_1796593957753.jpg',
      coverUrl: '/src/assets/images/vybe_post_studio_1796593957825.jpg',
      location: 'London, UK',
      website: 'https://vybe.social/nala',
      isPrivate: false,
      followersCount: 986,
      followingCount: 210,
      postsCount: 2,
      allowMessagesFrom: 'everyone',
      themePreference: 'dark',
      notifyLikes: true,
      notifyComments: true,
      notifyFollows: true,
      notifyMessages: true,
      createdAt: hoursAgo(220),
      updatedAt: hoursAgo(6),
    },
    creator_kofi: {
      uid: 'creator_kofi',
      username: 'kofi.lens',
      displayName: 'Kofi Mensah',
      bio: '35mm street documentary photographer. Night markets, neon rain, human warmth.',
      avatarUrl: '',
      coverUrl: '/src/assets/images/vybe_post_nightmarket_1796593958380.jpg',
      location: 'Accra & Tokyo',
      website: '',
      isPrivate: false,
      followersCount: 742,
      followingCount: 155,
      postsCount: 1,
      allowMessagesFrom: 'everyone',
      themePreference: 'dark',
      notifyLikes: true,
      notifyComments: true,
      notifyFollows: true,
      notifyMessages: true,
      createdAt: hoursAgo(180),
      updatedAt: hoursAgo(12),
    },
    creator_maya: {
      uid: 'creator_maya',
      username: 'maya.studio',
      displayName: 'Maya Lin',
      bio: 'Ceramicist & slow coffee rituals. Designing tactile mornings in stone and clay.',
      avatarUrl: '',
      coverUrl: '/src/assets/images/vybe_story_coffee_1796593957764.jpg',
      location: 'Seattle, WA',
      website: '',
      isPrivate: false,
      followersCount: 519,
      followingCount: 98,
      postsCount: 1,
      allowMessagesFrom: 'everyone',
      themePreference: 'light',
      notifyLikes: true,
      notifyComments: true,
      notifyFollows: true,
      notifyMessages: true,
      createdAt: hoursAgo(150),
      updatedAt: hoursAgo(18),
    },
  };

  const posts: VybePost[] = [
    {
      id: 'post_sunset_ridge',
      authorId: 'creator_jay',
      caption:
        'Chasing sunsets & good vibes along the ridge before the city lights wake up. #vybe #sunset #skateculture',
      mediaUrl: '/src/assets/images/vybe_hero_sunset_1796593958389.jpg',
      mediaType: 'image',
      topic: 'Photography',
      location: 'Coastal Ridge',
      visibility: 'public',
      likesCount: 248,
      commentsCount: 2,
      sharesCount: 19,
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
    {
      id: 'post_synth_loft',
      authorId: 'creator_nala',
      caption:
        'Late twilight session on the analog rig. Layering tape echo over Rhodes chords for the weekend drop. #music #synth #vybe',
      mediaUrl: '/src/assets/images/vybe_post_studio_1796593957825.jpg',
      mediaType: 'reel',
      topic: 'Music & Beats',
      location: 'East London Loft',
      visibility: 'public',
      likesCount: 192,
      commentsCount: 1,
      sharesCount: 24,
      createdAt: hoursAgo(4),
      updatedAt: hoursAgo(4),
    },
    {
      id: 'post_night_market',
      authorId: 'creator_kofi',
      caption:
        'Nothing beats night-market ramen, warm lanterns, and laughing with the crew on 35mm film. #streetphotography #community',
      mediaUrl: '/src/assets/images/vybe_post_nightmarket_1796593958380.jpg',
      mediaType: 'image',
      topic: 'Street Culture',
      location: 'Night Market',
      visibility: 'public',
      likesCount: 164,
      commentsCount: 1,
      sharesCount: 11,
      createdAt: hoursAgo(7),
      updatedAt: hoursAgo(7),
    },
    {
      id: 'post_coffee_reel',
      authorId: 'creator_maya',
      caption:
        'Morning pour-over study in natural window light. Slowing down before opening the pottery wheel. #design #rituals',
      mediaUrl: '/src/assets/images/vybe_story_coffee_1796593957764.jpg',
      mediaType: 'reel',
      topic: 'Design & Art',
      location: 'Capitol Hill Studio',
      visibility: 'public',
      likesCount: 138,
      commentsCount: 0,
      sharesCount: 9,
      createdAt: hoursAgo(11),
      updatedAt: hoursAgo(11),
    },
    {
      id: 'post_creative_note',
      authorId: 'creator_jay',
      caption:
        'Question for the VYBE creative community: what track or photo project are you shipping this week? Drop your handle below so we can support each other!',
      mediaUrl: '',
      mediaType: 'text',
      topic: 'Tech & Creators',
      location: 'Global',
      visibility: 'public',
      likesCount: 89,
      commentsCount: 1,
      sharesCount: 7,
      createdAt: hoursAgo(15),
      updatedAt: hoursAgo(15),
    },
  ];

  const comments: VybeComment[] = [
    {
      id: 'cmt_1',
      postId: 'post_sunset_ridge',
      parentId: '',
      authorId: 'creator_nala',
      text: 'The color gradient in that sky is unreal. Need to score a clip over this!',
      createdAt: hoursAgo(1.5),
    },
    {
      id: 'cmt_2',
      postId: 'post_sunset_ridge',
      parentId: 'cmt_1',
      authorId: 'creator_jay',
      text: 'Let’s collab this Friday — sending you the raw clip in DMs.',
      createdAt: hoursAgo(1),
    },
    {
      id: 'cmt_3',
      postId: 'post_synth_loft',
      parentId: '',
      authorId: 'creator_kofi',
      text: 'That studio lighting hits different at dusk.',
      createdAt: hoursAgo(3),
    },
    {
      id: 'cmt_4',
      postId: 'post_night_market',
      parentId: '',
      authorId: 'creator_maya',
      text: 'Pure joy captured on film.',
      createdAt: hoursAgo(5),
    },
    {
      id: 'cmt_5',
      postId: 'post_creative_note',
      parentId: '',
      authorId: 'creator_nala',
      text: 'Shipping a 4-track ambient EP mixed entirely on hardware!',
      createdAt: hoursAgo(12),
    },
  ];

  const stories: VybeStory[] = [
    {
      id: 'story_jay_1',
      authorId: 'creator_jay',
      mediaUrl: '/src/assets/images/vybe_hero_sunset_1796593958389.jpg',
      mediaType: 'image',
      caption: 'Golden hour ridge run',
      createdAt: hoursAgo(3),
      expiresAt: hoursFromNow(21),
    },
    {
      id: 'story_nala_1',
      authorId: 'creator_nala',
      mediaUrl: '/src/assets/images/vybe_post_studio_1796593957825.jpg',
      mediaType: 'image',
      caption: 'Studio check before the live stream',
      createdAt: hoursAgo(2),
      expiresAt: hoursFromNow(22),
    },
    {
      id: 'story_maya_1',
      authorId: 'creator_maya',
      mediaUrl: '/src/assets/images/vybe_story_coffee_1796593957764.jpg',
      mediaType: 'image',
      caption: 'First pour-over of the day',
      createdAt: hoursAgo(1),
      expiresAt: hoursFromNow(23),
    },
  ];

  const topics: VybeCommunityTopic[] = [
    {
      slug: 'photography',
      name: 'Photography',
      description: '35mm film, golden hour portraits, and visual storytelling.',
      membersCount: 18420,
      accentHex: '#00D4FF',
    },
    {
      slug: 'music-beats',
      name: 'Music & Beats',
      description: 'Analog synths, bedroom producers, and live acoustic sessions.',
      membersCount: 14210,
      accentHex: '#6C2EFF',
    },
    {
      slug: 'street-culture',
      name: 'Street Culture',
      description: 'Skate spots, fashion drops, and city nightlife.',
      membersCount: 11890,
      accentHex: '#FF4FD8',
    },
    {
      slug: 'design-art',
      name: 'Design & Art',
      description: 'Ceramics, typography, motion craft, and studio rituals.',
      membersCount: 9640,
      accentHex: '#FF9F1C',
    },
    {
      slug: 'tech-creators',
      name: 'Tech & Creators',
      description: 'Indie builders, creative tooling, and open collaborations.',
      membersCount: 8320,
      accentHex: '#00D4FF',
    },
  ];

  return {
    users,
    posts,
    comments,
    likes: {},
    bookmarks: {},
    follows: [],
    stories,
    conversations: [],
    messages: [],
    notifications: [],
    blocks: {},
    reports: [],
    topics,
    resets: [],
  };
}

function loadDb(): VybeDatabase {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as VybeDatabase;
      return parsed;
    }
  } catch (err) {
    console.error('Failed to read existing VYBE store, reinitializing:', err);
  }
  const initial = makeInitialDb();
  saveDb(initial);
  return initial;
}

function saveDb(db: VybeDatabase): void {
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_PATH);
}

let db = loadDb();

// Live SSE subscribers keyed by uid
const sseClients = new Map<string, Set<Response>>();

function pushSseEvent(uid: string, event: string, payload: unknown): void {
  const clients = sseClients.get(uid);
  if (!clients || clients.size === 0) return;
  const serialized = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    res.write(serialized);
  }
}

function sanitizePublicUser(u: StoredUser): VybeUser {
  return {
    uid: u.uid,
    username: u.username,
    displayName: u.displayName,
    bio: u.bio,
    avatarUrl: u.avatarUrl,
    coverUrl: u.coverUrl,
    location: u.location,
    website: u.website,
    isPrivate: u.isPrivate,
    followersCount: u.followersCount,
    followingCount: u.followingCount,
    postsCount: u.postsCount,
    allowMessagesFrom: u.allowMessagesFrom ?? 'everyone',
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

function sanitizeSelfUser(u: StoredUser): VybeUser {
  return {
    ...sanitizePublicUser(u),
    email: u.email,
    themePreference: u.themePreference ?? 'dark',
    allowMessagesFrom: u.allowMessagesFrom ?? 'everyone',
    notifyLikes: u.notifyLikes ?? true,
    notifyComments: u.notifyComments ?? true,
    notifyFollows: u.notifyFollows ?? true,
    notifyMessages: u.notifyMessages ?? true,
    authProvider: 'local',
  };
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createSessionToken(uid: string): string {
  const exp = Date.now() + 7 * 24 * 3600_000;
  const payload = `${uid}.${exp}`;
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [uid, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!uid || Number.isNaN(exp) || exp < Date.now()) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${uid}.${expStr}`)
    .digest('hex');
  const a = Buffer.from(sig, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return db.users[uid] ? uid : null;
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    result[key] = decodeURIComponent(val);
  }
  return result;
}

function setSessionCookie(res: Response, uid: string): void {
  const token = createSessionToken(uid);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

interface AuthedRequest extends Request {
  userId?: string | null;
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const cookies = parseCookies(req);
  const cookieUid = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  if (cookieUid) {
    req.userId = cookieUid;
    return next();
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerUid = verifySessionToken(authHeader.slice(7).trim());
    req.userId = bearerUid;
    return next();
  }
  req.userId = null;
  next();
}

function requireCsrf(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();
  const customHeader = req.headers['x-requested-with'];
  if (customHeader === 'VYBE-Client') {
    return next();
  }
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        return next();
      }
    } catch {
      // fall through
    }
  }
  res.status(403).json({ error: 'Invalid request origin.' });
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.userId || !db.users[req.userId]) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  next();
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

function isBlockedBetween(uidA: string, uidB: string): boolean {
  const aBlocks = db.blocks[uidA] ?? [];
  const bBlocks = db.blocks[uidB] ?? [];
  return aBlocks.includes(uidB) || bBlocks.includes(uidA);
}

function createNotification(params: {
  recipientId: string;
  actorId: string;
  type: VybeNotification['type'];
  message: string;
  postId?: string;
  conversationId?: string;
}): void {
  if (params.recipientId === params.actorId) return;
  if (isBlockedBetween(params.recipientId, params.actorId)) return;

  const recipient = db.users[params.recipientId];
  if (!recipient) return;
  if (params.type === 'like' && recipient.notifyLikes === false) return;
  if (
    (params.type === 'comment' || params.type === 'reply') &&
    recipient.notifyComments === false
  ) {
    return;
  }
  if (params.type === 'follow' && recipient.notifyFollows === false) return;
  if (params.type === 'message' && recipient.notifyMessages === false) return;

  const notif: VybeNotification = {
    id: makeId('ntf'),
    recipientId: params.recipientId,
    actorId: params.actorId,
    type: params.type,
    postId: params.postId,
    conversationId: params.conversationId,
    message: params.message.slice(0, 240),
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(notif);
  if (db.notifications.length > 500) {
    db.notifications = db.notifications.slice(0, 500);
  }
  pushSseEvent(params.recipientId, 'notification', notif);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '12mb' }));
  app.use(attachUser);

  // Safely serve uploaded media files
  app.get('/uploads/:filename', (req, res) => {
    const rawName = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9_.-]+$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid file name.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Media not found.' });
      return;
    }
    res.sendFile(resolved);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'vybe' });
  });

  // SSE Live Events
  app.get('/api/events', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.userId!;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`event: connected\ndata: ${JSON.stringify({ uid })}\n\n`);

    const set = sseClients.get(uid) ?? new Set<Response>();
    set.add(res);
    sseClients.set(uid, set);

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      set.delete(res);
      if (set.size === 0) sseClients.delete(uid);
    });
  });

  // Auth Routes
  app.post('/api/auth/register', requireCsrf, (req, res) => {
    const displayName = String(req.body?.displayName ?? '').trim();
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!displayName || displayName.length > 60) {
      res.status(400).json({ error: 'Display name is required (max 60 characters).' });
      return;
    }
    const usernameErr = validateUsername(username);
    if (usernameErr) {
      res.status(400).json({ error: usernameErr });
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      res.status(400).json({ error: emailErr });
      return;
    }
    const passwordErr = validatePassword(password);
    if (passwordErr) {
      res.status(400).json({ error: passwordErr });
      return;
    }

    const existingList = Object.values(db.users);
    if (existingList.some((u) => u.username.toLowerCase() === username)) {
      res.status(409).json({ error: 'That username is already taken.' });
      return;
    }
    if (existingList.some((u) => (u.email || '').toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with that email already exists.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const uid = makeId('usr');
    const newUser: StoredUser = {
      uid,
      username,
      displayName,
      email,
      bio: 'New to VYBE — sharing moments and finding my vibe.',
      avatarUrl: '',
      coverUrl: '/src/assets/images/vybe_hero_sunset_1796593958389.jpg',
      location: '',
      website: '',
      isPrivate: false,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      themePreference: 'dark',
      allowMessagesFrom: 'everyone',
      notifyLikes: true,
      notifyComments: true,
      notifyFollows: true,
      notifyMessages: true,
      passwordHash: hashPassword(password),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.users[uid] = newUser;
    createNotification({
      recipientId: uid,
      actorId: 'creator_jay',
      type: 'mention',
      message: 'Welcome to VYBE! Explore creators, share a story, or post your first vibe.',
    });
    saveDb(db);
    setSessionCookie(res, uid);
    res.status(201).json({ user: sanitizeSelfUser(newUser) });
  });

  app.post('/api/auth/login', requireCsrf, (req, res) => {
    const identifier = String(req.body?.identifier ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!identifier || !password) {
      res.status(400).json({ error: 'Email/username and password are required.' });
      return;
    }
    const found = Object.values(db.users).find(
      (u) =>
        (u.email && u.email.toLowerCase() === identifier) ||
        u.username.toLowerCase() === identifier
    );
    if (!found || !found.passwordHash || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials. Please check your details and try again.' });
      return;
    }
    setSessionCookie(res, found.uid);
    res.json({ user: sanitizeSelfUser(found) });
  });

  app.post('/api/auth/logout', requireCsrf, (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req: AuthedRequest, res) => {
    if (!req.userId || !db.users[req.userId]) {
      res.json({ user: null });
      return;
    }
    res.json({ user: sanitizeSelfUser(db.users[req.userId]) });
  });

  app.post('/api/auth/forgot-password', requireCsrf, (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const emailErr = validateEmail(email);
    if (emailErr) {
      res.status(400).json({ error: emailErr });
      return;
    }
    const user = Object.values(db.users).find(
      (u) => u.email && u.email.toLowerCase() === email
    );
    if (!user) {
      res.status(404).json({ error: 'No local VYBE account was found for that email address.' });
      return;
    }
    const rawCode = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(rawCode).digest('hex');
    db.resets = db.resets.filter(
      (r) => r.email !== email && r.expiresAt > Date.now()
    );
    db.resets.push({
      email,
      codeHash,
      expiresAt: Date.now() + 15 * 60_000,
    });
    saveDb(db);
    res.json({
      ok: true,
      deliveryMode: 'preview',
      previewResetCode: rawCode,
      message:
        'SMTP email delivery is not configured in preview mode. Use the one-time verification code shown below within 15 minutes.',
    });
  });

  app.post('/api/auth/reset-password', requireCsrf, (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const code = String(req.body?.code ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? '');

    const passwordErr = validatePassword(newPassword);
    if (passwordErr) {
      res.status(400).json({ error: passwordErr });
      return;
    }

    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const record = db.resets.find(
      (r) => r.email === email && r.codeHash === codeHash && r.expiresAt > Date.now()
    );
    if (!record) {
      res.status(400).json({ error: 'Invalid or expired reset verification code.' });
      return;
    }

    const user = Object.values(db.users).find(
      (u) => u.email && u.email.toLowerCase() === email
    );
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    user.passwordHash = hashPassword(newPassword);
    user.updatedAt = new Date().toISOString();
    db.resets = db.resets.filter((r) => r.email !== email);
    saveDb(db);
    setSessionCookie(res, user.uid);
    res.json({ user: sanitizeSelfUser(user) });
  });

  // Bootstrap all visible data for current session
  app.get('/api/bootstrap', (req: AuthedRequest, res) => {
    const viewerId = req.userId ?? null;
    const blockedIds = viewerId ? db.blocks[viewerId] ?? [] : [];
    const followingIds = viewerId
      ? db.follows
          .filter((f) => f.followerId === viewerId && f.status === 'active')
          .map((f) => f.followingId)
      : [];
    const followerIds = viewerId
      ? db.follows
          .filter((f) => f.followingId === viewerId && f.status === 'active')
          .map((f) => f.followerId)
      : [];
    const pendingFollowTargets = viewerId
      ? db.follows
          .filter((f) => f.followerId === viewerId && f.status === 'pending')
          .map((f) => f.followingId)
      : [];
    const pendingFollowerRequests = viewerId
      ? db.follows.filter((f) => f.followingId === viewerId && f.status === 'pending')
      : [];

    const usersById: Record<string, VybeUser> = {};
    for (const u of Object.values(db.users)) {
      if (viewerId && isBlockedBetween(viewerId, u.uid)) continue;
      usersById[u.uid] =
        viewerId === u.uid ? sanitizeSelfUser(u) : sanitizePublicUser(u);
    }

    const userBookmarks = new Set(viewerId ? db.bookmarks[viewerId] ?? [] : []);
    const visiblePosts = filterVisiblePosts(
      db.posts,
      viewerId,
      followingIds,
      blockedIds,
      usersById
    ).map((p) => ({
      ...p,
      isLiked: viewerId ? (db.likes[p.id] ?? []).includes(viewerId) : false,
      isBookmarked: userBookmarks.has(p.id),
    }));

    const visiblePostIds = new Set(visiblePosts.map((p) => p.id));
    const visibleComments = db.comments.filter(
      (c) =>
        visiblePostIds.has(c.postId) &&
        (!viewerId || !isBlockedBetween(viewerId, c.authorId))
    );

    const activeStories = db.stories.filter(
      (s) =>
        isStoryActive(s) &&
        (!viewerId || !isBlockedBetween(viewerId, s.authorId))
    );

    const userConversations = viewerId
      ? db.conversations
          .filter((c) => c.participantIds.includes(viewerId))
          .map((c) => {
            const convMessages = db.messages.filter((m) => m.conversationId === c.id);
            const unreadCount = convMessages.filter(
              (m) => m.senderId !== viewerId && !m.readBy.includes(viewerId)
            ).length;
            return { ...c, unreadCount };
          })
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      : [];

    const userNotifications = viewerId
      ? db.notifications.filter((n) => n.recipientId === viewerId)
      : [];

    const blockedProfiles = blockedIds
      .map((id) => db.users[id])
      .filter(Boolean)
      .map((u) => sanitizePublicUser(u));

    res.json({
      currentUser: viewerId && db.users[viewerId] ? sanitizeSelfUser(db.users[viewerId]) : null,
      users: Object.values(usersById),
      posts: visiblePosts,
      comments: visibleComments,
      stories: activeStories,
      topics: db.topics,
      followingIds,
      followerIds,
      pendingFollowTargets,
      pendingFollowerRequests,
      blockedIds,
      blockedProfiles,
      bookmarkedPostIds: Array.from(userBookmarks),
      conversations: userConversations,
      notifications: userNotifications,
      follows: viewerId
        ? db.follows.filter(
            (f) => f.followerId === viewerId || f.followingId === viewerId
          )
        : [],
    });
  });

  // Media Upload (safe local storage with MIME & size validation)
  app.post('/api/upload', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const mimeType = String(req.body?.mimeType ?? '');
    const base64Data = String(req.body?.base64 ?? '');
    const extMap: Record<string, string> = {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
    };
    const ext = extMap[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported media format. Upload PNG, JPG, WebP, GIF, MP4, or WebM.' });
      return;
    }
    const cleanB64 = base64Data.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanB64, 'base64');
    if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
      res.status(400).json({ error: 'Media file must be under 8 MB.' });
      return;
    }
    const filename = `${crypto.randomUUID()}.${ext}`;
    const dest = path.resolve(UPLOADS_DIR, filename);
    if (!dest.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(dest, buffer);
    res.status(201).json({
      url: `/uploads/${filename}`,
      mediaType: mimeType.startsWith('video/') ? 'video' : 'image',
    });
  });

  // Update Profile & Settings
  app.patch('/api/users/me', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const user = db.users[req.userId!];
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const body = req.body ?? {};

    if (typeof body.username === 'string') {
      const nextUsername = body.username.trim().toLowerCase();
      const err = validateUsername(nextUsername);
      if (err) {
        res.status(400).json({ error: err });
        return;
      }
      const conflict = Object.values(db.users).some(
        (u) => u.uid !== user.uid && u.username.toLowerCase() === nextUsername
      );
      if (conflict) {
        res.status(409).json({ error: 'That username is already taken.' });
        return;
      }
      user.username = nextUsername;
    }
    if (typeof body.displayName === 'string') {
      const name = body.displayName.trim();
      if (!name || name.length > 60) {
        res.status(400).json({ error: 'Display name must be 1 to 60 characters.' });
        return;
      }
      user.displayName = name;
    }
    if (typeof body.bio === 'string') user.bio = body.bio.trim().slice(0, 300);
    if (typeof body.location === 'string') user.location = body.location.trim().slice(0, 80);
    if (typeof body.website === 'string') {
      const site = body.website.trim().slice(0, 200);
      if (site && !isSafeMediaUrl(site)) {
        res.status(400).json({ error: 'Website URL must use http:// or https://.' });
        return;
      }
      user.website = site;
    }
    if (typeof body.avatarUrl === 'string') {
      if (!isSafeMediaUrl(body.avatarUrl)) {
        res.status(400).json({ error: 'Invalid avatar URL.' });
        return;
      }
      user.avatarUrl = body.avatarUrl.trim();
    }
    if (typeof body.coverUrl === 'string') {
      if (!isSafeMediaUrl(body.coverUrl)) {
        res.status(400).json({ error: 'Invalid cover URL.' });
        return;
      }
      user.coverUrl = body.coverUrl.trim();
    }
    if (typeof body.isPrivate === 'boolean') user.isPrivate = body.isPrivate;
    if (body.themePreference === 'dark' || body.themePreference === 'light') {
      user.themePreference = body.themePreference;
    }
    if (body.allowMessagesFrom === 'everyone' || body.allowMessagesFrom === 'followers') {
      user.allowMessagesFrom = body.allowMessagesFrom;
    }
    if (typeof body.notifyLikes === 'boolean') user.notifyLikes = body.notifyLikes;
    if (typeof body.notifyComments === 'boolean') user.notifyComments = body.notifyComments;
    if (typeof body.notifyFollows === 'boolean') user.notifyFollows = body.notifyFollows;
    if (typeof body.notifyMessages === 'boolean') user.notifyMessages = body.notifyMessages;

    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ user: sanitizeSelfUser(user) });
  });

  // Follow / Unfollow
  app.post('/api/users/:targetUid/follow', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const targetUid = req.params.targetUid;
    if (viewerId === targetUid) {
      res.status(400).json({ error: 'You cannot follow yourself.' });
      return;
    }
    const target = db.users[targetUid];
    const viewer = db.users[viewerId];
    if (!target || !viewer) {
      res.status(404).json({ error: 'Creator not found.' });
      return;
    }
    if (isBlockedBetween(viewerId, targetUid)) {
      res.status(403).json({ error: 'Cannot follow a blocked user.' });
      return;
    }

    const existingIdx = db.follows.findIndex(
      (f) => f.followerId === viewerId && f.followingId === targetUid
    );

    if (existingIdx !== -1) {
      const removed = db.follows[existingIdx];
      db.follows.splice(existingIdx, 1);
      if (removed.status === 'active') {
        target.followersCount = Math.max(0, target.followersCount - 1);
        viewer.followingCount = Math.max(0, viewer.followingCount - 1);
      }
      saveDb(db);
      res.json({ following: false, status: null, followersCount: target.followersCount });
      return;
    }

    const status: VybeFollow['status'] = target.isPrivate ? 'pending' : 'active';
    const follow: VybeFollow = {
      id: `${viewerId}_${targetUid}`,
      followerId: viewerId,
      followingId: targetUid,
      status,
      createdAt: new Date().toISOString(),
    };
    db.follows.push(follow);
    if (status === 'active') {
      target.followersCount += 1;
      viewer.followingCount += 1;
      createNotification({
        recipientId: targetUid,
        actorId: viewerId,
        type: 'follow',
        message: `@${viewer.username} started following you.`,
      });
    } else {
      createNotification({
        recipientId: targetUid,
        actorId: viewerId,
        type: 'follow',
        message: `@${viewer.username} requested to follow your private account.`,
      });
    }
    saveDb(db);
    res.json({
      following: status === 'active',
      status,
      followersCount: target.followersCount,
    });
  });

  // Approve / Decline follow request for private accounts
  app.post('/api/follows/:followId/respond', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const action = req.body?.action;
    const follow = db.follows.find((f) => f.id === req.params.followId);
    if (!follow || follow.followingId !== viewerId) {
      res.status(404).json({ error: 'Follow request not found.' });
      return;
    }
    if (action === 'accept' && follow.status === 'pending') {
      follow.status = 'active';
      const target = db.users[viewerId];
      const follower = db.users[follow.followerId];
      if (target) target.followersCount += 1;
      if (follower) follower.followingCount += 1;
      createNotification({
        recipientId: follow.followerId,
        actorId: viewerId,
        type: 'follow',
        message: `@${target?.username ?? 'creator'} approved your follow request.`,
      });
    } else if (action === 'decline') {
      db.follows = db.follows.filter((f) => f.id !== follow.id);
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // Followers & Following Lists
  app.get('/api/users/:uid/connections', (req: AuthedRequest, res) => {
    const target = db.users[req.params.uid];
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const viewerId = req.userId ?? null;
    if (viewerId && isBlockedBetween(viewerId, target.uid)) {
      res.status(403).json({ error: 'Unavailable.' });
      return;
    }
    const isFollowing = viewerId
      ? db.follows.some(
          (f) => f.followerId === viewerId && f.followingId === target.uid && f.status === 'active'
        )
      : false;
    if (target.isPrivate && viewerId !== target.uid && !isFollowing) {
      res.status(403).json({ error: 'This account is private.' });
      return;
    }

    const followerIds = db.follows
      .filter((f) => f.followingId === target.uid && f.status === 'active')
      .map((f) => f.followerId);
    const followingIds = db.follows
      .filter((f) => f.followerId === target.uid && f.status === 'active')
      .map((f) => f.followingId);

    res.json({
      followers: followerIds.map((id) => db.users[id]).filter(Boolean).map(sanitizePublicUser),
      following: followingIds.map((id) => db.users[id]).filter(Boolean).map(sanitizePublicUser),
    });
  });

  // Block / Unblock
  app.post('/api/users/:targetUid/block', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const targetUid = req.params.targetUid;
    if (viewerId === targetUid) {
      res.status(400).json({ error: 'You cannot block yourself.' });
      return;
    }
    if (!db.users[targetUid]) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const list = db.blocks[viewerId] ?? [];
    const idx = list.indexOf(targetUid);
    let blocked = false;
    if (idx !== -1) {
      list.splice(idx, 1);
      blocked = false;
    } else {
      list.push(targetUid);
      blocked = true;
      // Remove any follows in either direction
      db.follows = db.follows.filter((f) => {
        const match =
          (f.followerId === viewerId && f.followingId === targetUid) ||
          (f.followerId === targetUid && f.followingId === viewerId);
        if (match && f.status === 'active') {
          if (db.users[f.followingId]) {
            db.users[f.followingId].followersCount = Math.max(0, db.users[f.followingId].followersCount - 1);
          }
          if (db.users[f.followerId]) {
            db.users[f.followerId].followingCount = Math.max(0, db.users[f.followerId].followingCount - 1);
          }
        }
        return !match;
      });
    }
    db.blocks[viewerId] = list;
    saveDb(db);
    res.json({ blocked });
  });

  // Create Post
  app.post('/api/posts', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const author = db.users[viewerId];
    const caption = String(req.body?.caption ?? '').trim();
    const mediaUrl = String(req.body?.mediaUrl ?? '').trim();
    const mediaType = req.body?.mediaType;
    const topic = String(req.body?.topic ?? 'General').trim().slice(0, 40) || 'General';
    const location = String(req.body?.location ?? '').trim().slice(0, 80);
    const visibility = req.body?.visibility === 'followers' ? 'followers' : 'public';

    if (!caption && !mediaUrl) {
      res.status(400).json({ error: 'Add a caption or attach a photo/video before posting.' });
      return;
    }
    if (caption.length > 2000) {
      res.status(400).json({ error: 'Caption cannot exceed 2,000 characters.' });
      return;
    }
    if (!isSafeMediaUrl(mediaUrl)) {
      res.status(400).json({ error: 'Invalid media URL.' });
      return;
    }
    const validTypes = ['text', 'image', 'video', 'reel'];
    const resolvedType = validTypes.includes(mediaType) ? mediaType : mediaUrl ? 'image' : 'text';

    const nowIso = new Date().toISOString();
    const post: VybePost = {
      id: makeId('pst'),
      authorId: viewerId,
      caption,
      mediaUrl,
      mediaType: resolvedType,
      topic,
      location,
      visibility,
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.posts.unshift(post);
    if (author) author.postsCount += 1;

    // Mention notifications
    const mentionedUsernames = extractMentions(caption);
    for (const uname of mentionedUsernames) {
      const targetUser = Object.values(db.users).find(
        (u) => u.username.toLowerCase() === uname
      );
      if (targetUser) {
        createNotification({
          recipientId: targetUser.uid,
          actorId: viewerId,
          type: 'mention',
          postId: post.id,
          message: `@${author.username} mentioned you in a post.`,
        });
      }
    }

    saveDb(db);
    res.status(201).json({ post: { ...post, isLiked: false, isBookmarked: false } });
  });

  // Delete Post (strict owner check)
  app.delete('/api/posts/:postId', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const idx = db.posts.findIndex((p) => p.id === req.params.postId);
    if (idx === -1) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (db.posts[idx].authorId !== viewerId) {
      res.status(403).json({ error: 'You can only delete your own posts.' });
      return;
    }
    const [removed] = db.posts.splice(idx, 1);
    db.comments = db.comments.filter((c) => c.postId !== removed.id);
    delete db.likes[removed.id];
    if (db.users[viewerId]) {
      db.users[viewerId].postsCount = Math.max(0, db.users[viewerId].postsCount - 1);
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // Like / Unlike Post
  app.post('/api/posts/:postId/like', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const post = db.posts.find((p) => p.id === req.params.postId);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (isBlockedBetween(viewerId, post.authorId)) {
      res.status(403).json({ error: 'Unavailable.' });
      return;
    }
    const list = db.likes[post.id] ?? [];
    const idx = list.indexOf(viewerId);
    let isLiked = false;
    if (idx !== -1) {
      list.splice(idx, 1);
      post.likesCount = Math.max(0, post.likesCount - 1);
      isLiked = false;
    } else {
      list.push(viewerId);
      post.likesCount += 1;
      isLiked = true;
      const actor = db.users[viewerId];
      createNotification({
        recipientId: post.authorId,
        actorId: viewerId,
        type: 'like',
        postId: post.id,
        message: `@${actor?.username ?? 'someone'} liked your post.`,
      });
    }
    db.likes[post.id] = list;
    saveDb(db);
    res.json({ isLiked, likesCount: post.likesCount });
  });

  // Bookmark / Unbookmark
  app.post('/api/posts/:postId/bookmark', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const post = db.posts.find((p) => p.id === req.params.postId);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const list = db.bookmarks[viewerId] ?? [];
    const idx = list.indexOf(post.id);
    let isBookmarked = false;
    if (idx !== -1) {
      list.splice(idx, 1);
      isBookmarked = false;
    } else {
      list.unshift(post.id);
      isBookmarked = true;
    }
    db.bookmarks[viewerId] = list;
    saveDb(db);
    res.json({ isBookmarked });
  });

  // Share Post
  app.post('/api/posts/:postId/share', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const post = db.posts.find((p) => p.id === req.params.postId);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    post.sharesCount += 1;
    saveDb(db);
    res.json({ sharesCount: post.sharesCount });
  });

  // Comment / Reply
  app.post('/api/posts/:postId/comments', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const post = db.posts.find((p) => p.id === req.params.postId);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (isBlockedBetween(viewerId, post.authorId)) {
      res.status(403).json({ error: 'Unavailable.' });
      return;
    }
    const text = String(req.body?.text ?? '').trim();
    const parentId = String(req.body?.parentId ?? '').trim();
    if (!text || text.length > 600) {
      res.status(400).json({ error: 'Comment must be between 1 and 600 characters.' });
      return;
    }

    const comment: VybeComment = {
      id: makeId('cmt'),
      postId: post.id,
      parentId,
      authorId: viewerId,
      text,
      createdAt: new Date().toISOString(),
    };
    db.comments.push(comment);
    post.commentsCount += 1;

    const actor = db.users[viewerId];
    if (parentId) {
      const parentComment = db.comments.find((c) => c.id === parentId);
      if (parentComment) {
        createNotification({
          recipientId: parentComment.authorId,
          actorId: viewerId,
          type: 'reply',
          postId: post.id,
          message: `@${actor?.username ?? 'someone'} replied to your comment.`,
        });
      }
    } else {
      createNotification({
        recipientId: post.authorId,
        actorId: viewerId,
        type: 'comment',
        postId: post.id,
        message: `@${actor?.username ?? 'someone'} commented on your post.`,
      });
    }

    saveDb(db);
    res.status(201).json({ comment, commentsCount: post.commentsCount });
  });

  // Stories
  app.post('/api/stories', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const mediaUrl = String(req.body?.mediaUrl ?? '').trim();
    const mediaType = req.body?.mediaType === 'video' ? 'video' : 'image';
    const caption = String(req.body?.caption ?? '').trim().slice(0, 200);

    if (!mediaUrl || !isSafeMediaUrl(mediaUrl)) {
      res.status(400).json({ error: 'A valid photo or video is required for your story.' });
      return;
    }

    const now = Date.now();
    const story: VybeStory = {
      id: makeId('sty'),
      authorId: viewerId,
      mediaUrl,
      mediaType,
      caption,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 24 * 3600_000).toISOString(),
    };
    db.stories.unshift(story);
    saveDb(db);
    res.status(201).json({ story });
  });

  app.delete('/api/stories/:storyId', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const idx = db.stories.findIndex((s) => s.id === req.params.storyId);
    if (idx === -1) {
      res.status(404).json({ error: 'Story not found.' });
      return;
    }
    if (db.stories[idx].authorId !== viewerId) {
      res.status(403).json({ error: 'You can only delete your own story.' });
      return;
    }
    db.stories.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });

  // Direct Messaging
  app.post('/api/conversations', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const recipientId = String(req.body?.recipientId ?? '').trim();
    const target = db.users[recipientId];
    if (!target) {
      res.status(404).json({ error: 'Recipient not found.' });
      return;
    }

    const isFollowRelation = db.follows.some(
      (f) =>
        f.status === 'active' &&
        ((f.followerId === viewerId && f.followingId === recipientId) ||
          (f.followerId === recipientId && f.followingId === viewerId))
    );
    const check = canSendMessageToUser(
      target,
      viewerId,
      isFollowRelation,
      isBlockedBetween(viewerId, recipientId)
    );
    if (!check.allowed) {
      res.status(403).json({ error: check.reason });
      return;
    }

    const sortedIds = [viewerId, recipientId].sort();
    let existingConv = db.conversations.find(
      (c) =>
        c.participantIds.length === 2 &&
        c.participantIds[0] === sortedIds[0] &&
        c.participantIds[1] === sortedIds[1]
    );
    if (!existingConv) {
      const nowIso = new Date().toISOString();
      existingConv = {
        id: makeId('cnv'),
        participantIds: sortedIds,
        lastMessageText: '',
        lastSenderId: '',
        unreadCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.conversations.unshift(existingConv);
      saveDb(db);
    }
    res.json({ conversation: existingConv });
  });

  app.get('/api/conversations/:conversationId/messages', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const conv = db.conversations.find((c) => c.id === req.params.conversationId);
    if (!conv || !conv.participantIds.includes(viewerId)) {
      res.status(403).json({ error: 'You do not have access to this conversation.' });
      return;
    }
    let changed = false;
    const msgs = db.messages
      .filter((m) => m.conversationId === conv.id)
      .map((m) => {
        if (!m.readBy.includes(viewerId)) {
          m.readBy.push(viewerId);
          changed = true;
        }
        return m;
      });
    if (changed) saveDb(db);
    res.json({ messages: msgs });
  });

  app.post('/api/conversations/:conversationId/messages', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const conv = db.conversations.find((c) => c.id === req.params.conversationId);
    if (!conv || !conv.participantIds.includes(viewerId)) {
      res.status(403).json({ error: 'You do not have access to this conversation.' });
      return;
    }
    const otherId = conv.participantIds.find((id) => id !== viewerId)!;
    if (isBlockedBetween(viewerId, otherId)) {
      res.status(403).json({ error: 'Messaging is unavailable with blocked accounts.' });
      return;
    }

    const text = String(req.body?.text ?? '').trim();
    const mediaUrl = String(req.body?.mediaUrl ?? '').trim();
    const mediaType =
      req.body?.mediaType === 'image' || req.body?.mediaType === 'video'
        ? req.body.mediaType
        : 'none';

    if (!text && !mediaUrl) {
      res.status(400).json({ error: 'Enter a message or attach media.' });
      return;
    }
    if (text.length > 2000 || !isSafeMediaUrl(mediaUrl)) {
      res.status(400).json({ error: 'Invalid message content.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const msg: VybeMessage = {
      id: makeId('msg'),
      conversationId: conv.id,
      senderId: viewerId,
      text,
      mediaUrl,
      mediaType,
      readBy: [viewerId],
      createdAt: nowIso,
    };

    db.messages.push(msg);
    conv.lastMessageText = text || (mediaType === 'video' ? 'Sent a video' : 'Sent an image');
    conv.lastSenderId = viewerId;
    conv.updatedAt = nowIso;

    const sender = db.users[viewerId];
    createNotification({
      recipientId: otherId,
      actorId: viewerId,
      type: 'message',
      conversationId: conv.id,
      message: `@${sender?.username ?? 'someone'} sent you a message: "${conv.lastMessageText.slice(0, 80)}"`,
    });

    pushSseEvent(otherId, 'message', msg);
    saveDb(db);
    res.status(201).json({ message: msg, conversation: conv });
  });

  // Notifications
  app.post('/api/notifications/read-all', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    for (const n of db.notifications) {
      if (n.recipientId === viewerId) n.isRead = true;
    }
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/notifications/:id/read', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const notif = db.notifications.find(
      (n) => n.id === req.params.id && n.recipientId === viewerId
    );
    if (notif) {
      notif.isRead = true;
      saveDb(db);
    }
    res.json({ ok: true });
  });

  // Moderation Reports
  app.post('/api/reports', requireCsrf, requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const targetType = req.body?.targetType;
    const targetId = String(req.body?.targetId ?? '').trim();
    const reason = String(req.body?.reason ?? '').trim();
    const details = String(req.body?.details ?? '').trim().slice(0, 500);

    if (!['post', 'user', 'comment'].includes(targetType) || !targetId || !reason) {
      res.status(400).json({ error: 'Report target and reason are required.' });
      return;
    }

    const report: VybeReport = {
      id: makeId('rpt'),
      reporterId: viewerId,
      targetType,
      targetId,
      reason: reason.slice(0, 100),
      details,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    };
    db.reports.unshift(report);
    saveDb(db);
    res.status(201).json({ report });
  });

  // Mount Vite in dev, or serve dist in prod
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VYBE server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VYBE server:', err);
  process.exit(1);
});
