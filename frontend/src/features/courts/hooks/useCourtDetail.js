import { useCallback, useEffect, useState } from "react";

import { courtApi } from "../api/courtApi";
import { getTodayDateKey } from "../utils/courtDetailHelpers";

export function useCourtDetail(courtId, { isAuthenticated = false } = {}) {
  const [court, setCourt] = useState(null);
  const [similarCourts, setSimilarCourts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedDate, setSelectedDate] = useState(() => getTodayDateKey());
  const [bookedSlots, setBookedSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");

  const [savedInWishlist, setSavedInWishlist] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const isSaved = Boolean(courtId && isAuthenticated && savedInWishlist);

  // 1. Load chi tiết sân + 4 sân tương tự cùng region (ưu tiên cùng city)
  useEffect(() => {
    if (!courtId) return;
    let cancelled = false;

    const loadDetail = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await courtApi.getCourtById(courtId);
        if (cancelled) return;
        const courtData = res.court;
        setCourt(courtData);

        try {
          const listRes = await courtApi.getCourts({
            region: courtData.region,
            status: "AVAILABLE",
            limit: 8,
          });
          if (cancelled) return;
          const targetCity = String(
            courtData.address?.city || "",
          ).toLowerCase();
          const candidates = (listRes.items || []).filter(
            (item) => String(item._id) !== String(courtData._id),
          );
          candidates.sort((a, b) => {
            const aSame =
              targetCity &&
              String(a.address?.city || "").toLowerCase() === targetCity;
            const bSame =
              targetCity &&
              String(b.address?.city || "").toLowerCase() === targetCity;
            return Number(bSame) - Number(aSame);
          });
          setSimilarCourts(candidates.slice(0, 4));
        } catch {
          if (!cancelled) setSimilarCourts([]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Không tải được thông tin sân");
          setCourt(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [courtId]);

  // 2. Load khung giờ đã đặt mỗi khi đổi ngày chơi
  useEffect(() => {
    if (!courtId || !selectedDate) return;
    let cancelled = false;

    const loadSlots = async () => {
      setSlotsLoading(true);
      setSlotsError("");
      try {
        const res = await courtApi.getBookedSlots(courtId, selectedDate);
        if (!cancelled) setBookedSlots(res.slots || []);
      } catch (err) {
        if (!cancelled) {
          setBookedSlots([]);
          setSlotsError(err.message || "Không tải được lịch trống");
        }
      } finally {
        if (!cancelled) setSlotsLoading(false);
      }
    };

    loadSlots();
    return () => {
      cancelled = true;
    };
  }, [courtId, selectedDate]);

  // 3. Kiểm tra sân có nằm trong Wishlist chưa (chỉ gọi khi đã đăng nhập)
  useEffect(() => {
    if (!courtId || !isAuthenticated) return;
    let cancelled = false;

    const loadWishlistState = async () => {
      try {
        const res = await courtApi.getMyWishlist();
        if (cancelled) return;
        const found = (res.items || []).some(
          (doc) => String(doc.itemId?._id || doc.itemId) === String(courtId),
        );
        setSavedInWishlist(found);
      } catch {
        if (!cancelled) setSavedInWishlist(false);
      }
    };

    loadWishlistState();
    return () => {
      cancelled = true;
    };
  }, [courtId, isAuthenticated]);

  const toggleWishlist = useCallback(async () => {
    if (!courtId || wishlistBusy) return { ok: false };
    setWishlistBusy(true);
    try {
      if (isSaved) {
        await courtApi.removeCourtFromWishlist(courtId);
        setSavedInWishlist(false);
        return { ok: true, saved: false };
      }
      await courtApi.addCourtToWishlist(courtId);
      setSavedInWishlist(true);
      return { ok: true, saved: true };
    } catch (err) {
      if (err.status === 409) {
        setSavedInWishlist(true);
        return { ok: true, saved: true };
      }
      if (err.status === 404) {
        setSavedInWishlist(false);
        return { ok: true, saved: false };
      }
      return { ok: false, status: err.status, message: err.message };
    } finally {
      setWishlistBusy(false);
    }
  }, [courtId, isSaved, wishlistBusy]);

  return {
    court,
    similarCourts,
    loading,
    error,
    selectedDate,
    setSelectedDate,
    bookedSlots,
    slotsLoading,
    slotsError,
    isSaved,
    wishlistBusy,
    toggleWishlist,
  };
}

// import { useCallback, useEffect, useState } from "react";
// import { courtApi } from "../api/courtApi";
// import { getTodayDateKey } from "../utils/courtDetailHelpers";

// export function useCourtDetail(courtId, { isAuthenticated = false } = {}) {
//   const [court, setCourt] = useState(null);
//   const [similarCourts, setSimilarCourts] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   const [selectedDate, setSelectedDate] = useState(() => getTodayDateKey());
//   const [bookedSlots, setBookedSlots] = useState([]);
//   const [slotsLoading, setSlotsLoading] = useState(false);
//   const [slotsError, setSlotsError] = useState("");

//   const [isSaved, setIsSaved] = useState(false);
//   const [wishlistBusy, setWishlistBusy] = useState(false);

//   useEffect(() => {
//     if (!courtId) return;
//     let cancelled = false;

//     const loadDetail = async () => {
//       setLoading(true);
//       setError("");
//       try {
//         const res = await courtApi.getCourtById(courtId);
//         if (cancelled) return;
//         const courtData = res.court || res.data?.court;
//         setCourt(courtData || null);

//         if (!courtData) return;

//         try {
//           const listRes = await courtApi.getCourts({
//             region: courtData.region,
//             status: "AVAILABLE",
//             limit: 8,
//           });
//           if (cancelled) return;
//           const rawItems = listRes.items || listRes.courts || [];
//           const targetCity = String(courtData.address?.city || "").toLowerCase();
//           const candidates = rawItems.filter(
//             (item) => String(item._id) !== String(courtData._id),
//           );
//           candidates.sort((a, b) => {
//             const aSame =
//               targetCity &&
//               String(a.address?.city || "").toLowerCase() === targetCity;
//             const bSame =
//               targetCity &&
//               String(b.address?.city || "").toLowerCase() === targetCity;
//             return Number(bSame) - Number(aSame);
//           });
//           setSimilarCourts(candidates.slice(0, 4));
//         } catch {
//           if (!cancelled) setSimilarCourts([]);
//         }
//       } catch (err) {
//         if (!cancelled) {
//           setError(err.message || "Không tải được thông tin sân.");
//           setCourt(null);
//         }
//       } finally {
//         if (!cancelled) setLoading(false);
//       }
//     };

//     loadDetail();
//     return () => {
//       cancelled = true;
//     };
//   }, [courtId]);

//   useEffect(() => {
//     if (!courtId || !selectedDate) return;
//     let cancelled = false;

//     const loadSlots = async () => {
//       setSlotsLoading(true);
//       setSlotsError("");
//       try {
//         const res = await courtApi.getBookedSlots(courtId, selectedDate);
//         if (!cancelled) {
//           setBookedSlots(res.slots || res.bookedSlots || []);
//         }
//       } catch (err) {
//         if (!cancelled) {
//           setBookedSlots([]);
//           setSlotsError(err.message || "Không tải được lịch trống.");
//         }
//       } finally {
//         if (!cancelled) setSlotsLoading(false);
//       }
//     };

//     loadSlots();
//     return () => {
//       cancelled = true;
//     };
//   }, [courtId, selectedDate]);

//   useEffect(() => {
//     if (!courtId || !isAuthenticated) {
//       setIsSaved(false);
//       return;
//     }
//     let cancelled = false;

//     const loadWishlist = async () => {
//       try {
//         const res = await courtApi.getMyWishlist();
//         if (cancelled) return;
//         const found = (res.items || []).some(
//           (doc) => String(doc.itemId?._id || doc.itemId) === String(courtId),
//         );
//         setIsSaved(found);
//       } catch {
//         if (!cancelled) setIsSaved(false);
//       }
//     };

//     loadWishlist();
//     return () => {
//       cancelled = true;
//     };
//   }, [courtId, isAuthenticated]);

//   const toggleWishlist = useCallback(async () => {
//     if (!courtId || wishlistBusy) return { ok: false };
//     setWishlistBusy(true);
//     try {
//       if (isSaved) {
//         await courtApi.removeCourtFromWishlist(courtId);
//         setIsSaved(false);
//         return { ok: true, saved: false };
//       }
//       await courtApi.addCourtToWishlist(courtId);
//       setIsSaved(true);
//       return { ok: true, saved: true };
//     } catch (err) {
//       if (err.status === 409) {
//         setIsSaved(true);
//         return { ok: true, saved: true };
//       }
//       if (err.status === 404) {
//         setIsSaved(false);
//         return { ok: true, saved: false };
//       }
//       return { ok: false, status: err.status, message: err.message };
//     } finally {
//       setWishlistBusy(false);
//     }
//   }, [courtId, isSaved, wishlistBusy]);

//   return {
//     court,
//     similarCourts,
//     loading,
//     error,
//     selectedDate,
//     setSelectedDate,
//     bookedSlots,
//     slotsLoading,
//     slotsError,
//     isSaved,
//     wishlistBusy,
//     toggleWishlist,
//   };
// }
