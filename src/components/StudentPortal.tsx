import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  HandHelping,
  Home,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  SlidersHorizontal,
  WifiOff,
  X,
} from 'lucide-react';
import { useVisibilityPoll } from '../hooks/useVisibilityPoll';
import { listItemsApi, reportItemApi, toggleLikeApi } from '../lib/api';
import {
  buildItemShareUrl,
  copyToClipboard,
  toInputDateValue,
} from '../lib/validation';
import {
  CATEGORIES,
  ConfirmDialogState,
  Item,
  ItemType,
  LOCATIONS,
  PAGE_SIZE,
  POLL_INTERVAL_MS,
  ToastTone,
} from '../types';
import { BrandMark } from './BrandMark';
import { FeedCard } from './FeedCard';
import { ItemDetailsModal } from './ItemDetailsModal';
import { ItemPhoto } from './ItemPhoto';
import { NotifyModal } from './NotifyModal';
import { ReportFormModal } from './ReportFormModal';
import { ResolvePinModal } from './ResolvePinModal';
import { FeedSkeletonGrid, LatestStripSkeleton } from './Skeletons';

interface StudentPortalProps {
  studentId: string;
  isOnline: boolean;
  pendingItemId: string | null;
  onClearPendingItem: () => void;
  onLogout: () => void;
  onToast: (text: string, tone?: ToastTone) => void;
  onConfirm: (dialog: ConfirmDialogState) => void;
  onZoomPhoto: (src: string, alt: string) => void;
}

