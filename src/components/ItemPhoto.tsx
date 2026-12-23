import { useEffect, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  CreditCard,
  KeyRound,
  Package,
  Shirt,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { ItemType } from '../types';

interface ItemPhotoProps {
  src: string;
  alt: string;
  category: string;
  type: ItemType;
  className?: string;
  imgClassName?: string;
  iconSize?: number;
  onClick?: () => void;
}

function getCategoryIcon(category: string) {
  switch (category.toLowerCase()) {
    case 'electronics':
      return Smartphone;
    case 'id card':
      return CreditCard;
    case 'keys':
      return KeyRound;
    case 'wallet':
      return Wallet;
    case 'books':
      return BookOpen;
    case 'clothing':
      return Shirt;
    case 'bag':
      return Briefcase;
    default:
      return Package;
  }
}

export function ItemPhoto({
  src,
  alt,
  category,
  type,
  className = '',
  imgClassName = 'object-cover',
  iconSize = 36,
  onClick,
}: ItemPhotoProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  const Icon = getCategoryIcon(category);
  const showFallback = !src || failed;

  const placeholderBg =
    type === 'found'
      ? 'bg-gradient-to-br from-[#FDF0EC] to-[#F7DDD4] text-[#B84C32]'
      : 'bg-gradient-to-br from-[#EBF1F6] to-[#DAE5EE] text-[#375772]';

  const content = showFallback ? (
    <div
      className={`w-full h-full flex flex-col items-center justify-center gap-2 ${placeholderBg}`}
      role="img"
      aria-label={`${alt} (${category} placeholder)`}
    >
      <Icon style={{ width: iconSize, height: iconSize }} strokeWidth={1.6} aria-hidden="true" />
      {iconSize >= 28 && (
        <span className="text-[11px] font-medium opacity-80 px-2 text-center truncate max-w-full">
          {category || 'No photo'}
        </span>
      )}
    </div>
  ) : (
    <div className="relative w-full h-full bg-[#ECEFF4] overflow-hidden">
      {!loaded && <div className="absolute inset-0 skeleton-pulse" aria-hidden="true" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`w-full h-full ${imgClassName} transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );

  if (onClick && !showFallback) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`block w-full h-full overflow-hidden text-left focus-visible:outline-offset-[-2px] ${className}`}
        aria-label={`Zoom photo for ${alt}`}
      >
        {content}
      </button>
    );
  }

  return <div className={`overflow-hidden ${className}`}>{content}</div>;
}
