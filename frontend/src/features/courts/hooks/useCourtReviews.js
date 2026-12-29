import { useCallback, useEffect, useMemo, useState } from "react";

import { courtApi } from "../api/courtApi";

export function useCourtReviews(courtId, { limit = 6 } = {}) {
  const [items, setItems] = useState([]);
  const [ratingStats, setRatingStats] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit,
    total: 0,
    totalPages: 1,
  });
  const [filterMode, setFilterMode] = useState("ALL"); // "ALL" | "MEDIA"
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!courtId) return;
    let cancelled = false;

    const loadFirstPage = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await courtApi.getCourtReviews(courtId, { page: 1, limit });
        if (cancelled) return;
        setItems(res.items || res.reviews || []);
        if (res.ratingStats) setRatingStats(res.ratingStats);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        if (!cancelled) {
          setItems([]);
          setError(err.message || "Không tải được đánh giá sân.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadFirstPage();
    return () => {
      cancelled = true;
    };
  }, [courtId, limit]);

  const loadMore = useCallback(async () => {
    if (loadingMore || pagination.page >= pagination.totalPages) return;
    setLoadingMore(true);
    try {
      const nextPage = pagination.page + 1;
      const res = await courtApi.getCourtReviews(courtId, {
        page: nextPage,
        limit,
      });
      setItems((prev) => [...prev, ...(res.items || res.reviews || [])]);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(err.message || "Không tải thêm được đánh giá.");
    } finally {
      setLoadingMore(false);
    }
  }, [courtId, limit, loadingMore, pagination]);

  const mediaCount = useMemo(
    () =>
      items.filter((rev) => Array.isArray(rev.media) && rev.media.length > 0)
        .length,
    [items],
  );

  const visibleItems = useMemo(() => {
    if (filterMode !== "MEDIA") return items;
    return items.filter(
      (rev) => Array.isArray(rev.media) && rev.media.length > 0,
    );
  }, [items, filterMode]);

  return {
    items: visibleItems,
    allLoadedCount: items.length,
    mediaCount,
    ratingStats,
    pagination,
    hasMore: pagination.page < pagination.totalPages,
    filterMode,
    setFilterMode,
    loading,
    loadingMore,
    error,
    loadMore,
  };
}
