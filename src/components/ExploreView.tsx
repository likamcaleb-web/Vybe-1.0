import React, { useMemo, useState } from 'react';
import { Search, UserPlus, UserCheck, Compass, Flame } from 'lucide-react';
import type {
  VybeCommunityTopic,
  VybePost,
  VybeUser,
} from '../types';
import {
  formatCompactCount,
  searchUsersAndPosts,
} from '../utils/vybeLogic';
import { Avatar } from './Avatar';

interface ExploreViewProps {
  users: VybeUser[];
  posts: VybePost[];
  topics: VybeCommunityTopic[];
  currentUserId: string | null;
  followingIds: string[];
  blockedIds: string[];
  onToggleFollow: (uid: string) => void;
  onOpenProfile: (uid: string) => void;
  renderPostCard: (post: VybePost) => React.ReactNode;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  users,
  posts,
  topics,
  currentUserId,
  followingIds,
  blockedIds,
  onToggleFollow,
  onOpenProfile,
  renderPostCard,
}) => {
  const [query, setQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('All');
  const [searchFocused, setSearchFocused] = useState(false);

  const searchResult = useMemo(
    () => searchUsersAndPosts(query, users, posts, blockedIds),
    [query, users, posts, blockedIds]
  );

  const filteredPosts = useMemo(() => {
    const base =
      selectedTopic === 'All'
        ? searchResult.posts
        : searchResult.posts.filter(
            (p) => p.topic.toLowerCase() === selectedTopic.toLowerCase()
          );
    return [...base].sort(
      (a, b) =>
        b.likesCount + b.commentsCount * 2 - (a.likesCount + a.commentsCount * 2)
    );
  }, [searchResult.posts, selectedTopic]);

  const discoverAccounts = useMemo(
    () =>
      searchResult.users
        .filter((u) => u.uid !== currentUserId)
        .slice(0, 8),
    [searchResult.users, currentUserId]
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return searchResult.users.slice(0, 4);
  }, [query, searchResult.users]);

  return (
    <div className="space-y-7">
      {/* Search Bar with Instant Suggestions */}
      <section className="relative">
        <label htmlFor="explore-search" className="sr-only">
          Search creators, posts, or topics
        </label>
        <div className="relative">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[#5A5F7A] dark:text-[#9CA1BA]" />
          <input
            id="explore-search"
            type="search"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, places, hashtags, or vibes..."
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 text-sm text-[#0A0A0F] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
          />
        </div>

        {searchFocused && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden z-20 divide-y divide-black/6 dark:divide-white/6">
            {suggestions.map((u) => (
              <button
                key={u.uid}
                type="button"
                onMouseDown={() => onOpenProfile(u.uid)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-black/5 dark:hover:bg-white/5 text-left"
              >
                <Avatar src={u.avatarUrl} name={u.displayName} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{u.displayName}</p>
                  <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] truncate">
                    @{u.username} · {formatCompactCount(u.followersCount)} followers
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Communities & Topics */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-display font-bold flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#00D4FF]" />
            Communities & Topics
          </h2>
          {selectedTopic !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedTopic('All')}
              className="text-xs font-medium text-[#6C2EFF] dark:text-[#00D4FF] hover:underline"
            >
              Show all topics
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedTopic('All')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedTopic === 'All'
                ? 'vybe-gradient-bg text-white'
                : 'bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 text-[#5A5F7A] dark:text-[#9CA1BA]'
            }`}
          >
            All Vibes
          </button>
          {topics.map((topic) => (
            <button
              key={topic.slug}
              type="button"
              onClick={() => setSelectedTopic(topic.name)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedTopic === topic.name
                  ? 'vybe-gradient-bg text-white'
                  : 'bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 text-[#5A5F7A] dark:text-[#9CA1BA] hover:text-[#0A0A0F] dark:hover:text-[#F5F7FF]'
              }`}
            >
              {topic.name} · {formatCompactCount(topic.membersCount)}
            </button>
          ))}
        </div>
      </section>

      {/* Discover Creators */}
      <section className="space-y-3">
        <h2 className="text-base font-display font-bold">Discover Creators</h2>
        {discoverAccounts.length === 0 ? (
          <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
            No creators matched "{query}".
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {discoverAccounts.map((creator) => {
              const isFollowing = followingIds.includes(creator.uid);
              return (
                <div
                  key={creator.uid}
                  className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-4 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(creator.uid)}
                    className="flex items-center gap-3 min-w-0 text-left"
                  >
                    <Avatar
                      src={creator.avatarUrl}
                      name={creator.displayName}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate hover:underline">
                        {creator.displayName}
                      </p>
                      <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] truncate">
                        @{creator.username} · {formatCompactCount(creator.followersCount)} followers
                      </p>
                      {creator.bio && (
                        <p className="text-xs text-[#5A5F7A] dark:text-[#9CA1BA] truncate mt-0.5">
                          {creator.bio}
                        </p>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFollow(creator.uid)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 min-h-[38px] ${
                      isFollowing
                        ? 'border border-black/15 dark:border-white/15 bg-[#F5F7FF] dark:bg-[#1A1A24]'
                        : 'vybe-gradient-bg text-white'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" /> Follow
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Popular Content */}
      <section className="space-y-4">
        <h2 className="text-base font-display font-bold flex items-center gap-2">
          <Flame className="w-4 h-4 text-[#FF9F1C]" />
          Trending Vibes
        </h2>

        {filteredPosts.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-10 text-center text-sm text-[#5A5F7A] dark:text-[#9CA1BA]">
            No posts found for this filter. Try another topic or search query.
          </div>
        ) : (
          <div className="space-y-5">
            {filteredPosts.map((post) => renderPostCard(post))}
          </div>
        )}
      </section>
    </div>
  );
};
