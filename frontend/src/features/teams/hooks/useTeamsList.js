import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { teamApi } from "../api/teamApi";
import { useToast } from "./useToast";

export function useTeamsList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast, showToast } = useToast();

  const search = searchParams.get("search") || "";
  const skillFilter = searchParams.get("skillLevel") || "";
  const recruitingOnly = searchParams.get("isRecruiting") === "true";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [searchInput, setSearchInput] = useState(search);
  const [refreshTick, setRefreshTick] = useState(0);
  const fetchKey = `${search}|${skillFilter}|${recruitingOnly}|${page}|${refreshTick}`;

  const [listState, setListState] = useState({
    key: "",
    items: [],
    pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
  });

  const [showCreate, setShowCreate] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  const loading = listState.key !== fetchKey;

  useEffect(() => {
    let cancelled = false;
    const params = { page, limit: 12 };
    if (search) params.search = search;
    if (skillFilter) params.skillLevel = skillFilter;
    if (recruitingOnly) params.isRecruiting = "true";

    teamApi
      .getTeams(params)
      .then((res) => {
        if (cancelled) return;
        const items = res.items || res.teams || [];
        setListState({
          key: fetchKey,
          items,
          pagination: res.pagination || {
            page,
            limit: 12,
            total: items.length,
            totalPages: 1,
          },
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setListState((prev) => ({ ...prev, key: fetchKey }));
        showToast("error", err?.message || "Không tải được danh sách đội bóng");
      });

    return () => {
      cancelled = true;
    };
  }, [fetchKey, page, search, skillFilter, recruitingOnly, showToast]);

  const updateFilters = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === "" || v === false || v === null || v === undefined) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    if (!("page" in patch)) next.set("page", "1");
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilters({ search: searchInput.trim() });
  };

  const handleCreateTeam = async (payload) => {
    setCreateLoading(true);
    try {
      const res = await teamApi.createTeam(payload);
      const newTeamId = res?.team?._id || res?.data?._id;
      setShowCreate(false);
      showToast("success", "Tạo đội bóng thành công!");
      if (newTeamId) {
        navigate(`/teams/${newTeamId}`);
      } else {
        setRefreshTick((n) => n + 1);
      }
    } catch (err) {
      showToast("error", err?.message || "Không tạo được đội bóng");
    } finally {
      setCreateLoading(false);
    }
  };

  return {
    teams: listState.items,
    pagination: listState.pagination,
    loading,
    searchInput,
    setSearchInput,
    skillFilter,
    recruitingOnly,
    page,
    showCreate,
    setShowCreate,
    createLoading,
    toast,
    updateFilters,
    handleSearchSubmit,
    handleCreateTeam,
  };
}
