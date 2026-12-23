import { Heart, MapPin, MessageCircle, Share2, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { formatRelativeTime } from '../lib/validation';
import { Item } from '../types';
import { ItemPhoto } from './ItemPhoto';

interface FeedCardProps {
  item: Item;
  liking: boolean;
  onLike: (item: Item) => void;
  onComment: (item: Item) => void;
  onShare: (item: Item) => void;
  onDetails: (item: Item) => void;
}

export function FeedCard({
  item,
  liking,
  onLike,
  onComment,
  onShare,
  onDetails,
}: FeedCardProps) {
  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';

  return (
    <article className="card-surface card-surface-hover overflow-hidden flex flex-col h-full">
      <button
        type="button"
        onClick={() => onDetails(item)}
        className="relative block w-full aspect-[4/3] overflow-hidden text-left bg-[#ECEFF4] focus-visible:outline-offset-[-2px] group"
        aria-label={`View details for ${item.title}`}
      >
        <ItemPhoto
          src={item.photo}
          alt={item.title}
          category={item.category}
          type={item.type}
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          iconSize={40}
        />

        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/35 to-transparent pointer-events-none" />

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide text-white shadow-sm ${
              isLost ? 'bg-[#375772]' : 'bg-[#C4563D]'
            }`}
          >
            {isLost ? 'Lost' : 'Found'}
          </span>
          {isReturned && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#257A5B] text-white shadow-sm inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              Returned
            </span>
          )}
        </div>
      </button>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex-1 min-w-0">
          <h3 className="text-[16px] font-semibold text-[#1D2939] leading-snug line-clamp-2 break-words">
            {item.title}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#526071]">
            <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#687586]" aria-hidden="true" />
              <span className="truncate">{item.location}</span>
            </span>
            <span aria-hidden="true" className="text-[#9AA5B1]">
              &middot;
            </span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {formatRelativeTime(item.createdAt || item.date)}
            </span>
          </div>
        </div>

        <div className="mt-3.5 pt-3 border-t border-[#EEF1F5] grid grid-cols-4 gap-1">
          <button
            type="button"
            disabled={liking}
            onClick={() => onLike(item)}
            aria-label={item.liked ? `Unlike ${item.title}` : `Like ${item.title}`}
            aria-pressed={item.liked}
            className={`min-h-[44px] rounded-xl flex items-center justify-center gap-1 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
              item.liked
                ? 'bg-[#FDF0EC] text-[#B84C32]'
                : 'text-[#526071] hover:bg-[#F2F4F8] hover:text-[#1D2939]'
            }`}
          >
            <Heart
              className="w-4 h-4 shrink-0"
              fill={item.liked ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span className="tabular-nums">{item.likes > 0 ? item.likes : 'Like'}</span>
          </button>

          <button
            type="button"
            onClick={() => onComment(item)}
            aria-label={`Comment on ${item.title}`}
            className="min-h-[44px] rounded-xl flex items-center justify-center gap-1 text-xs font-medium text-[#526071] hover:bg-[#F2F4F8] hover:text-[#1D2939] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              {item.comments.length > 0 ? item.comments.length : 'Reply'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onShare(item)}
            aria-label={`Share ${item.title}`}
            className="min-h-[44px] rounded-xl flex items-center justify-center gap-1 text-xs font-medium text-[#526071] hover:bg-[#F2F4F8] hover:text-[#1D2939] transition-colors whitespace-nowrap"
          >
            <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            type="button"
            onClick={() => onDetails(item)}
            aria-label={`Open details for ${item.title}`}
            className={`min-h-[44px] rounded-xl flex items-center justify-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              isLost
                ? 'bg-[#EBF1F6] text-[#375772] hover:bg-[#DDE7F0]'
                : 'bg-[#FDF0EC] text-[#B84C32] hover:bg-[#F9E3DC]'
            }`}
          >
            <span>Details</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 hidden sm:inline" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
