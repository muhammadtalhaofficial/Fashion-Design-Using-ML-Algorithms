import { useState } from 'react';

interface StudioImageProps {
  src: string;
  alt: string;
  title: string;
  subtitle?: string;
  className?: string;
  onClick?: () => void;
}

export function StudioImage({
  src,
  alt,
  title,
  subtitle,
  className = '',
  onClick,
}: StudioImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        onClick={onClick}
        className={`flex flex-col items-center justify-center bg-zinc-100 border border-zinc-200 p-6 text-center select-none ${className}`}
      >
        <svg
          viewBox="0 0 80 88"
          className="w-16 h-16 text-zinc-400 mb-3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M28 14c4-6 20-6 24 0l16 14-8 14-8-6v40H28V36l-8 6-8-14 16-14Z" />
          <path d="M40 16v60" strokeDasharray="3 3" />
        </svg>
        <span className="font-display text-sm font-semibold text-zinc-800">{title}</span>
        {subtitle && (
          <span className="font-mono text-xs text-zinc-500 mt-1">{subtitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      onClick={onClick}
      className={className}
    />
  );
}
