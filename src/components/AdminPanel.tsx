import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Flag,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
  WifiOff,
  X,
  ZoomIn,
} from 'lucide-react';
import { useVisibilityPoll } from '../hooks/useVisibilityPoll';
import {
  adminDeleteApi,
  adminDeleteCommentApi,
  adminListApi,
  adminStatusApi,
} from '../lib/api';
import { exportItemsToCsv } from '../lib/csv';
import {
  copyToClipboard,
  formatDisplayDate,
  formatRelativeTime,
} from '../lib/validation';
import {
  AdminComment,
  AdminItem,
  ConfirmDialogState,
  ItemStatus,
  POLL_INTERVAL_MS,
  ToastTone,
} from '../types';
import { BrandMark } from './BrandMark';
import { ItemPhoto } from './ItemPhoto';
import { AdminSkeletonList } from './Skeletons';

interface AdminPanelProps {
  adminKey: string;
  initialItems: AdminItem[];
  isOnline: boolean;
  onLogout: () => void;
  onToast: (text: string, tone?: ToastTone) => void;
  onConfirm: (dialog: ConfirmDialogState) => void;
  onZoomPhoto: (src: string, alt: string) => void;
}

type AdminStatFilter = 'all' | 'reported' | 'open' | 'returned' | 'hidden' | 'comments';
type AdminTypeFilter = 'all' | 'lost' | 'found';
type AdminSort = 'reported' | 'newest' | 'oldest' | 'comments';

interface FlattenedComment {
  comment: AdminComment;
  item: AdminItem;
}

