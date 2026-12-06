import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Send,
  Image as ImageIcon,
  MessageSquarePlus,
  ArrowLeft,
  X,
} from 'lucide-react';
import type {
  VybeConversation,
  VybeMessage,
  VybeUser,
} from '../types';
import { formatRelativeTime } from '../utils/vybeLogic';
import {
  fetchConversationMessages,
  sendDirectMessage,
  startOrOpenConversation,
  uploadMediaFile,
} from '../services/vybeApi';
import { Avatar } from './Avatar';

interface MessagesViewProps {
  currentUser: VybeUser | null;
  users: VybeUser[];
  usersById: Record<string, VybeUser>;
  conversations: VybeConversation[];
  activeConversationId: string | null;
  onSelectConversation: (convId: string | null) => void;
  onConversationsUpdated: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenProfile: (uid: string) => void;
  liveMessageTick: number;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  currentUser,
  users,
  usersById,
  conversations,
  activeConversationId,
  onSelectConversation,
  onConversationsUpdated,
  onOpenAuth,
  onOpenProfile,
  liveMessageTick,
}) => {
  const [messages, setMessages] = useState<VybeMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [text, setText] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentType, setAttachmentType] = useState<'none' | 'image' | 'video'>('none');
  const [sending, setSending] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  useEffect(() => {
    if (!currentUser || !activeConversationId) {
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingMsgs(true);
    fetchConversationMessages(activeConversationId)
      .then((res) => {
        if (!active) return;
        setMessages(res.messages);
        onConversationsUpdated();
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load messages.');
      })
      .finally(() => {
        if (active) setLoadingMsgs(false);
      });
    return () => {
      active = false;
    };
  }, [activeConversationId, currentUser?.uid, liveMessageTick]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!currentUser) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-10 text-center space-y-4">
        <h1 className="text-xl font-display font-bold">Direct Messages</h1>
        <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA] max-w-md mx-auto">
          Sign in to start private conversations, share photos and clips, and get real-time message updates.
        </p>
        <button
          type="button"
          onClick={() => onOpenAuth('login')}
          className="px-5 py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold"
        >
          Sign In to Message
        </button>
      </div>
    );
  }

  const handleUploadAttachment = async (file: File) => {
    setError('');
    try {
      const res = await uploadMediaFile(file);
      setAttachmentUrl(res.url);
      setAttachmentType(res.mediaType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv) return;
    if (!text.trim() && !attachmentUrl) return;
    setError('');
    setSending(true);
    try {
      const res = await sendDirectMessage(activeConv.id, {
        text: text.trim(),
        mediaUrl: attachmentUrl,
        mediaType: attachmentType,
      });
      setMessages((prev) => [...prev, res.message]);
      setText('');
      setAttachmentUrl('');
      setAttachmentType('none');
      onConversationsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleStartWithUser = async (recipientId: string) => {
    setError('');
    try {
      const { conversation } = await startOrOpenConversation(recipientId);
      setNewChatOpen(false);
      onConversationsUpdated();
      onSelectConversation(conversation.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start conversation.');
    }
  };

  const availableRecipients = users.filter((u) => u.uid !== currentUser.uid);

  return (
    <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px] max-h-[78vh]">
      {/* Conversation List */}
      <div
        className={`md:col-span-5 lg:col-span-4 border-r border-black/8 dark:border-white/8 flex flex-col ${
          activeConv ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-4 py-3.5 border-b border-black/8 dark:border-white/8 flex items-center justify-between">
          <h1 className="text-base font-display font-bold">Messages</h1>
          <button
            type="button"
            onClick={() => setNewChatOpen((v) => !v)}
            aria-label="New conversation"
            className="w-9 h-9 rounded-xl vybe-gradient-bg text-white flex items-center justify-center"
          >
            <MessageSquarePlus className="w-4 h-4" />
          </button>
        </div>

        {newChatOpen && (
          <div className="p-3 border-b border-black/8 dark:border-white/8 bg-[#F5F7FF] dark:bg-[#1A1A24] space-y-2 max-h-60 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#5A5F7A] dark:text-[#9CA1BA]">
                Start a conversation
              </span>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                aria-label="Close new chat picker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {availableRecipients.map((u) => (
              <button
                key={u.uid}
                type="button"
                onClick={() => handleStartWithUser(u.uid)}
                className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-left"
              >
                <Avatar src={u.avatarUrl} name={u.displayName} size="xs" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{u.displayName}</p>
                  <p className="text-[11px] text-[#5A5F7A] dark:text-[#9CA1BA] truncate">
                    @{u.username}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-black/6 dark:divide-white/6">
          {conversations.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium">No conversations yet</p>
              <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
                Tap the new message button above to chat with any creator.
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const otherId =
                conv.participantIds.find((id) => id !== currentUser.uid) ?? '';
              const otherUser = usersById[otherId];
              if (!otherUser) return null;
              const isSelected = conv.id === activeConv?.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#6C2EFF]/10 dark:bg-[#6C2EFF]/20'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <Avatar
                    src={otherUser.avatarUrl}
                    name={otherUser.displayName}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold truncate">
                        {otherUser.displayName}
                      </span>
                      <span className="text-[11px] text-[#5A5F7A] dark:text-[#9CA1BA] shrink-0">
                        {formatRelativeTime(conv.updatedAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] truncate">
                        {conv.lastMessageText || 'Say hello!'}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="font-mono-num text-[11px] font-bold text-[#FF4FD8] shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Active Chat Thread */}
      <div
        className={`md:col-span-7 lg:col-span-8 flex flex-col ${
          activeConv ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activeConv ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <MessageSquarePlus className="w-10 h-10 text-[#6C2EFF]" />
            <h2 className="text-base font-display font-bold">Select a conversation</h2>
            <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA] max-w-xs">
              Pick an existing thread or start a new private message with a creator.
            </p>
          </div>
        ) : (
          <>
            {(() => {
              const otherId =
                activeConv.participantIds.find((id) => id !== currentUser.uid) ?? '';
              const otherUser = usersById[otherId];
              return (
                <div className="px-4 py-3 border-b border-black/8 dark:border-white/8 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectConversation(null)}
                    aria-label="Back to conversations"
                    className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  {otherUser && (
                    <button
                      type="button"
                      onClick={() => onOpenProfile(otherUser.uid)}
                      className="flex items-center gap-2.5 text-left"
                    >
                      <Avatar
                        src={otherUser.avatarUrl}
                        name={otherUser.displayName}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-semibold leading-tight">
                          {otherUser.displayName}
                        </p>
                        <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
                          @{otherUser.username}
                        </p>
                      </div>
                    </button>
                  )}
                </div>
              );
            })()}

            {error && (
              <div className="m-3 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-500">
                {error}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F7FF]/50 dark:bg-[#0A0A0F]/40">
              {loadingMsgs ? (
                <p className="text-xs text-center text-[#5A5F7A] dark:text-[#9CA1BA] py-6">
                  Loading messages...
                </p>
              ) : messages.length === 0 ? (
                <p className="text-xs text-center text-[#5A5F7A] dark:text-[#9CA1BA] py-6">
                  Send the first message to start your conversation.
                </p>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === currentUser.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm space-y-2 ${
                          isMine
                            ? 'vybe-gradient-bg text-white rounded-br-sm'
                            : 'bg-white dark:bg-[#1A1A24] border border-black/8 dark:border-white/8 text-[#0A0A0F] dark:text-[#F5F7FF] rounded-bl-sm'
                        }`}
                      >
                        {msg.mediaUrl && msg.mediaType === 'image' && (
                          <img
                            src={msg.mediaUrl}
                            alt="Message attachment"
                            referrerPolicy="no-referrer"
                            className="rounded-xl max-h-56 object-cover"
                          />
                        )}
                        {msg.mediaUrl && msg.mediaType === 'video' && (
                          <video
                            src={msg.mediaUrl}
                            controls
                            className="rounded-xl max-h-56"
                          />
                        )}
                        {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}
                      </div>
                      <span className="mt-1 text-[10px] text-[#5A5F7A] dark:text-[#9CA1BA]">
                        {formatRelativeTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {attachmentUrl && (
              <div className="px-4 py-2 border-t border-black/8 dark:border-white/8 flex items-center justify-between bg-[#F5F7FF] dark:bg-[#1A1A24] text-xs">
                <span className="truncate">Media attached ({attachmentType})</span>
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentUrl('');
                    setAttachmentType('none');
                  }}
                  className="text-rose-500 font-medium"
                >
                  Remove
                </button>
              </div>
            )}

            <form
              onSubmit={handleSend}
              className="p-3 border-t border-black/8 dark:border-white/8 flex items-center gap-2"
            >
              <label
                aria-label="Attach photo or video"
                className="w-10 h-10 rounded-xl border border-black/10 dark:border-white/10 flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA] hover:text-[#0A0A0F] dark:hover:text-[#F5F7FF] cursor-pointer shrink-0"
              >
                <ImageIcon className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadAttachment(file);
                  }}
                />
              </label>

              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a message..."
                aria-label="Message input"
                maxLength={2000}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
              />

              <button
                type="submit"
                disabled={sending || (!text.trim() && !attachmentUrl)}
                aria-label="Send message"
                className="w-10 h-10 rounded-xl vybe-gradient-bg text-white flex items-center justify-center disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
