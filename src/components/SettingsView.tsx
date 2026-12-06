import React, { useState } from 'react';
import {
  Sun,
  Moon,
  Lock,
  Shield,
  Bell,
  LogOut,
  UserCheck,
} from 'lucide-react';
import type { VybeUser } from '../types';
import { updateMyProfile } from '../services/vybeApi';
import { Avatar } from './Avatar';

interface SettingsViewProps {
  currentUser: VybeUser | null;
  blockedProfiles: VybeUser[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onUserUpdated: (user: VybeUser) => void;
  onUnblockUser: (uid: string) => void;
  onLogout: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentUser,
  blockedProfiles,
  theme,
  onToggleTheme,
  onUserUpdated,
  onUnblockUser,
  onLogout,
  onOpenAuth,
}) => {
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const updateSetting = async (patch: Partial<VybeUser>, label: string) => {
    if (!currentUser) return;
    setSaving(true);
    setStatusMsg('');
    try {
      const { user } = await updateMyProfile(patch);
      onUserUpdated(user);
      setStatusMsg(`${label} saved.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to save setting.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-display font-bold">Settings & Privacy</h1>
        <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
          Manage appearance, privacy controls, blocked accounts, and notifications
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-[#00D4FF]/10 border border-[#00D4FF]/30 px-4 py-2.5 text-xs font-medium">
          {statusMsg}
        </div>
      )}

      {/* Appearance */}
      <section className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-5 space-y-4">
        <h2 className="text-sm font-display font-bold flex items-center gap-2">
          {theme === 'dark' ? (
            <Moon className="w-4 h-4 text-[#6C2EFF]" />
          ) : (
            <Sun className="w-4 h-4 text-[#FF9F1C]" />
          )}
          Appearance
        </h2>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Theme mode</p>
            <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
              Switch between VYBE Deep Dark and Daylight modes
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-4 py-2 rounded-xl border border-black/15 dark:border-white/15 bg-[#F5F7FF] dark:bg-[#1A1A24] text-xs font-semibold min-h-[40px]"
          >
            {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>
      </section>

      {!currentUser ? (
        <section className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-6 text-center space-y-3">
          <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
            Sign in to configure account privacy, messaging permissions, and notifications.
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="px-5 py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold"
          >
            Sign In
          </button>
        </section>
      ) : (
        <>
          {/* Privacy & Safety */}
          <section className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-5 space-y-4">
            <h2 className="text-sm font-display font-bold flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#00D4FF]" />
              Privacy & Messaging
            </h2>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium">Private account</p>
                <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
                  Approve follow requests before people can see your posts
                </p>
              </div>
              <input
                type="checkbox"
                disabled={saving}
                checked={currentUser.isPrivate}
                onChange={(e) =>
                  updateSetting({ isPrivate: e.target.checked }, 'Privacy preference')
                }
                className="w-5 h-5 accent-[#6C2EFF]"
              />
            </label>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-black/6 dark:border-white/6">
              <div>
                <p className="text-sm font-medium">Who can message you</p>
                <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
                  Control who can start direct message conversations
                </p>
              </div>
              <select
                aria-label="Who can message you"
                disabled={saving}
                value={currentUser.allowMessagesFrom || 'everyone'}
                onChange={(e) =>
                  updateSetting(
                    {
                      allowMessagesFrom: e.target.value as 'everyone' | 'followers',
                    },
                    'Messaging preference'
                  )
                }
                className="px-3 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-xs font-medium"
              >
                <option value="everyone">Everyone</option>
                <option value="followers">Followers only</option>
              </select>
            </div>
          </section>

          {/* Notification Preferences */}
          <section className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-5 space-y-3.5">
            <h2 className="text-sm font-display font-bold flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#FF4FD8]" />
              Notification Preferences
            </h2>
            {(
              [
                { key: 'notifyFollows', label: 'New followers & requests' },
                { key: 'notifyLikes', label: 'Likes on your posts' },
                { key: 'notifyComments', label: 'Comments and replies' },
                { key: 'notifyMessages', label: 'Direct messages' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 cursor-pointer"
              >
                <span className="text-sm">{item.label}</span>
                <input
                  type="checkbox"
                  disabled={saving}
                  checked={currentUser[item.key] !== false}
                  onChange={(e) =>
                    updateSetting(
                      { [item.key]: e.target.checked },
                      item.label
                    )
                  }
                  className="w-5 h-5 accent-[#6C2EFF]"
                />
              </label>
            ))}
          </section>

          {/* Blocked Accounts */}
          <section className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-5 space-y-3.5">
            <h2 className="text-sm font-display font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#FF9F1C]" />
              Blocked Accounts ({blockedProfiles.length})
            </h2>
            {blockedProfiles.length === 0 ? (
              <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
                You have not blocked any accounts.
              </p>
            ) : (
              <div className="divide-y divide-black/6 dark:divide-white/6">
                {blockedProfiles.map((u) => (
                  <div
                    key={u.uid}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={u.avatarUrl} name={u.displayName} size="xs" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {u.displayName}
                        </p>
                        <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] truncate">
                          @{u.username}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUnblockUser(u.uid)}
                      className="px-3 py-1.5 rounded-lg border border-black/15 dark:border-white/15 text-xs font-medium inline-flex items-center gap-1"
                    >
                      <UserCheck className="w-3.5 h-3.5" /> Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Session & Sign Out */}
          <section className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">
                Signed in as @{currentUser.username}
              </p>
              <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA]">
                {currentUser.email || 'Account connected'} ·{' '}
                {currentUser.authProvider === 'firebase'
                  ? 'Firebase Cloud Auth'
                  : 'VYBE Server Session'}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 rounded-xl border border-rose-500/30 text-rose-500 text-xs font-semibold hover:bg-rose-500/10 inline-flex items-center gap-1.5 min-h-[40px]"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </section>
        </>
      )}
    </div>
  );
};
