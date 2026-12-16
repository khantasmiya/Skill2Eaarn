import { useState } from 'react';
import { Layers } from 'lucide-react';

interface MediaFrameProps {
  src?: string;
  alt: string;
  fallbackTitle?: string;
  className?: string;
  aspectClass?: string;
}

export function MediaFrame({
  src,
  alt,
  fallbackTitle,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: MediaFrameProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-zinc-900 via-[#151320] to-zinc-950 border border-zinc-800/80 flex flex-col items-center justify-center p-6 text-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 2px 2px, rgba(167,139,250,0.35) 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />
        <Layers className="w-7 h-7 text-violet-400/80 mb-2.5 relative z-10" aria-hidden="true" />
        <span className="text-xs font-medium text-zinc-300 max-w-[200px] truncate relative z-10">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-zinc-900 ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