type NavTab = 'home' | 'returned';
type FilterType = 'all' | 'lost' | 'found';
type FilterStatus = 'all' | 'open' | 'returned';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function StudentPortal({
  studentId,
  isOnline,
  pendingItemId,
  onClearPendingItem,
  onLogout,
  onToast,
  onConfirm,
  onZoomPhoto,
}: StudentPortalProps) {
  const feedSectionRef = useRef<HTMLElement | null>(null);
  const actionsSentinelRef = useRef<HTMLDivElement | null>(null);
  const requestSeqRef = useRef(0);
  const hasLoadedOnceRef = useRef(false);

  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Navigation & filters
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<FilterType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [isScrolledPastActions, setIsScrolledPastActions] = useState(false);

  // Modals & action states
  const [reportModalType, setReportModalType] = useState<ItemType | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [focusCommentInModal, setFocusCommentInModal] = useState(false);
  const [notifyItem, setNotifyItem] = useState<Item | null>(null);
  const [resolveItem, setResolveItem] = useState<Item | null>(null);
  const [likingIds, setLikingIds] = useState<Set<string>>(new Set());

  const fetchItems = useCallback(
    async (options: { silent?: boolean } = {}) => {
      const seq = ++requestSeqRef.current;
      if (!options.silent) {
        if (!hasLoadedOnceRef.current) setLoading(true);
        else setRefreshing(true);
      }

      try {
        const res = await listItemsApi(studentId);
        // Ignore stale responses
        if (seq !== requestSeqRef.current) return;

        if (!res.ok) {
          if (!hasLoadedOnceRef.current) {
            setLoadError(res.error || 'Could not load campus items.');
          } else if (!options.silent) {
            onToast(res.error || 'Could not refresh items.', 'error');
          }
          return;
        }

        hasLoadedOnceRef.current = true;
        setLoadError('');
        setItems(res.items || []);
      } catch {
        // Ignore aborted/stale errors
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [studentId, onToast]
  );

  // Initial load
  useEffect(() => {
    void fetchItems();
  }, [fetchItems]);

  // Visibility-aware 30-second background refresh
  useVisibilityPoll(
    () => {
      if (isOnline) {
        void fetchItems({ silent: true });
      }
    },
    POLL_INTERVAL_MS,
    true
  );

  // Smooth scroll-linked shrink of quick-action cards and sticky filter bar reveal
  useEffect(() => {
    let ticking = false;
    const updateScrollState = () => {
      const el = actionsSentinelRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        // When bottom of quick-action wrapper nears top viewport
        const threshold = window.innerWidth >= 768 ? 78 : 16;
        setIsScrolledPastActions(rect.bottom <= threshold);
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollState);
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScrollState();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Deep-link handler (#item-ID) after login and initial list load
  useEffect(() => {
    if (!pendingItemId || loading) return;
    if (loadError) return;
    const match = items.find((i) => i.id === pendingItemId);
    if (match) {
      setSelectedItemId(match.id);
      setFocusCommentInModal(false);
    } else if (hasLoadedOnceRef.current) {
      onToast('That shared item is no longer available.', 'info');
    }
    onClearPendingItem();
  }, [pendingItemId, loading, loadError, items, onClearPendingItem, onToast]);

  // Keep selected item synced with live refreshes
  const selectedItem = useMemo(
    () => (selectedItemId ? items.find((i) => i.id === selectedItemId) || null : null),
    [items, selectedItemId]
  );

  // Latest strip: 8 most recent items
  const latestItems = useMemo(() => items.slice(0, 8), [items]);

  // Filtered feed items
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (activeTab === 'returned' && item.status !== 'returned') return false;
      if (activeTab === 'home' && statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (locationFilter !== 'all' && item.location !== locationFilter) return false;
      if (dateFilter && toInputDateValue(item.date) !== dateFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.description} ${item.category} ${item.location} ${item.place} ${item.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeTab, statusFilter, typeFilter, categoryFilter, locationFilter, dateFilter, search]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeTab, statusFilter, typeFilter, categoryFilter, locationFilter, dateFilter, search]);

  const displayedItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const hasActiveFilters =
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    locationFilter !== 'all' ||
    dateFilter !== '' ||
    (activeTab === 'home' && statusFilter !== 'all') ||
    search.trim() !== '';

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setLocationFilter('all');
    setDateFilter('');
    setStatusFilter('all');
    setActiveTab('home');
  };

  const scrollToFeed = () => {
    feedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenDetails = (item: Item, focusComment = false) => {
    setSelectedItemId(item.id);
    setFocusCommentInModal(focusComment);
    try {
      window.history.replaceState(null, '', `#item-${encodeURIComponent(item.id)}`);
    } catch {
      // ignore
    }
  };

  const handleCloseDetails = () => {
    setSelectedItemId(null);
    setFocusCommentInModal(false);
    try {
      if (window.location.hash.startsWith('#item-')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // ignore
    }
  };

  const handleLike = async (item: Item) => {
    if (likingIds.has(item.id)) return;
    setLikingIds((prev) => {
      const next = new Set(prev);
      next.add(item.id);
      return next;
    });

    // Optimistic toggle
    setItems((prev) =>
      prev.map((x) =>
        x.id === item.id
          ? {
              ...x,
              liked: !x.liked,
              likes: Math.max(0, x.likes + (x.liked ? -1 : 1)),
            }
          : x
      )
    );

    try {
      const res = await toggleLikeApi(studentId, item.id);
      if (!res.ok) {
        // Revert on error
        setItems((prev) =>
          prev.map((x) =>
            x.id === item.id ? { ...x, liked: item.liked, likes: item.likes } : x
          )
        );
        onToast(res.error || 'Could not update like.', 'error');
      }
    } finally {
      setLikingIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const handleShare = async (item: Item) => {
    const url = buildItemShareUrl(item.id);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${item.type === 'lost' ? 'Lost' : 'Found'}: ${item.title}`,
          text: `${item.title} (${item.location}) on Campus Lost & Found`,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    const copied = await copyToClipboard(url);
    onToast(
      copied ? 'Share link copied to clipboard.' : 'Could not copy link. Copy the page URL instead.',
      copied ? 'success' : 'error'
    );
  };

  const handleConfirmReport = (item: Item) => {
    onConfirm({
      title: 'Report this post?',
      description: `Flag "${item.title}" for campus admin review if it looks spammy, inaccurate, or inappropriate.`,
      confirmLabel: 'Report post',
      destructive: true,
      onConfirm: async () => {
        const res = await reportItemApi(studentId, item.id);
        if (!res.ok) {
          onToast(res.error || 'Could not report post.', 'error');
          return;
        }
        onToast('Post reported for admin review.', 'success');
      },
    });
  };

  const activeFilterCount =
    (categoryFilter !== 'all' ? 1 : 0) +
    (locationFilter !== 'all' ? 1 : 0) +
    (dateFilter ? 1 : 0) +
    (activeTab === 'home' && statusFilter !== 'all' ? 1 : 0);

  return (
    <div className="min-h-[100dvh] bg-[#F5F6F9] pb-24 md:pb-12">
      {/* Desktop Top Bar */}
      <header className="hidden md:block sticky top-0 z-30 glass-bar border-b border-[#E3E9F0]">
        <div className="max-w-7xl mx-auto px-6 h-[68px] flex items-center justify-between gap-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="whitespace-nowrap shrink-0"
            aria-label="Campus Lost & Found Home"
          >
            <BrandMark size="md" />
          </a>

          <nav className="flex items-center gap-6 text-sm font-medium text-[#526071]" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => {
                setActiveTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`min-h-[44px] px-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeTab === 'home'
                  ? 'border-[#4A6E8C] text-[#1D2939] font-semibold'
                  : 'border-transparent hover:text-[#1D2939]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('returned');
                scrollToFeed();
              }}
              className={`min-h-[44px] px-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeTab === 'returned'
                  ? 'border-[#257A5B] text-[#1D2939] font-semibold'
                  : 'border-transparent hover:text-[#1D2939]'
              }`}
            >
              Returned
            </button>
            <button
              type="button"
              onClick={() => void fetchItems()}
              disabled={refreshing}
              className="min-h-[44px] px-1 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 hover:text-[#1D2939] transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-1 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 hover:text-[#B84C32] transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Log out
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setReportModalType('lost')}
            className="min-h-[44px] px-5 rounded-2xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Report item
          </button>
        </div>
      </header>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="bg-[#FDF0EC] border-b border-[#F2C9BC] text-[#9C3A24] px-4 py-2 text-xs font-medium flex items-center justify-center gap-2"
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>You are offline. Showing loaded posts until you reconnect.</span>
        </div>
      )}

      <main className="max-w-7xl mx-auto md:px-6 md:pt-5">
        {/* Rounded blue header with greeting, search, category chips */}
        <section className="header-gradient text-white rounded-b-[28px] md:rounded-[28px] px-4 sm:px-6 pt-5 pb-5 shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="md:hidden mb-2">
                <BrandMark tone="light" size="sm" />
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-snug text-balance">
                {getGreeting()}! Let&rsquo;s reunite campus items.
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-white/82">
                Search recent reports or post something you lost or found.
              </p>
            </div>
            <div className="flex items-center gap-1 md:hidden shrink-0">
              <button
                type="button"
                onClick={() => void fetchItems()}
                disabled={refreshing}
                aria-label="Refresh items"
                className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-[18px] h-[18px] ${refreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
              >
                <LogOut className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="mt-4 relative max-w-2xl">
            <Search
              className="w-4 h-4 text-[#526071] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items, brands, locations..."
              aria-label="Search campus items"
              className="w-full min-h-[48px] pl-11 pr-11 rounded-2xl bg-white text-[#1D2939] placeholder:text-[#687586] text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-white/60"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="min-w-[44px] min-h-[44px] absolute right-0.5 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-xl text-[#526071] hover:bg-[#ECEFF4] transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Category filter chips */}
          <div
            className="mt-3.5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-4 px-4 sm:mx-0 sm:px-0"
            role="group"
            aria-label="Filter by category"
          >
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              aria-pressed={categoryFilter === 'all'}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-white text-[#375772] shadow-sm'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              All Categories
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat === categoryFilter ? 'all' : cat)}
                aria-pressed={categoryFilter === cat}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  categoryFilter === cat
                    ? 'bg-white text-[#375772] font-semibold shadow-sm'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Two side-by-side quick-action cards that shrink smoothly on scroll */}
        <div
          ref={actionsSentinelRef}
          className="px-4 sm:px-0 mt-4"
        >
          <div
            className={`grid grid-cols-2 gap-3 sm:gap-4 transition-[transform,opacity] duration-200 ease-out origin-top will-change-transform ${
              isScrolledPastActions ? 'scale-[0.95] opacity-65' : 'scale-100 opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={() => setReportModalType('lost')}
              className="lost-card-gradient text-white rounded-3xl p-4 sm:p-5 text-left shadow-md hover:shadow-lg transition-[transform,box-shadow] duration-150 active:scale-[0.985] flex flex-col justify-between min-h-[112px] sm:min-h-[124px]"
            >
              <div className="w-10 h-10 rounded-2xl bg-white/18 flex items-center justify-center">
                <SearchX className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="mt-3">
                <span className="block text-base sm:text-lg font-semibold leading-tight">
                  I Lost
                </span>
                <span className="block mt-0.5 text-xs text-white/82">
                  Post a missing item
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setReportModalType('found')}
              className="found-card-gradient text-white rounded-3xl p-4 sm:p-5 text-left shadow-md hover:shadow-lg transition-[transform,box-shadow] duration-150 active:scale-[0.985] flex flex-col justify-between min-h-[112px] sm:min-h-[124px]"
            >
              <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
                <HandHelping className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="mt-3">
                <span className="block text-base sm:text-lg font-semibold leading-tight">
                  I Found
                </span>
                <span className="block mt-0.5 text-xs text-white/88">
                  Help return an item
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Sticky filter bar (compact on mobile to respect sticky height cap) */}
        <div
          className={`sticky top-0 md:top-[68px] z-20 transition-[background-color,box-shadow,border-color] duration-200 ${
            isScrolledPastActions
              ? 'glass-bar border-b border-[#DFE6EE] shadow-sm mt-3'
              : 'bg-transparent mt-4'
          }`}
        >
          <div className="px-4 sm:px-0 py-2">
            <div className="flex items-center gap-2 justify-between">
              {/* All / Lost / Found segmented toggle */}
              <div
                className="inline-flex items-center p-1 rounded-2xl bg-[#E9EDF3] shrink-0"
                role="tablist"
                aria-label="Filter by type"
              >
                {(
                  [
                    ['all', 'All'],
                    ['lost', 'Lost'],
                    ['found', 'Found'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    role="tab"
                    aria-selected={typeFilter === val}
                    onClick={() => setTypeFilter(val)}
                    className={`min-h-[40px] px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                      typeFilter === val
                        ? val === 'found'
                          ? 'bg-[#C4563D] text-white shadow-sm'
                          : val === 'lost'
                          ? 'bg-[#4A6E8C] text-white shadow-sm'
                          : 'bg-white text-[#1D2939] shadow-sm'
                        : 'text-[#526071] hover:text-[#1D2939]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Filter drawer trigger on small screens, quick filters summary on desktop */}
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setFiltersOpen((prev) => !prev)}
                  aria-expanded={filtersOpen}
                  className={`md:hidden min-h-[44px] px-3.5 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    filtersOpen || activeFilterCount > 0
                      ? 'bg-[#4A6E8C] text-white'
                      : 'bg-white text-[#1D2939] border border-[#DCE3EC]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="tabular-nums bg-white/25 px-1.5 rounded-full text-[11px]">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                {/* Desktop inline dropdowns */}
                <div className="hidden md:flex items-center gap-2">
                  <select
                    aria-label="Filter by category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="min-h-[40px] px-3 rounded-xl bg-white border border-[#DCE3EC] text-xs font-medium text-[#1D2939] focus:border-[#4A6E8C] focus:outline-none"
                  >
                    <option value="all">All categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by location"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    className="min-h-[40px] px-3 rounded-xl bg-white border border-[#DCE3EC] text-xs font-medium text-[#1D2939] focus:border-[#4A6E8C] focus:outline-none"
                  >
                    <option value="all">All locations</option>
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>

                  <input
                    type="date"
                    aria-label="Filter by date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="min-h-[40px] px-3 rounded-xl bg-white border border-[#DCE3EC] text-xs font-medium text-[#1D2939] tabular-nums focus:border-[#4A6E8C] focus:outline-none"
                  />

                  {activeTab === 'home' && (
                    <select
                      aria-label="Filter by status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#DCE3EC] text-xs font-medium text-[#1D2939] focus:border-[#4A6E8C] focus:outline-none"
                    >
                      <option value="all">All statuses</option>
                      <option value="open">Open</option>
                      <option value="returned">Returned</option>
                    </select>
                  )}

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#B84C32] hover:bg-[#FDF0EC] transition-colors whitespace-nowrap"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile expandable filters */}
            {filtersOpen && (
              <div className="md:hidden mt-2.5 p-3 rounded-2xl bg-white border border-[#E3E9F0] shadow-md grid grid-cols-1 gap-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Category filter"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="min-h-[44px] px-2.5 rounded-xl bg-[#F5F6F9] border border-[#DCE3EC] text-xs font-medium text-[#1D2939]"
                  >
                    <option value="all">All categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Location filter"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    className="min-h-[44px] px-2.5 rounded-xl bg-[#F5F6F9] border border-[#DCE3EC] text-xs font-medium text-[#1D2939]"
                  >
                    <option value="all">All locations</option>
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    aria-label="Date filter"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="min-h-[44px] px-2.5 rounded-xl bg-[#F5F6F9] border border-[#DCE3EC] text-xs font-medium text-[#1D2939] tabular-nums"
                  />

                  {activeTab === 'home' ? (
                    <select
                      aria-label="Status filter"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
                      className="min-h-[44px] px-2.5 rounded-xl bg-[#F5F6F9] border border-[#DCE3EC] text-xs font-medium text-[#1D2939]"
                    >
                      <option value="all">All statuses</option>
                      <option value="open">Open</option>
                      <option value="returned">Returned</option>
                    </select>
                  ) : (
                    <div className="min-h-[44px] px-3 rounded-xl bg-[#E8F4EF] text-[#1D5F47] text-xs font-semibold flex items-center justify-center">
                      Returned only
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#B84C32] hover:bg-[#FDF0EC]"
                  >
                    Reset filters
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    className="min-h-[44px] px-4 rounded-xl bg-[#4A6E8C] text-white text-xs font-semibold"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Latest thumbnail strip */}
        {activeTab === 'home' && !loadError && (
          <section className="px-4 sm:px-0 mt-5" aria-labelledby="latest-strip-heading">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 id="latest-strip-heading" className="text-[17px] font-semibold text-[#1D2939]">
                Latest
              </h2>
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  scrollToFeed();
                }}
                className="min-h-[44px] px-2 text-sm font-medium text-[#4A6E8C] hover:text-[#375772] transition-colors whitespace-nowrap"
              >
                View all
              </button>
            </div>

            {loading ? (
              <LatestStripSkeleton />
            ) : latestItems.length === 0 ? (
              <p className="text-sm text-[#687586] py-2">
                No items reported yet. Be the first to post!
              </p>
            ) : (
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
                {latestItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenDetails(item)}
                    className="shrink-0 w-[108px] sm:w-[126px] text-left group focus-visible:rounded-2xl"
                  >
                    <div className="relative w-full aspect-square rounded-2xl overflow-hidden shadow-sm bg-white">
                      <ItemPhoto
                        src={item.photo}
                        alt={item.title}
                        category={item.category}
                        type={item.type}
                        className="w-full h-full transition-transform duration-200 group-hover:scale-105"
                        iconSize={26}
                      />
                      <span
                        className={`absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold text-white ${
                          item.type === 'lost' ? 'bg-[#375772]' : 'bg-[#C4563D]'
                        }`}
                      >
                        {item.type === 'lost' ? 'Lost' : 'Found'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-[#1D2939] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#687586] truncate">{item.location}</p>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Main Feed */}
        <section
          ref={feedSectionRef}
          className="px-4 sm:px-0 mt-6 scroll-mt-24"
          aria-labelledby="feed-heading"
        >
          <div className="flex items-center justify-between gap-3 mb-3.5">
            <h2 id="feed-heading" className="text-[17px] font-semibold text-[#1D2939]">
              {activeTab === 'returned' ? 'Returned Items' : 'Campus Feed'}
            </h2>
            {!loading && !loadError && (
              <span className="text-xs font-medium text-[#687586] tabular-nums whitespace-nowrap">
                {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>

          {loading ? (
            <FeedSkeletonGrid />
          ) : loadError ? (
            <div className="card-surface p-8 text-center">
              <p className="text-base font-semibold text-[#1D2939]">Could not load items</p>
              <p className="mt-1.5 text-sm text-[#526071] max-w-md mx-auto">{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchItems()}
                className="mt-5 min-h-[46px] px-5 rounded-2xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Try again
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="card-surface p-8 text-center">
              <p className="text-base font-semibold text-[#1D2939]">
                {hasActiveFilters
                  ? 'No matching items found'
                  : activeTab === 'returned'
                  ? 'No returned items yet'
                  : 'No items posted yet'}
              </p>
              <p className="mt-1.5 text-sm text-[#526071] max-w-md mx-auto">
                {hasActiveFilters
                  ? 'Try clearing your search or filters to see all campus listings.'
                  : activeTab === 'returned'
                  ? 'Items resolved with their 4-digit PIN will show up here.'
                  : 'Report a lost or found item to help get the campus board started.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-[44px] px-5 rounded-2xl bg-[#EBF1F6] hover:bg-[#DDE7F0] text-[#375772] text-sm font-semibold transition-colors"
                  >
                    Clear filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReportModalType('lost')}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#4A6E8C] hover:bg-[#375772] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Report an item
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {displayedItems.map((item) => (
                  <FeedCard
                    key={item.id}
                    item={item}
                    liking={likingIds.has(item.id)}
                    onLike={handleLike}
                    onComment={(target) => handleOpenDetails(target, true)}
                    onShare={handleShare}
                    onDetails={(target) => handleOpenDetails(target, false)}
                  />
                ))}
              </div>

              {visibleCount < filteredItems.length && (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="min-h-[48px] px-6 rounded-2xl bg-white hover:bg-[#EBF1F6] text-[#375772] text-sm font-semibold shadow-sm transition-colors"
                  >
                    Show more ({Math.min(PAGE_SIZE, filteredItems.length - visibleCount)} more)
                  </button>
                  <span className="text-xs text-[#687586] tabular-nums">
                    Showing {displayedItems.length} of {filteredItems.length}
                  </span>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {/* Mobile Bottom Navigation Bar (Home, +, Returned) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 glass-bar border-t border-[#E3E9F0] pb-safe"
      >
        <div className="grid grid-cols-3 items-center h-[62px] px-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
              activeTab === 'home' ? 'text-[#375772]' : 'text-[#687586]'
            }`}
          >
            <Home className="w-5 h-5" strokeWidth={activeTab === 'home' ? 2.3 : 1.8} aria-hidden="true" />
            <span className="text-[11px] font-medium">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setReportModalType('lost')}
            aria-label="Report lost or found item"
            className="min-h-[48px] flex items-center justify-center"
          >
            <span className="w-12 h-12 rounded-2xl bg-[#4A6E8C] hover:bg-[#375772] text-white shadow-md flex items-center justify-center transition-transform active:scale-95">
              <Plus className="w-6 h-6" strokeWidth={2.4} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('returned');
              scrollToFeed();
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
              activeTab === 'returned' ? 'text-[#257A5B]' : 'text-[#687586]'
            }`}
          >
            <CheckCircle2
              className="w-5 h-5"
              strokeWidth={activeTab === 'returned' ? 2.3 : 1.8}
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium">Returned</span>
          </button>
        </div>
      </nav>

      {/* Report Form Modal */}
      {reportModalType && (
        <ReportFormModal
          initialType={reportModalType}
          studentId={studentId}
          onClose={() => setReportModalType(null)}
          onCreated={(createdType) => {
            onToast(
              createdType === 'lost' ? 'Lost item posted.' : 'Found item posted.',
              'success'
            );
            setActiveTab('home');
            void fetchItems();
          }}
        />
      )}

      {/* Item Details Modal */}
      {selectedItem && (
        <ItemDetailsModal
          key={selectedItem.id}
          item={selectedItem}
          allItems={items}
          studentId={studentId}
          focusComment={focusCommentInModal}
          liking={likingIds.has(selectedItem.id)}
          onClose={handleCloseDetails}
          onSelectItem={(target) => handleOpenDetails(target, false)}
          onLike={handleLike}
          onShare={handleShare}
          onOpenNotify={(target) => setNotifyItem(target)}
          onOpenResolve={(target) => setResolveItem(target)}
          onConfirmReport={handleConfirmReport}
          onZoomPhoto={onZoomPhoto}
          onCommentAdded={() => {
            onToast('Comment added.', 'success');
            void fetchItems({ silent: true });
          }}
        />
      )}

      {/* Notify Poster Modal */}
      {notifyItem && (
        <NotifyModal
          item={notifyItem}
          studentId={studentId}
          onClose={() => setNotifyItem(null)}
          onSent={() => onToast('Email notification sent to poster.', 'success')}
        />
      )}

      {/* Resolve PIN Modal */}
      {resolveItem && (
        <ResolvePinModal
          item={resolveItem}
          studentId={studentId}
          onClose={() => setResolveItem(null)}
          onResolved={() => {
            onToast('Item marked as returned.', 'success');
            void fetchItems({ silent: true });
          }}
        />
      )}
    </div>
  );
}
