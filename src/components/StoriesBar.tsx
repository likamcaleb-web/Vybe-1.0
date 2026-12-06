import React from 'react';
import { Plus } from 'lucide-react';
import type { StoryGroup } from '../utils/vybeLogic';
import type { VybeUser } from '../types';
import { Avatar } from './Avatar';

interface StoriesBarProps {
  storyGroups: StoryGroup[];
  currentUser: VybeUser | null;
  onOpenStoryGroup: (groupIndex: number) => void;
  onCreateStory: () => void;
}

export const StoriesBar: React.FC<StoriesBarProps> = ({
  storyGroups,
  currentUser,
  onOpenStoryGroup,
  onCreateStory,
}) => {
  return (
    <section
      aria-label="Stories"
      className="rounded-2xl bg-white dark:bg-[#14141D] border border-black/8 dark:border-white/8 p-4"
    >
      <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={onCreateStory}
          className="flex flex-col items-center gap-1.5 shrink-0 group min-w-[68px]"
        >
          <div className="relative">
            <Avatar
              src={currentUser?.avatarUrl}
              name={currentUser?.displayName || 'Your Story'}
              size="lg"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full vybe-gradient-bg text-white flex items-center justify-center ring-2 ring-white dark:ring-[#14141D]">
              <Plus className="w-3.5 h-3.5" />
            </span>
          </div>
          <span className="text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] group-hover:text-[#0A0A0F] dark:group-hover:text-[#F5F7FF] truncate max-w-[72px]">
            Your Story
          </span>
        </button>

        {storyGroups.map((group, idx) => (
          <button
            key={group.author.uid}
            type="button"
            onClick={() => onOpenStoryGroup(idx)}
            className="flex flex-col items-center gap-1.5 shrink-0 group min-w-[68px]"
          >
            <Avatar
              src={group.author.avatarUrl}
              name={group.author.displayName}
              size="lg"
              hasStoryRing
            />
            <span className="text-xs font-medium text-[#0A0A0F] dark:text-[#F5F7FF] truncate max-w-[72px]">
              {group.author.username}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
