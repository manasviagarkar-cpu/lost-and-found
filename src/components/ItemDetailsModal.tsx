import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Flag,
  Heart,
  Mail,
  MapPin,
  Phone,
  Share2,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { addCommentApi } from '../lib/api';
import { findPossibleMatches } from '../lib/matching';
import { buildMailtoUrl, formatDisplayDate, formatRelativeTime } from '../lib/validation';
import { Item } from '../types';
import { ItemPhoto } from './ItemPhoto';

interface ItemDetailsModalProps {
  item: Item;
  allItems: Item[];
  studentId: string;
  focusComment?: boolean;
  liking: boolean;
  onClose: () => void;
  onSelectItem: (item: Item) => void;
  onLike: (item: Item) => void;
  onShare: (item: Item) => void;
  onOpenNotify: (item: Item) => void;
  onOpenResolve: (item: Item) => void;
  onConfirmReport: (item: Item) => void;
  onZoomPhoto: (src: string, alt: string) => void;
  onCommentAdded: () => void;
}

export function ItemDetailsModal({
  item,
  allItems,
  studentId,
  focusComment = false,
  liking,
  onClose,
  onSelectItem,
  onLike,
  onShare,
  onOpenNotify,
  onOpenResolve,
  onConfirmReport,
  onZoomPhoto,
  onCommentAdded,
}: ItemDetailsModalProps) {
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);
  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commentSending, setCommentSending] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (focusComment && commentInputRef.current) {
      window.setTimeout(() => {
        commentInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        commentInputRef.current?.focus();
      }, 150);
    }
  }, [focusComment, item.id]);

  const possibleMatches = useMemo(() => findPossibleMatches(item, allItems), [item, allItems]);

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (commentSending) return;
    setCommentError('');

    if (!commentName.trim() || !commentText.trim()) {
      setCommentError('Enter both your name and comment.');
      return;
    }

    setCommentSending(true);
    try {
      const res = await addCommentApi(
        studentId,
        item.id,
        commentName.trim(),
        commentText.trim()
      );
      if (!res.ok) {
        setCommentError(res.error || 'Could not post comment.');
        return;
      }
      setCommentText('');
      onCommentAdded();
    } finally {
      setCommentSending(false);
    }
  };

  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';
  const mailtoUrl = buildMailtoUrl(item.email, `Campus Lost & Found: ${item.title}`);

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1D2939]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="details-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-modal w-full sm:max-w-[680px] rounded-t-3xl sm:rounded-3xl shadow-2xl animate-sheet-in flex flex-col max-h-[94dvh] overflow-hidden">
        {/* Top bar */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-4 pb-3 border-b border-[#E7ECF2] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold text-white shrink-0 ${
                isLost ? 'bg-[#375772]' : 'bg-[#C4563D]'
              }`}
            >
              {isLost ? 'Lost' : 'Found'}
            </span>
            {isReturned && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#257A5B] text-white inline-flex items-center gap-1 shrink-0">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                Returned
              </span>
            )}
            <span className="text-xs text-[#526071] truncate">{item.category}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close item details"
            className="-mr-2 min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center text-[#526071] hover:bg-[#ECEFF4] transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1">
          <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full bg-[#ECEFF4]">
            <ItemPhoto
              src={item.photo}
              alt={item.title}
              category={item.category}
              type={item.type}
              className="w-full h-full"
              iconSize={48}
              onClick={item.photo ? () => onZoomPhoto(item.photo, item.title) : undefined}
            />
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Title & meta */}
            <div>
              <div className="flex items-start justify-between gap-3">
                <h2
                  id="details-modal-title"
                  className="text-xl sm:text-[22px] font-semibold text-[#1D2939] leading-snug break-words"
                >
                  {item.title}
                </h2>
                <button
                  type="button"
                  disabled={liking}
                  onClick={() => onLike(item)}
                  aria-label={item.liked ? 'Unlike item' : 'Like item'}
                  aria-pressed={item.liked}
                  className={`min-h-[44px] min-w-[52px] px-3 rounded-2xl flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors shrink-0 disabled:opacity-50 ${
                    item.liked
                      ? 'bg-[#FDF0EC] text-[#B84C32]'
                      : 'bg-[#F2F4F8] text-[#526071] hover:text-[#1D2939]'
                  }`}
                >
                  <Heart
                    className="w-4 h-4"
                    fill={item.liked ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">{item.likes}</span>
                </button>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[#526071]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#687586] shrink-0" aria-hidden="true" />
                  {item.location}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="w-4 h-4 text-[#687586] shrink-0" aria-hidden="true" />
                  {formatDisplayDate(item.date)}
                </span>
                <span className="text-xs text-[#687586] tabular-nums">
                  Posted {formatRelativeTime(item.createdAt || item.date)}
                </span>
              </div>

              <p className="mt-3.5 text-sm text-[#1D2939] leading-relaxed whitespace-pre-wrap break-words">
                {item.description}
              </p>
            </div>

            {/* Found custody */}
            {!isLost && (
              <div className="rounded-2xl bg-[#FDF6F4] border border-[#F2D8D0] p-4 flex items-start gap-3">
                <Building2 className="w-5 h-5 text-[#B84C32] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0 text-sm">
                  <p className="font-semibold text-[#1D2939]">
                    {item.holding === 'submitted' ? 'Submitted to campus office' : 'With finder'}
                  </p>
                  {item.holding === 'submitted' ? (
                    <p className="mt-0.5 text-[#526071] break-words">
                      {[item.place, item.department].filter(Boolean).join(' · ') ||
                        'Contact poster for pickup details'}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-[#526071]">
                      Reach out to the finder below to coordinate pickup.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Poster contact info (never displays studentId) */}
            <div className="rounded-2xl bg-[#F5F6F9] p-4 space-y-2">
              <p className="text-xs font-semibold text-[#526071]">Posted by</p>
              <div className="space-y-1.5 text-sm text-[#1D2939]">
                <div className="flex items-center gap-2 min-w-0">
                  <User className="w-4 h-4 text-[#4A6E8C] shrink-0" aria-hidden="true" />
                  <span className="font-medium break-words">{item.name || 'Student'}</span>
                </div>
                {item.email && (
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-4 h-4 text-[#4A6E8C] shrink-0" aria-hidden="true" />
                    <a
                      href={mailtoUrl}
                      className="text-[#375772] hover:underline break-all"
                    >
                      {item.email}
                    </a>
                  </div>
                )}
                {item.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#4A6E8C] shrink-0" aria-hidden="true" />
                    <a
                      href={`tel:${item.phone}`}
                      className="text-[#375772] hover:underline tabular-nums"
                    >
                      {item.phone}
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {mailtoUrl && (
                <a
                  href={mailtoUrl}
                  className="min-h-[44px] px-4 rounded-xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Email
                </a>
              )}
              <button
                type="button"
                onClick={() => onOpenNotify(item)}
                className="min-h-[44px] px-4 rounded-xl bg-[#EBF1F6] hover:bg-[#DDE7F0] text-[#375772] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                Notify
              </button>
              <button
                type="button"
                onClick={() => onShare(item)}
                className="min-h-[44px] px-4 rounded-xl bg-[#F0F2F6] hover:bg-[#E4E8EF] text-[#1D2939] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Share
              </button>
              {!isReturned && (
                <button
                  type="button"
                  onClick={() => onOpenResolve(item)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#E8F4EF] hover:bg-[#D5ECE2] text-[#1D5F47] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Mark as returned
                </button>
              )}
              <button
                type="button"
                onClick={() => onConfirmReport(item)}
                className="min-h-[44px] px-4 rounded-xl bg-[#FDF0EC] hover:bg-[#F9E3DC] text-[#B84C32] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
                Report post
              </button>
            </div>

            {/* Possible matches */}
            {possibleMatches.length > 0 && (
              <section className="pt-4 border-t border-[#E7ECF2]">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-[#C4563D]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#1D2939]">Possible matches</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {possibleMatches.map(({ item: match }) => (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => onSelectItem(match)}
                      className="text-left rounded-2xl bg-[#F5F6F9] hover:bg-[#EBF1F6] p-2.5 flex sm:flex-col gap-3 sm:gap-2 transition-colors items-center sm:items-stretch"
                    >
                      <ItemPhoto
                        src={match.photo}
                        alt={match.title}
                        category={match.category}
                        type={match.type}
                        className="w-16 h-16 sm:w-full sm:h-24 rounded-xl shrink-0"
                        iconSize={22}
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#526071]">
                          {match.type === 'found' ? 'Found' : 'Lost'} &middot; {match.location}
                        </p>
                        <p className="mt-0.5 text-sm font-medium text-[#1D2939] line-clamp-2 leading-snug">
                          {match.title}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Comments */}
            <section className="pt-4 border-t border-[#E7ECF2] space-y-4">
              <h3 className="text-sm font-semibold text-[#1D2939] tabular-nums">
                Comments ({item.comments.length})
              </h3>

              {item.comments.length === 0 ? (
                <p className="text-sm text-[#687586]">
                  No comments yet. Leave a note if you have seen this item.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {item.comments.map((comment) => (
                    <li
                      key={comment.id}
                      className="rounded-2xl bg-[#F5F6F9] px-3.5 py-2.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1D2939] break-words">
                          {comment.name}
                        </span>
                        <span className="text-[11px] text-[#687586] whitespace-nowrap shrink-0 tabular-nums">
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-[#334155] leading-relaxed whitespace-pre-wrap break-words">
                        {comment.text}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleCommentSubmit} noValidate className="space-y-2.5 pt-1">
                <input
                  type="text"
                  value={commentName}
                  onChange={(e) => {
                    setCommentName(e.target.value);
                    if (commentError) setCommentError('');
                  }}
                  maxLength={80}
                  placeholder="Your name"
                  disabled={commentSending}
                  aria-label="Your name"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
                />
                <textarea
                  ref={commentInputRef}
                  rows={2}
                  value={commentText}
                  onChange={(e) => {
                    setCommentText(e.target.value);
                    if (commentError) setCommentError('');
                  }}
                  maxLength={500}
                  placeholder="Write a helpful comment..."
                  disabled={commentSending}
                  aria-label="Comment text"
                  className="w-full p-3.5 rounded-xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none resize-none disabled:opacity-60"
                />
                {commentError && (
                  <p role="alert" className="text-xs font-medium text-[#9C3A24]">
                    {commentError}
                  </p>
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={commentSending}
                    className="min-h-[44px] px-5 rounded-xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    {commentSending ? 'Posting...' : 'Post comment'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
