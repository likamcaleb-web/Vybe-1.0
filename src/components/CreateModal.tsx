import React, { useState } from 'react';
import { X, Image as ImageIcon, Film, Upload, Sparkles } from 'lucide-react';
import { uploadMediaFile } from '../services/vybeApi';
import type { MediaType, VisibilityType } from '../types';
import { isSafeMediaUrl } from '../utils/vybeLogic';

interface CreateModalProps {
  isOpen: boolean;
  initialMode?: 'post' | 'reel' | 'story';
  onClose: () => void;
  onCreatePost: (payload: {
    caption: string;
    mediaUrl: string;
    mediaType: MediaType;
    topic: string;
    location: string;
    visibility: VisibilityType;
  }) => Promise<void>;
  onCreateStory: (payload: {
    mediaUrl: string;
    mediaType: 'image' | 'video';
    caption: string;
  }) => Promise<void>;
}

const TOPICS = [
  'Photography',
  'Music & Beats',
  'Street Culture',
  'Design & Art',
  'Tech & Creators',
  'General',
];

export const CreateModal: React.FC<CreateModalProps> = ({
  isOpen,
  initialMode = 'post',
  onClose,
  onCreatePost,
  onCreateStory,
}) => {
  const [mode, setMode] = useState<'post' | 'reel' | 'story'>(initialMode);
  const [caption, setCaption] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaKind, setMediaKind] = useState<'image' | 'video'>('image');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [location, setLocation] = useState('');
  const [visibility, setVisibility] = useState<VisibilityType>('public');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleUpload = async (file: File) => {
    setError('');
    setUploading(true);
    try {
      const res = await uploadMediaFile(file);
      setMediaUrl(res.url);
      setMediaKind(res.mediaType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mediaUrl.trim() && !isSafeMediaUrl(mediaUrl.trim())) {
      setError('Please provide a valid http:// or https:// media URL or upload a file.');
      return;
    }

    if (mode === 'story') {
      if (!mediaUrl.trim()) {
        setError('Stories require a photo or video.');
        return;
      }
      setSubmitting(true);
      try {
        await onCreateStory({
          mediaUrl: mediaUrl.trim(),
          mediaType: mediaKind,
          caption: caption.trim(),
        });
        setCaption('');
        setMediaUrl('');
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to publish story.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!caption.trim() && !mediaUrl.trim()) {
      setError('Add a caption or attach a photo/video.');
      return;
    }

    const resolvedMediaType: MediaType =
      mode === 'reel'
        ? 'reel'
        : mediaUrl.trim()
        ? mediaKind
        : 'text';

    setSubmitting(true);
    try {
      await onCreatePost({
        caption: caption.trim(),
        mediaUrl: mediaUrl.trim(),
        mediaType: resolvedMediaType,
        topic,
        location: location.trim(),
        visibility,
      });
      setCaption('');
      setMediaUrl('');
      setLocation('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 p-6 shadow-2xl my-8">
        <div className="flex items-center justify-between mb-5">
          <h2 id="create-modal-title" className="text-lg font-display font-bold">
            Create on VYBE
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-1 p-1 rounded-xl bg-[#EBEEF8] dark:bg-[#1A1A24] mb-5">
          <button
            type="button"
            onClick={() => setMode('post')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              mode === 'post'
                ? 'bg-white dark:bg-[#14141D] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" /> Post
          </button>
          <button
            type="button"
            onClick={() => setMode('reel')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              mode === 'reel'
                ? 'bg-white dark:bg-[#14141D] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
            }`}
          >
            <Film className="w-3.5 h-3.5" /> Short Reel
          </button>
          <button
            type="button"
            onClick={() => setMode('story')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              mode === 'story'
                ? 'bg-white dark:bg-[#14141D] text-[#0A0A0F] dark:text-[#F5F7FF] shadow-sm'
                : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> 24h Story
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-500">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="create-caption"
              className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1.5"
            >
              {mode === 'story' ? 'Story caption (optional)' : 'Caption'}
            </label>
            <textarea
              id="create-caption"
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={mode === 'story' ? 200 : 2000}
              placeholder="Share what you're creating, add #hashtags or @mentions..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#6C2EFF]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA]">
                Photo or video
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/15 dark:border-white/15 bg-[#F5F7FF] dark:bg-[#1A1A24] text-xs font-medium cursor-pointer hover:border-[#6C2EFF]">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload file'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUpload(file);
                  }}
                />
              </label>
            </div>

            <input
              type="text"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="Or paste an image/video URL (https://...)"
              aria-label="Media URL"
              className="w-full px-3.5 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-xs sm:text-sm"
            />

            {mediaUrl && isSafeMediaUrl(mediaUrl) && (
              <div className="rounded-xl overflow-hidden max-h-48 bg-black border border-black/10 dark:border-white/10">
                {mediaKind === 'video' ? (
                  <video src={mediaUrl} controls className="w-full max-h-48 object-cover" />
                ) : (
                  <img
                    src={mediaUrl}
                    alt="Upload preview"
                    referrerPolicy="no-referrer"
                    className="w-full max-h-48 object-cover"
                  />
                )}
              </div>
            )}
          </div>

          {mode !== 'story' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="create-topic"
                  className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
                >
                  Topic
                </label>
                <select
                  id="create-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-xs"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="create-location"
                  className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
                >
                  Location
                </label>
                <input
                  id="create-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City or studio"
                  maxLength={80}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="create-visibility"
                  className="block text-xs font-medium text-[#5A5F7A] dark:text-[#9CA1BA] mb-1"
                >
                  Audience
                </label>
                <select
                  id="create-visibility"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as VisibilityType)}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/10 dark:border-white/10 text-xs"
                >
                  <option value="public">Public</option>
                  <option value="followers">Followers only</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-black/15 dark:border-white/15 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="px-5 py-2 rounded-xl vybe-gradient-bg text-white text-sm font-semibold disabled:opacity-60"
            >
              {submitting
                ? 'Publishing...'
                : mode === 'story'
                ? 'Share Story'
                : mode === 'reel'
                ? 'Publish Reel'
                : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
