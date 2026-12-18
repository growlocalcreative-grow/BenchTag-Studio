import React, { useEffect, useState } from 'react';
import { Hammer } from 'lucide-react';
import { getLocalThumbnailUrl, isLocalThumbnailPath } from '../services/imageStorage';

interface ImageWithFallbackProps {
  src?: string;
  storagePath?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  storagePath,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);
  const [localUrl, setLocalUrl] = useState('');

  useEffect(() => {
    setFailed(false);
  }, [src, storagePath]);

  useEffect(() => {
    let cancelled = false;
    if ((!src || failed) && isLocalThumbnailPath(storagePath)) {
      void getLocalThumbnailUrl(storagePath as string).then((url) => {
        if (!cancelled) {
          setLocalUrl(url);
        }
      });
    } else {
      setLocalUrl('');
    }
    return () => {
      cancelled = true;
    };
  }, [src, storagePath, failed]);

  const effectiveSrc = !failed && src ? src : localUrl;

  if (!effectiveSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-stone-100 text-stone-500 ${className}`}
      >
        <Hammer className="h-6 w-6 text-stone-400" />
        <span className="px-3 text-center text-xs font-medium text-stone-500">
          {fallbackTitle || 'Woodworking Piece'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={effectiveSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!failed && src) {
          setFailed(true);
        } else {
          setLocalUrl('');
        }
      }}
      className={className}
    />
  );
};