export function AdminPanel({
  adminKey,
  initialItems,
  isOnline,
  onLogout,
  onToast,
  onConfirm,
  onZoomPhoto,
}: AdminPanelProps) {
  const requestSeqRef = useRef(0);

  const [items, setItems] = useState<AdminItem[]>(initialItems);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [statFilter, setStatFilter] = useState<AdminStatFilter>('all');
  const [typeFilter, setTypeFilter] = useState<AdminTypeFilter>('all');
  const [sortBy, setSortBy] = useState<AdminSort>('reported');
  const [search, setSearch] = useState('');

  const [updatingStatusIds, setUpdatingStatusIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());

  const fetchAdminItems = useCallback(
    async (options: { silent?: boolean } = {}) => {
      const seq = ++requestSeqRef.current;
      if (!options.silent) setRefreshing(true);

      try {
        const res = await adminListApi(adminKey);
        if (seq !== requestSeqRef.current) return;

        if (!res.ok) {
          if (!options.silent) {
            onToast(res.error || 'Could not refresh admin data.', 'error');
          }
          if (items.length === 0) {
            setLoadError(res.error || 'Could not load items.');
          }
          return;
        }

        setLoadError('');
        setItems(res.items || []);
      } catch {
        // ignore stale/aborted errors
      } finally {
        if (seq === requestSeqRef.current) {
          setRefreshing(false);
          setInitialLoading(false);
        }
      }
    },
    [adminKey, onToast, items.length]
  );

  // 30-second background refresh while visible
  useVisibilityPoll(
    () => {
      if (isOnline) {
        void fetchAdminItems({ silent: true });
      }
    },
    POLL_INTERVAL_MS,
    true
  );

  const stats = useMemo(() => {
    let reported = 0;
    let open = 0;
    let returned = 0;
    let hidden = 0;
    let comments = 0;

    for (const item of items) {
      if (item.flags > 0) reported += 1;
      if (item.status === 'open') open += 1;
      else if (item.status === 'returned') returned += 1;
      else if (item.status === 'hidden') hidden += 1;
      comments += item.comments.length;
    }

    return {
      total: items.length,
      reported,
      open,
      returned,
      hidden,
      comments,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (statFilter === 'reported' && item.flags <= 0) return false;
      if (statFilter === 'open' && item.status !== 'open') return false;
      if (statFilter === 'returned' && item.status !== 'returned') return false;
      if (statFilter === 'hidden' && item.status !== 'hidden') return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (q) {
        const hay = [
          item.title,
          item.description,
          item.category,
          item.location,
          item.name,
          item.email,
          item.phone,
          item.studentId,
          item.place,
          item.department,
          ...item.comments.map((c) => `${c.name} ${c.text} ${c.studentId}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'reported') {
        if (b.flags !== a.flags) return b.flags - a.flags;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'comments') {
        if (b.comments.length !== a.comments.length) {
          return b.comments.length - a.comments.length;
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      // newest
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [items, statFilter, typeFilter, sortBy, search]);

  const flatComments = useMemo<FlattenedComment[]>(() => {
    const q = search.trim().toLowerCase();
    const out: FlattenedComment[] = [];
    for (const item of items) {
      if (typeFilter !== 'all' && item.type !== typeFilter) continue;
      for (const comment of item.comments) {
        if (q) {
          const hay = `${comment.name} ${comment.text} ${comment.studentId} ${item.title}`.toLowerCase();
          if (!hay.includes(q)) continue;
        }
        out.push({ comment, item });
      }
    }
    out.sort(
      (a, b) =>
        new Date(b.comment.createdAt).getTime() - new Date(a.comment.createdAt).getTime()
    );
    return out;
  }, [items, typeFilter, search]);

  const handleCopyStudentId = async (value: string, key: string) => {
    if (!value) return;
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedId(key);
      onToast(`Copied ${value}`, 'success');
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === key ? null : prev));
      }, 1800);
    } else {
      onToast('Could not copy student ID.', 'error');
    }
  };

  const handleStatusChange = async (item: AdminItem, nextStatus: ItemStatus) => {
    if (item.status === nextStatus || updatingStatusIds.has(item.id)) return;
    const prevStatus = item.status;

    setUpdatingStatusIds((prev) => {
      const next = new Set(prev);
      next.add(item.id);
      return next;
    });
    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: nextStatus } : x)));

    try {
      const res = await adminStatusApi(adminKey, item.id, nextStatus);
      if (!res.ok) {
        setItems((prev) =>
          prev.map((x) => (x.id === item.id ? { ...x, status: prevStatus } : x))
        );
        onToast(res.error || 'Could not update status.', 'error');
        return;
      }
      onToast(`Marked as ${nextStatus}.`, 'success');
    } finally {
      setUpdatingStatusIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const handleDeleteItem = (item: AdminItem) => {
    onConfirm({
      title: 'Delete this post permanently?',
      description: `This removes "${item.title}", its photo from Google Drive, and ${item.comments.length} comment${
        item.comments.length === 1 ? '' : 's'
      }. This cannot be undone.`,
      confirmLabel: 'Delete post',
      destructive: true,
      onConfirm: async () => {
        const res = await adminDeleteApi(adminKey, item.id);
        if (!res.ok) {
          onToast(res.error || 'Could not delete post.', 'error');
          return;
        }
        setItems((prev) => prev.filter((x) => x.id !== item.id));
        onToast('Post deleted.', 'success');
      },
    });
  };

  const handleDeleteComment = (item: AdminItem, comment: AdminComment) => {
    onConfirm({
      title: 'Delete this comment?',
      description: `Remove the comment by "${comment.name}" on "${item.title}"? This cannot be undone.`,
      confirmLabel: 'Delete comment',
      destructive: true,
      onConfirm: async () => {
        const res = await adminDeleteCommentApi(adminKey, comment.id);
        if (!res.ok) {
          onToast(res.error || 'Could not delete comment.', 'error');
          return;
        }
        setItems((prev) =>
          prev.map((x) =>
            x.id === item.id
              ? { ...x, comments: x.comments.filter((c) => c.id !== comment.id) }
              : x
          )
        );
        onToast('Comment deleted.', 'success');
      },
    });
  };

  const handleExportCsv = () => {
    const source = statFilter === 'comments' ? items : filteredItems;
    if (source.length === 0) {
      onToast('No items to export.', 'info');
      return;
    }
    exportItemsToCsv(source);
    onToast(`Exported ${source.length} row${source.length === 1 ? '' : 's'} to CSV.`, 'success');
  };

  const toggleComments = (itemId: string) => {
    setExpandedComments((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };

  const statCards: Array<{
    key: AdminStatFilter;
    label: string;
    value: number;
    accent: string;
    activeBg: string;
  }> = [
    {
      key: 'all',
      label: 'Total',
      value: stats.total,
      accent: 'text-[#1D2939]',
      activeBg: 'bg-[#4A6E8C] text-white',
    },
    {
      key: 'reported',
      label: 'Reported',
      value: stats.reported,
      accent: 'text-[#B84C32]',
      activeBg: 'bg-[#B84C32] text-white',
    },
    {
      key: 'open',
      label: 'Open',
      value: stats.open,
      accent: 'text-[#375772]',
      activeBg: 'bg-[#375772] text-white',
    },
    {
      key: 'returned',
      label: 'Returned',
      value: stats.returned,
      accent: 'text-[#257A5B]',
      activeBg: 'bg-[#257A5B] text-white',
    },
    {
      key: 'hidden',
      label: 'Hidden',
      value: stats.hidden,
      accent: 'text-[#526071]',
      activeBg: 'bg-[#3E4C59] text-white',
    },
    {
      key: 'comments',
      label: 'Comments',
      value: stats.comments,
      accent: 'text-[#4A6E8C]',
      activeBg: 'bg-[#4A6E8C] text-white',
    },
  ];

  return (
    <div className="min-h-[100dvh] bg-[#F5F6F9] pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 glass-bar border-b border-[#E3E9F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark size="md" />
            <span className="h-6 w-px bg-[#DCE3EC] hidden sm:inline-block" aria-hidden="true" />
            <span className="text-sm font-semibold text-[#375772] hidden sm:inline whitespace-nowrap">
              Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchAdminItems()}
              disabled={refreshing}
              aria-label="Refresh admin items"
              className="min-h-[44px] min-w-[44px] sm:px-3.5 rounded-xl bg-white border border-[#DCE3EC] hover:bg-[#F0F2F6] text-sm font-medium text-[#1D2939] inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[44px] px-3 sm:px-4 rounded-xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              aria-label="Log out of Admin Panel"
              className="min-h-[44px] min-w-[44px] sm:px-3.5 rounded-xl bg-[#FDF0EC] hover:bg-[#F9E3DC] text-[#B84C32] text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="bg-[#FDF0EC] border-b border-[#F2C9BC] text-[#9C3A24] px-4 py-2 text-xs font-medium flex items-center justify-center gap-2"
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>You are offline. Moderation actions require a connection.</span>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        <div className="sm:hidden">
          <h1 className="text-lg font-semibold text-[#1D2939]">Admin Moderation</h1>
        </div>

        {/* 6 clickable stat cards */}
        <section
          aria-label="Moderation statistics"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3"
        >
          {statCards.map((card) => {
            const active = statFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setStatFilter(card.key)}
                aria-pressed={active}
                className={`min-h-[82px] rounded-2xl p-3.5 sm:p-4 text-left transition-all shadow-sm ${
                  active
                    ? `${card.activeBg} shadow-md`
                    : 'bg-white hover:bg-[#F9FAFC] text-[#1D2939]'
                }`}
              >
                <span
                  className={`block text-xs font-medium ${
                    active ? 'text-white/85' : 'text-[#526071]'
                  }`}
                >
                  {card.label}
                </span>
                <span
                  className={`block mt-1.5 text-2xl font-bold tabular-nums leading-none ${
                    active ? 'text-white' : card.accent
                  }`}
                >
                  {card.value}
                </span>
              </button>
            );
          })}
        </section>

        {/* Search, Type, Sort toolbar */}
        <section className="card-surface p-3.5 sm:p-4 flex flex-col md:flex-row gap-2.5 items-stretch md:items-center">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-[#687586] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, poster, email, student ID, comment..."
              aria-label="Search moderation list"
              className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] placeholder:text-[#687586] focus:bg-white focus:border-[#4A6E8C] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="min-w-[44px] min-h-[44px] absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#526071] hover:text-[#1D2939]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 md:flex items-center gap-2 shrink-0">
            <select
              aria-label="Filter by item type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as AdminTypeFilter)}
              className="min-h-[44px] px-3 rounded-xl bg-[#F5F6F9] border border-[#DCE3EC] text-xs sm:text-sm font-medium text-[#1D2939] focus:border-[#4A6E8C] focus:outline-none"
            >
              <option value="all">All types</option>
              <option value="lost">Lost</option>
              <option value="found">Found</option>
            </select>

            {statFilter !== 'comments' && (
              <select
                aria-label="Sort items"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as AdminSort)}
                className="min-h-[44px] px-3 rounded-xl bg-[#F5F6F9] border border-[#DCE3EC] text-xs sm:text-sm font-medium text-[#1D2939] focus:border-[#4A6E8C] focus:outline-none"
              >
                <option value="reported">Reported first</option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="comments">Most commented</option>
              </select>
            )}
          </div>
        </section>

        {/* Body */}
        {initialLoading ? (
          <AdminSkeletonList />
        ) : loadError ? (
          <div className="card-surface p-8 text-center">
            <p className="text-base font-semibold text-[#1D2939]">Could not load admin items</p>
            <p className="mt-1.5 text-sm text-[#526071]">{loadError}</p>
            <button
              type="button"
              onClick={() => void fetchAdminItems()}
              className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#4A6E8C] text-white text-sm font-semibold"
            >
              Retry
            </button>
          </div>
        ) : statFilter === 'comments' ? (
          <section className="space-y-3" aria-label="Comments moderation list">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1D2939]">
                All Comments ({flatComments.length})
              </h2>
            </div>

            {flatComments.length === 0 ? (
              <div className="card-surface p-8 text-center text-sm text-[#687586]">
                No comments match your current search.
              </div>
            ) : (
              flatComments.map(({ comment, item }) => {
                const copyKey = `c-${comment.id}`;
                return (
                  <article key={comment.id} className="card-surface p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-[#687586]">
                          On{' '}
                          <span className="font-semibold text-[#1D2939]">{item.title}</span>{' '}
                          &middot; {item.type === 'lost' ? 'Lost' : 'Found'} &middot;{' '}
                          <span className="tabular-nums">{formatRelativeTime(comment.createdAt)}</span>
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#1D2939]">{comment.name}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {comment.studentId && (
                          <button
                            type="button"
                            onClick={() => void handleCopyStudentId(comment.studentId, copyKey)}
                            className="min-h-[40px] px-2.5 rounded-xl bg-[#EBF1F6] hover:bg-[#DDE7F0] text-[#375772] text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors tabular-nums"
                            title="Copy student ID"
                          >
                            <span>{comment.studentId}</span>
                            {copiedId === copyKey ? (
                              <Check className="w-3.5 h-3.5 text-[#257A5B]" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(item, comment)}
                          aria-label={`Delete comment by ${comment.name}`}
                          className="min-h-[40px] px-3 rounded-xl bg-[#FDF0EC] hover:bg-[#F9E3DC] text-[#B84C32] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-[#1D2939] leading-relaxed whitespace-pre-wrap break-words bg-[#F5F6F9] rounded-2xl p-3">
                      {comment.text}
                    </p>
                  </article>
                );
              })
            )}
          </section>
        ) : filteredItems.length === 0 ? (
          <div className="card-surface p-8 text-center">
            <p className="text-base font-semibold text-[#1D2939]">No items match</p>
            <p className="mt-1 text-sm text-[#526071]">
              Try switching the stat filter or clearing your search query.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatFilter('all');
                setTypeFilter('all');
                setSearch('');
              }}
              className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#EBF1F6] hover:bg-[#DDE7F0] text-[#375772] text-sm font-semibold"
            >
              Show all items
            </button>
          </div>
        ) : (
          <section className="space-y-3" aria-label="Moderation items">
            {filteredItems.map((item) => {
              const isLost = item.type === 'lost';
              const copyKey = `i-${item.id}`;
              const isExpanded = expandedComments.has(item.id);
              const isUpdating = updatingStatusIds.has(item.id);

              return (
                <article
                  key={item.id}
                  className={`card-surface p-4 sm:p-5 space-y-4 ${
                    item.flags > 0 ? 'ring-1 ring-[#F2C9BC]' : ''
                  }`}
                >
                  <div className="flex flex-col md:flex-row gap-4">
                    {/* Zoomable Thumbnail */}
                    <div className="relative w-full md:w-36 h-44 md:h-32 rounded-2xl overflow-hidden bg-[#ECEFF4] shrink-0 group">
                      <ItemPhoto
                        src={item.photo}
                        alt={item.title}
                        category={item.category}
                        type={item.type}
                        className="w-full h-full"
                        iconSize={30}
                        onClick={
                          item.photo ? () => onZoomPhoto(item.photo, item.title) : undefined
                        }
                      />
                      {item.photo && (
                        <span
                          className="pointer-events-none absolute bottom-2 right-2 w-7 h-7 rounded-lg bg-[#1D2939]/65 text-white flex items-center justify-center opacity-90 group-hover:opacity-100"
                          aria-hidden="true"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    {/* Details & controls */}
                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold text-white ${
                                isLost ? 'bg-[#375772]' : 'bg-[#C4563D]'
                              }`}
                            >
                              {isLost ? 'Lost' : 'Found'}
                            </span>
                            {item.flags > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FDF0EC] text-[#B84C32] inline-flex items-center gap-1 tabular-nums">
                                <Flag className="w-3 h-3" aria-hidden="true" />
                                {item.flags} flag{item.flags === 1 ? '' : 's'}
                              </span>
                            )}
                            <span className="text-xs text-[#687586]">{item.category}</span>
                            <span aria-hidden="true" className="text-[#CBD2D9]">
                              &middot;
                            </span>
                            <span className="text-xs text-[#687586]">{item.location}</span>
                            <span aria-hidden="true" className="text-[#CBD2D9]">
                              &middot;
                            </span>
                            <span className="text-xs text-[#687586] tabular-nums">
                              {formatDisplayDate(item.date)}
                            </span>
                          </div>
                          <h2 className="text-base sm:text-lg font-semibold text-[#1D2939] leading-snug break-words">
                            {item.title}
                          </h2>
                        </div>

                        {/* Copyable Student ID */}
                        {item.studentId && (
                          <button
                            type="button"
                            onClick={() => void handleCopyStudentId(item.studentId, copyKey)}
                            className="min-h-[40px] px-3 rounded-xl bg-[#EBF1F6] hover:bg-[#DDE7F0] text-[#375772] text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 tabular-nums"
                            title="Copy poster student ID"
                          >
                            <span>{item.studentId}</span>
                            {copiedId === copyKey ? (
                              <Check className="w-3.5 h-3.5 text-[#257A5B]" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>

                      <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-wrap break-words">
                        {item.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#526071]">
                        <span>
                          Poster: <strong className="text-[#1D2939]">{item.name}</strong>
                        </span>
                        {item.email && <span className="break-all">{item.email}</span>}
                        {item.phone && <span className="tabular-nums">{item.phone}</span>}
                        {item.type === 'found' && item.holding === 'submitted' && (
                          <span>
                            Submitted: {[item.place, item.department].filter(Boolean).join(', ')}
                          </span>
                        )}
                      </div>

                      {/* Moderation action row */}
                      <div className="pt-2 flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#526071]">
                          <span className="sr-only">Status for {item.title}</span>
                          <select
                            value={item.status}
                            disabled={isUpdating}
                            onChange={(e) =>
                              void handleStatusChange(item, e.target.value as ItemStatus)
                            }
                            className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold border focus:outline-none disabled:opacity-60 ${
                              item.status === 'returned'
                                ? 'bg-[#E8F4EF] border-[#BFE0D2] text-[#1D5F47]'
                                : item.status === 'hidden'
                                ? 'bg-[#ECEFF4] border-[#CBD2D9] text-[#3E4C59]'
                                : 'bg-[#EBF1F6] border-[#C7D6E4] text-[#375772]'
                            }`}
                          >
                            <option value="open">Status: Open</option>
                            <option value="returned">Status: Returned</option>
                            <option value="hidden">Status: Hidden</option>
                          </select>
                        </label>

                        <button
                          type="button"
                          onClick={() => toggleComments(item.id)}
                          aria-expanded={isExpanded}
                          className="min-h-[44px] px-3.5 rounded-xl bg-[#F2F4F8] hover:bg-[#E7EBF1] text-[#1D2939] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors tabular-nums"
                        >
                          <MessageSquare className="w-4 h-4 text-[#4A6E8C]" aria-hidden="true" />
                          <span>
                            {item.comments.length} comment{item.comments.length === 1 ? '' : 's'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item)}
                          className="min-h-[44px] px-3.5 rounded-xl bg-[#FDF0EC] hover:bg-[#F9E3DC] text-[#B84C32] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ml-auto"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          Delete post
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded comments moderation */}
                  {isExpanded && (
                    <div className="pt-3 border-t border-[#E7ECF2] space-y-2">
                      {item.comments.length === 0 ? (
                        <p className="text-xs text-[#687586]">No comments on this post.</p>
                      ) : (
                        item.comments.map((comment) => {
                          const cCopyKey = `ic-${comment.id}`;
                          return (
                            <div
                              key={comment.id}
                              className="rounded-2xl bg-[#F5F6F9] p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-semibold text-[#1D2939]">
                                    {comment.name}
                                  </span>
                                  <span className="text-[#687586] tabular-nums">
                                    {formatRelativeTime(comment.createdAt)}
                                  </span>
                                </div>
                                <p className="mt-1 text-sm text-[#334155] whitespace-pre-wrap break-words">
                                  {comment.text}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {comment.studentId && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleCopyStudentId(comment.studentId, cCopyKey)
                                    }
                                    className="min-h-[40px] px-2.5 rounded-xl bg-white hover:bg-[#EBF1F6] text-[#375772] text-xs font-mono font-semibold inline-flex items-center gap-1 transition-colors border border-[#DCE3EC] tabular-nums"
                                    title="Copy commenter student ID"
                                  >
                                    <span>{comment.studentId}</span>
                                    {copiedId === cCopyKey ? (
                                      <Check
                                        className="w-3.5 h-3.5 text-[#257A5B]"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(item, comment)}
                                  aria-label={`Delete comment by ${comment.name}`}
                                  className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-[#FDF0EC] hover:bg-[#F9E3DC] text-[#B84C32] inline-flex items-center justify-center transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
