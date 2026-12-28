import { useCallback, useEffect, useState } from "react";

import {
  deleteCourt,
  getCourts,
  updateCourt,
} from "../../api/adminApi.js";

const INITIAL_FILTERS = {
  status: "",
  region: "",
  type: "",
  env: "",
  searchInput: "",
  searchQuery: "",
};

const INITIAL_PAGINATION = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

export default function useCourts({ showToast } = {}) {
  const [courts, setCourts] = useState([]);
  const [pagination, setPagination] = useState(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [filters, setFilterState] = useState(INITIAL_FILTERS);
  const [page, setPageState] = useState(1);
  const [targetDelete, setTargetDelete] = useState(null);

  const setFilters = useCallback(
    (updates) => {
      const requestFields = [
        "status",
        "region",
        "type",
        "env",
        "searchQuery",
      ];
      const requestChanged = requestFields.some(
        (field) =>
          Object.prototype.hasOwnProperty.call(updates, field) &&
          filters[field] !== updates[field],
      );

      if (requestChanged) {
        setLoading(true);
        setErrorMsg("");
        setPageState(1);
      }

      setFilterState((current) => ({ ...current, ...updates }));
    },
    [filters],
  );

  const setPage = useCallback(
    (nextPage) => {
      const resolvedPage =
        typeof nextPage === "function" ? nextPage(page) : nextPage;
      if (resolvedPage === page) return;

      setLoading(true);
      setErrorMsg("");
      setPageState(resolvedPage);
    },
    [page],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextSearchQuery = filters.searchInput.trim();
      if (nextSearchQuery === filters.searchQuery) return;

      setLoading(true);
      setErrorMsg("");
      setFilterState((current) => ({
        ...current,
        searchQuery: nextSearchQuery,
      }));
      setPageState(1);
    }, 320);

    return () => clearTimeout(timer);
  }, [filters.searchInput, filters.searchQuery]);

  const requestCourts = useCallback(
    () =>
      getCourts({
        status: filters.status,
        region: filters.region,
        courtType: filters.type,
        environment: filters.env,
        search: filters.searchQuery,
        page,
        limit: 10,
      }),
    [
      filters.status,
      filters.region,
      filters.type,
      filters.env,
      filters.searchQuery,
      page,
    ],
  );

  const fetchCourts = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const response = await requestCourts();
      setCourts(response.items || []);
      setPagination(response.pagination || INITIAL_PAGINATION);
    } catch (error) {
      setErrorMsg(error.message || "Không thể tải danh sách sân.");
    } finally {
      setLoading(false);
    }
  }, [requestCourts]);

  useEffect(() => {
    let isCurrentRequest = true;

    const loadCourts = async () => {
      try {
        const response = await requestCourts();
        if (!isCurrentRequest) return;
        setErrorMsg("");
        setCourts(response.items || []);
        setPagination(response.pagination || INITIAL_PAGINATION);
      } catch (error) {
        if (isCurrentRequest) {
          setErrorMsg(error.message || "Không thể tải danh sách sân.");
        }
      } finally {
        if (isCurrentRequest) setLoading(false);
      }
    };

    void loadCourts();
    return () => {
      // Bỏ qua dữ liệu cũ nếu bộ lọc hoặc trang đổi khi request chưa hoàn tất.
      isCurrentRequest = false;
    };
  }, [requestCourts]);

  const resetFilters = useCallback(() => {
    const requestChanged = Object.keys(INITIAL_FILTERS).some(
      (field) =>
        field !== "searchInput" &&
        filters[field] !== INITIAL_FILTERS[field],
    );
    if (requestChanged || page !== 1) {
      setLoading(true);
      setErrorMsg("");
    }
    setFilterState(INITIAL_FILTERS);
    setPageState(1);
  }, [filters, page]);

  const handleQuickStatus = useCallback(
    async (court, nextStatus, successText) => {
      setBusyId(court._id);
      try {
        await updateCourt(court._id, { status: nextStatus });
        showToast?.(successText, "success");
        await fetchCourts();
      } catch (error) {
        showToast?.(
          error.message || "Cập nhật trạng thái thất bại.",
          "error",
        );
      } finally {
        setBusyId(null);
      }
    },
    [fetchCourts, showToast],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!targetDelete) return;

    setBusyId(targetDelete._id);
    try {
      await deleteCourt(targetDelete._id);
      showToast?.(
        `Đã ngưng hoạt động sân "${targetDelete.name}".`,
        "success",
      );
      setTargetDelete(null);
      await fetchCourts();
    } catch (error) {
      showToast?.(error.message || "Không thể ngưng hoạt động sân.", "error");
    } finally {
      setBusyId(null);
    }
  }, [fetchCourts, showToast, targetDelete]);

  const hasActiveFilters = Boolean(
    filters.region || filters.type || filters.env || filters.searchQuery,
  );

  return {
    courts,
    pagination,
    loading,
    errorMsg,
    busyId,
    filters,
    setFilters,
    page,
    setPage,
    fetchCourts,
    resetFilters,
    handleQuickStatus,
    targetDelete,
    setTargetDelete,
    handleConfirmDelete,
    hasActiveFilters,
  };
}