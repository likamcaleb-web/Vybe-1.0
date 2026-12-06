import React, { useState } from 'react';
import {
  Heart,
  MessageCircle,
  UserPlus,
  AtSign,
  Mail,
  CheckCheck,
} from 'lucide-react';
import type { VybeNotification, VybeUser } from '../types';
import { formatRelativeTime } from '../utils/vybeLogic';
import { Avatar } from './Avatar';

interface NotificationsViewProps {
  currentUser: VybeUser | null;
  notifications: VybeNotification[];
  usersById: Record<string, VybeUser>;
  onMarkAllRead: () => void;
  onNotificationClick: (notif: VybeNotification) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  currentUser,
  notifications,
  usersById,
  onMarkAllRead,
  onNotificationClick,
  onOpenAuth,
}) => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  if (!currentUser) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-10 text-center space-y-4">
        <h1 className="text-xl font-display font-bold">Notifications</h1>
        <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA] max-w-md mx-auto">
          Sign in to receive real-time alerts for new followers, likes, comments, replies, mentions, and messages.
        </p>
        <button
          type="button"
          onClick={() => onOpenAuth('login')}
          className="px-5 py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold"
        >
          Sign In
        </button>
      </div>
    );
  }

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const renderIcon = (type: VybeNotification['type']) => {
    switch (type) {
      case 'like':
        return <Heart className="w-4 h-4 text-[#FF4FD8]" />;
      case 'comment':
      case 'reply':
        return <MessageCircle className="w-4 h-4 text-[#00D4FF]" />;
      case 'follow':
        return <UserPlus className="w-4 h-4 text-[#6C2EFF]" />;
      case 'message':
        return <Mail className="w-4 h-4 text-[#FF9F1C]" />;
      default:
        return <AtSign className="w-4 h-4 text-[#00D4FF]" />;
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold">Notifications</h1>
          <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
            Activity across your posts, followers, and direct messages
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex gap-1 p-1 rounded-xl bg-[#EBEEF8] dark:bg-[#14141D] border border-black/8 dark:border-white/8">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                filter === 'all'
                  ? 'bg-white dark:bg-[#1A1A24] text-[#0A0A0F] dark:text-[#F5F7FF]'
                  : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                filter === 'unread'
                  ? 'bg-white dark:bg-[#1A1A24] text-[#0A0A0F] dark:text-[#F5F7FF]'
                  : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
              }`}
            >
              Unread
            </button>
          </div>

          {notifications.some((n) => !n.isRead) && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 divide-y divide-black/6 dark:divide-white/6 overflow-hidden">
        {visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
            {filter === 'unread' ? 'You are all caught up.' : 'No notifications yet.'}
          </div>
        ) : (
          visible.map((notif) => {
            const actor = usersById[notif.actorId];
            return (
              <button
                key={notif.id}
                type="button"
                onClick={() => onNotificationClick(notif)}
                className={`w-full flex items-center gap-3.5 px-4 sm:px-5 py-4 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${
                  !notif.isRead ? 'bg-[#6C2EFF]/6 dark:bg-[#6C2EFF]/10' : ''
                }`}
              >
                <div className="relative shrink-0">
                  <Avatar
                    src={actor?.avatarUrl}
                    name={actor?.displayName || 'VYBE'}
                    size="md"
                  />
                  <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 flex items-center justify-center">
                    {renderIcon(notif.type)}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#0A0A0F] dark:text-[#F5F7FF]">
                    {notif.message}
                  </p>
                  <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] mt-0.5">
                    {formatRelativeTime(notif.createdAt)}
                  </p>
                </div>

                {!notif.isRead && (
                  <span className="text-[11px] font-semibold text-[#6C2EFF] dark:text-[#00D4FF] shrink-0">
                    New
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
