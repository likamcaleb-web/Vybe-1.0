import React, { useEffect, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Trash2,
  Clock,
} from 'lucide-react';
import type { StoryGroup } from '../utils/vybeLogic';
import { formatRelativeTime } from '../utils/vybeLogic';
import { Avatar } from './Avatar';

interface StoryViewerModalProps {
  groups: StoryGroup[];
  initialGroupIndex: number;
  currentUserId: string | null;
  onClose: () => void;
  onDeleteStory: (storyId: string) => Promise<void>;
  onOpenProfile: (uid: string) => void;
}

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({
  groups,
  initialGroupIndex,
  currentUserId,
  onClose,
  onDeleteStory,
  onOpenProfile,
}) => {
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [storyIdx, setStoryIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const currentGroup = groups[groupIdx];
  const currentStory = currentGroup?.stories[storyIdx];

  useEffect(() => {
    setProgress(0);
  }, [groupIdx, storyIdx]);

  const goNext = () => {
    if (!currentGroup) {
      onClose();
      return;
    }
    if (storyIdx < currentGroup.stories.length - 1) {
      setStoryIdx((s) => s + 1);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((g) => g + 1);
      setStoryIdx(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (storyIdx > 0) {
      setStoryIdx((s) => s - 1);
    } else if (groupIdx > 0) {
      const prevGroup = groups[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setStoryIdx(Math.max(0, prevGroup.stories.length - 1));
    }
  };

  useEffect(() => {
    if (paused || !currentStory) return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          goNext();
          return 0;
        }
        return prev + 2;
      });
    }, 100);
    return () => clearInterval(timer);
  });

  if (!currentGroup || !currentStory) return null;

  const expiresHours = Math.max(
    1,
    Math.ceil((new Date(currentStory.expiresAt).getTime() - Date.now()) / 3600_000)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Story by ${currentGroup.author.displayName}`}
    >
      <div className="relative w-full max-w-sm h-[82vh] max-h-[720px] rounded-3xl overflow-hidden bg-[#14141D] border border-white/10 flex flex-col">
        {/* Top Progress Bars */}
        <div className="absolute top-0 inset-x-0 z-20 p-3.5 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
          <div className="flex gap-1.5 mb-3">
            {currentGroup.stories.map((st, idx) => {
              const fill =
                idx < storyIdx ? 100 : idx === storyIdx ? progress : 0;
              return (
                <div
                  key={st.id}
                  className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden"
                >
                  <div
                    className="h-full bg-white transition-all duration-100"
                    style={{ width: `${fill}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProfile(currentGroup.author.uid);
              }}
              className="flex items-center gap-2.5 text-left min-w-0"
            >
              <Avatar
                src={currentGroup.author.avatarUrl}
                name={currentGroup.author.displayName}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {currentGroup.author.username}
                </p>
                <p className="text-[11px] text-white/75 flex items-center gap-1.5">
                  <span>{formatRelativeTime(currentStory.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {expiresHours}h left
                  </span>
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play story' : 'Pause story'}
                className="w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60"
              >
                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              {currentUserId === currentGroup.author.uid && (
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteStory(currentStory.id);
                    onClose();
                  }}
                  aria-label="Delete story"
                  className="w-9 h-9 rounded-full bg-black/40 text-rose-300 flex items-center justify-center hover:bg-black/60"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close story viewer"
                className="w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Media Content */}
        <div className="flex-1 relative bg-black flex items-center justify-center">
          {currentStory.mediaType === 'video' ? (
            <video
              src={currentStory.mediaUrl}
              autoPlay
              playsInline
              muted
              loop
              className="w-full h-full object-cover"
            />
          ) : (
            <img
              src={currentStory.mediaUrl}
              alt={currentStory.caption || 'Story update'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}

          {/* Left / Right Nav Controls */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous story"
            className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/65"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next story"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/65"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {currentStory.caption && (
          <div className="absolute bottom-0 inset-x-0 p-5 bg-gradient-to-t from-black/85 via-black/45 to-transparent">
            <p className="text-sm text-white leading-relaxed">
              {currentStory.caption}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
