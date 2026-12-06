import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  deleteDoc,
  onSnapshot,
  increment,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  VybeComment,
  VybeNotification,
  VybePost,
  VybeUser,
} from '../types';

function makeSafeUsername(rawName: string, uid: string): string {
  const base = rawName
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 20);
  if (base.length >= 3) return base;
  return `vybe_${uid.slice(0, 6).toLowerCase()}`;
}

export async function syncFirebaseUserProfile(
  fbUser: User
): Promise<VybeUser> {
  const publicPath = `users_public/${fbUser.uid}`;
  const privatePath = `users_private/${fbUser.uid}`;

  try {
    const publicSnap = await getDoc(doc(db, 'users_public', fbUser.uid));
    const privateSnap = await getDoc(doc(db, 'users_private', fbUser.uid));

    if (!publicSnap.exists()) {
      const username = makeSafeUsername(
        fbUser.displayName || fbUser.email?.split('@')[0] || 'creator',
        fbUser.uid
      );
      const displayName = (fbUser.displayName || username).slice(0, 60);
      await setDoc(doc(db, 'users_public', fbUser.uid), {
        uid: fbUser.uid,
        username,
        displayName,
        bio: 'Creating on VYBE with Cloud Sync.',
        avatarUrl: fbUser.photoURL || '',
        coverUrl: '/src/assets/images/vybe_hero_sunset_1796593958389.jpg',
        location: '',
        website: '',
        isPrivate: false,
        followersCount: 0,
        followingCount: 0,
        postsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (!privateSnap.exists()) {
      await setDoc(doc(db, 'users_private', fbUser.uid), {
        uid: fbUser.uid,
        email: fbUser.email || '',
        themePreference: 'dark',
        allowMessagesFrom: 'everyone',
        notifyLikes: true,
        notifyComments: true,
        notifyFollows: true,
        notifyMessages: true,
        updatedAt: serverTimestamp(),
      });
    }

    const freshPublic = await getDoc(doc(db, 'users_public', fbUser.uid));
    const freshPrivate = await getDoc(doc(db, 'users_private', fbUser.uid));
    const pub = freshPublic.data() || {};
    const priv = freshPrivate.data() || {};

    return {
      uid: fbUser.uid,
      username: String(pub.username || 'creator'),
      displayName: String(pub.displayName || fbUser.displayName || 'Creator'),
      bio: String(pub.bio || ''),
      avatarUrl: String(pub.avatarUrl || fbUser.photoURL || ''),
      coverUrl: String(pub.coverUrl || ''),
      location: String(pub.location || ''),
      website: String(pub.website || ''),
      isPrivate: Boolean(pub.isPrivate),
      followersCount: Number(pub.followersCount || 0),
      followingCount: Number(pub.followingCount || 0),
      postsCount: Number(pub.postsCount || 0),
      email: String(priv.email || fbUser.email || ''),
      themePreference: priv.themePreference === 'light' ? 'light' : 'dark',
      allowMessagesFrom:
        priv.allowMessagesFrom === 'followers' ? 'followers' : 'everyone',
      notifyLikes: priv.notifyLikes !== false,
      notifyComments: priv.notifyComments !== false,
      notifyFollows: priv.notifyFollows !== false,
      notifyMessages: priv.notifyMessages !== false,
      authProvider: 'firebase',
      createdAt: pub.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      updatedAt: pub.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${publicPath} | ${privatePath}`);
  }
}

export async function fetchPublicFirestorePosts(): Promise<VybePost[]> {
  const path = 'posts';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        authorId: String(data.authorId),
        caption: String(data.caption || ''),
        mediaUrl: String(data.mediaUrl || ''),
        mediaType: (data.mediaType || 'text') as VybePost['mediaType'],
        topic: String(data.topic || 'General'),
        location: String(data.location || ''),
        visibility: (data.visibility || 'public') as VybePost['visibility'],
        likesCount: Number(data.likesCount || 0),
        commentsCount: Number(data.commentsCount || 0),
        sharesCount: Number(data.sharesCount || 0),
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFirestorePost(
  uid: string,
  payload: {
    caption: string;
    mediaUrl: string;
    mediaType: VybePost['mediaType'];
    topic: string;
    location: string;
    visibility: VybePost['visibility'];
  }
): Promise<VybePost> {
  const postId = `pst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `posts/${postId}`;
  try {
    await setDoc(doc(db, 'posts', postId), {
      id: postId,
      authorId: uid,
      caption: payload.caption.slice(0, 2000),
      mediaUrl: payload.mediaUrl.slice(0, 2048),
      mediaType: payload.mediaType,
      topic: payload.topic.slice(0, 40),
      location: payload.location.slice(0, 80),
      visibility: payload.visibility,
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users_public', uid), {
      postsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    const nowIso = new Date().toISOString();
    return {
      id: postId,
      authorId: uid,
      caption: payload.caption,
      mediaUrl: payload.mediaUrl,
      mediaType: payload.mediaType,
      topic: payload.topic,
      location: payload.location,
      visibility: payload.visibility,
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleFirestoreLike(
  postId: string,
  uid: string,
  currentlyLiked: boolean
): Promise<boolean> {
  const likePath = `posts/${postId}/likes/${uid}`;
  try {
    if (currentlyLiked) {
      await deleteDoc(doc(db, 'posts', postId, 'likes', uid));
      await updateDoc(doc(db, 'posts', postId), {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      return false;
    } else {
      await setDoc(doc(db, 'posts', postId, 'likes', uid), {
        userId: uid,
        postId,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'posts', postId), {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, likePath);
  }
}

export async function addFirestoreComment(
  postId: string,
  uid: string,
  text: string,
  parentId = ''
): Promise<VybeComment> {
  const commentId = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `posts/${postId}/comments/${commentId}`;
  try {
    await setDoc(doc(db, 'posts', postId, 'comments', commentId), {
      id: commentId,
      postId,
      parentId,
      authorId: uid,
      text: text.slice(0, 600),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'posts', postId), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    return {
      id: commentId,
      postId,
      parentId,
      authorId: uid,
      text,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeFirestoreNotifications(
  uid: string,
  onData: (items: VybeNotification[]) => void
): () => void {
  const path = 'notifications';
  const q = query(
    collection(db, path),
    where('recipientId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: VybeNotification[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          recipientId: String(data.recipientId),
          actorId: String(data.actorId),
          type: (data.type || 'mention') as VybeNotification['type'],
          postId: data.postId ? String(data.postId) : undefined,
          conversationId: data.conversationId ? String(data.conversationId) : undefined,
          message: String(data.message || ''),
          isRead: Boolean(data.isRead),
          createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
