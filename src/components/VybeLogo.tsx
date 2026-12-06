import React from 'react';

interface VybeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

export const VybeLogo: React.FC<VybeLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const gradId = `vybeMarkGrad-${uid}`;
  const sheenId = `vybeInnerSheen-${uid}`;

  const iconDims =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D4FF" />
            <stop offset="38%" stopColor="#6C2EFF" />
            <stop offset="72%" stopColor="#FF4FD8" />
            <stop offset="100%" stopColor="#FF9F1C" />
          </linearGradient>
          <linearGradient id={sheenId} x1="18" y1="14" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M11.5 14.5C9.4 10.6 12.2 6 16.6 6H19.4C22.4 6 25.1 7.7 26.4 10.4L32 21.8L37.6 10.4C38.9 7.7 41.6 6 44.6 6H47.4C51.8 6 54.6 10.6 52.5 14.5L36.8 50.6C34.8 55.2 29.2 55.2 27.2 50.6L11.5 14.5Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M27.2 21.5L38.2 27.8C39.6 28.6 39.6 30.6 38.2 31.4L27.2 37.7C25.8 38.5 24 37.5 24 35.9V23.3C24 21.7 25.8 20.7 27.2 21.5Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <path
          d="M11.5 14.5C9.4 10.6 12.2 6 16.6 6H19.4C22.4 6 25.1 7.7 26.4 10.4L32 21.8"
          stroke={`url(#${sheenId})`}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-display font-bold tracking-wider text-[#0A0A0F] dark:text-[#F5F7FF] whitespace-nowrap ${textSize}`}
          >
            VYBE
          </span>
          {showTagline && (
            <span className="text-[10px] font-medium tracking-[0.22em] text-[#5A5F7A] dark:text-[#9CA1BA] mt-1 whitespace-nowrap">
              FIND YOUR <span className="vybe-gradient-text font-semibold">VIBE.</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
};
