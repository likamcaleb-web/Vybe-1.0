import React, { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  hasStoryRing?: boolean;
  className?: string;
}

const GRADIENTS = [
  'from-[#6C2EFF] to-[#FF4FD8]',
  'from-[#00D4FF] to-[#6C2EFF]',
  'from-[#FF4FD8] to-[#FF9F1C]',
  'from-[#00D4FF] to-[#FF4FD8]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'V';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function pickGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  hasStoryRing = false,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'xs'
      ? 'w-7 h-7 text-[10px]'
      : size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
      ? 'w-14 h-14 text-base'
      : size === 'xl'
      ? 'w-24 h-24 text-2xl'
      : 'w-11 h-11 text-sm';

  const inner =
    src && !failed ? (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover rounded-full"
      />
    ) : (
      <div
        className={`w-full h-full rounded-full bg-gradient-to-br ${pickGradient(
          name
        )} flex items-center justify-center font-display font-semibold text-white`}
      >
        {getInitials(name)}
      </div>
    );

  if (hasStoryRing) {
    return (
      <div
        className={`vybe-story-ring p-[2.5px] rounded-full shrink-0 ${dims} ${className}`}
      >
        <div className="w-full h-full rounded-full p-[2px] bg-[#F5F7FF] dark:bg-[#0A0A0F]">
          {inner}
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-full overflow-hidden shrink-0 ${dims} ${className}`}>
      {inner}
    </div>
  );
};
