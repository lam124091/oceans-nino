import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Check,
  ChevronRight,
  CreditCard,
  Info,
  Loader2,
  Mail,
  Phone,
  Smartphone,
  Sparkles,
  Tag,
  User,
  Wallet,
  X,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import AppHeader from "../../../components/AppHeader";
import { formatVnd } from "../../../utils/courtShared";
import { useAuthStore } from "../../auth/store/authStore.js";
import { courtApi } from "../../courts/api/courtApi";
import { bookingApi } from "../api/bookingApi";
import CheckoutSuccessView from "../components/CheckoutSuccessView";
import CheckoutSummaryCard from "../components/CheckoutSummaryCard";
import {
  calculateCheckoutAmounts,
  isValidEmail,
  isValidPhoneVi,
  normalizePhone,
  parseCheckoutParams,
  PAYMENT_METHOD_OPTIONS,
  resolveDiscountFromPromoResponse,
} from "../utils/checkoutHelpers";

import "./CheckoutPage.css";

const METHOD_ICONS = {
  VNPAY: CreditCard,
  MOMO: Smartphone,
  COD: Banknote,
};

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toastTimerRef = useRef(null);
  const contactDirtyRef = useRef({
    fullName: false,
    phone: false,
    email: false,
  });

  const user = useAuthStore((state) => state.user);
  const account = useAuthStore((state) => state.account);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logOut = useAuthStore((state) => state.logOut);

  const bookingParams = useMemo(
    () => parseCheckoutParams(searchParams),
    [searchParams],
  );

  // Court state
  const [courtState, setCourtState] = useState({
    courtId: null,
    court: null,
    error: "",
  });

  const courtLoading =
    Boolean(bookingParams.courtId) &&
    courtState.courtId !== bookingParams.courtId;
  const court =
    bookingParams.courtId && courtState.courtId === bookingParams.courtId
      ? courtState.court
      : null;
  const courtError = !bookingParams.courtId
    ? "Thiếu thông tin sân bóng để thanh toán."
    : courtState.courtId === bookingParams.courtId
      ? courtState.error
      : "";

  // Contact form (pre-filled from authStore + /players/me)
  const [contact, setContact] = useState(() => ({
    fullName: user?.name || user?.fullName || "",
    phone: user?.phone || "",
    email: account?.email || user?.email || "",
  }));
  const [contactErrors, setContactErrors] = useState({});

  // Promotion
  const [promoInput, setPromoInput] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null); // { code, discountAmount, promotion }

  // Payment choice
  const [paymentMethod, setPaymentMethod] = useState("VNPAY");
  const [paymentType, setPaymentType] = useState("FULL");

  // Submit & UI feedback
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdResult, setCreatedResult] = useState(null); // { booking, payment }
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2600);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Load court details
  useEffect(() => {
    const targetId = bookingParams.courtId;
    if (!targetId) return;

    let cancelled = false;
    courtApi
      .getCourtById(targetId)
      .then((res) => {
        if (cancelled) return;
        const courtData = res.court || res.data?.court || null;
        setCourtState({
          courtId: targetId,
          court: courtData,
          error: courtData ? "" : "Không tìm thấy thông tin sân bóng.",
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setCourtState({
          courtId: targetId,
          court: null,
          error: err.message || "Không tải được thông tin sân bóng.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [bookingParams.courtId]);

  // Silently hydrate phone/name from GET /api/players/me
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    bookingApi
      .getMyPlayerProfile()
      .then((res) => {
        if (cancelled) return;
        const profileUser = res.user || res.player?.userId || {};
        const profileAccount = res.account || profileUser.accountId || {};

        setContact((prev) => ({
          fullName:
            contactDirtyRef.current.fullName || prev.fullName
              ? prev.fullName
              : profileUser.name || profileUser.fullName || "",
          phone:
            contactDirtyRef.current.phone || prev.phone
              ? prev.phone
              : profileUser.phone || "",
          email:
            contactDirtyRef.current.email || prev.email
              ? prev.email
              : profileAccount.email || profileUser.email || "",
        }));
      })
      .catch(() => {
        // Fallback smoothly to authStore values
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const handleLogout = async () => {
    try {
      await logOut?.();
      navigate("/log-in");
    } catch (err) {
      showToast(err?.message || "Đăng xuất thất bại.");
    }
  };

  // Match your CourtDetailPage <AppHeader /> props here if names differ
  const renderHeader = () => (
    <AppHeader
      user={user}
      account={account}
      isAuthenticated={isAuthenticated}
      onLogout={handleLogout}
    />
  );

  // Calculations
  const subTotal = useMemo(() => {
    if (!court || !bookingParams.hasValidRange) return 0;
    return Math.round(
      bookingParams.durationHours * Number(court.pricePerHour || 0),
    );
  }, [court, bookingParams.hasValidRange, bookingParams.durationHours]);

  const amounts = useMemo(
    () =>
      calculateCheckoutAmounts({
        subTotal,
        discountAmount: appliedPromo?.discountAmount || 0,
        paymentType,
      }),
    [subTotal, appliedPromo?.discountAmount, paymentType],
  );

  const handleContactChange = (field, value) => {
    contactDirtyRef.current[field] = true;
    setContact((prev) => ({ ...prev, [field]: value }));
    if (contactErrors[field]) {
      setContactErrors((prev) => ({ ...prev, [field]: "" }));
    }
    setSubmitError("");
  };

  // Luật #3: chọn COD -> bắt buộc trả FULL 100%, khóa DEPOSIT 30%
  const handlePaymentMethodChange = (nextMethod) => {
    setPaymentMethod(nextMethod);
    if (nextMethod === "COD" && paymentType === "DEPOSIT") {
      setPaymentType("FULL");
    }
    setSubmitError("");
  };

  const handleApplyPromo = async (e) => {
    if (e) e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError("Vui lòng nhập mã giảm giá.");
      return;
    }

    setPromoBusy(true);
    setPromoError("");
    try {
      const res = await bookingApi.validatePromotion({
        code,
        orderValue: subTotal,
      });
      const resolved = resolveDiscountFromPromoResponse(res, subTotal);
      setAppliedPromo({
        code: resolved.code || code,
        discountAmount: resolved.discountAmount,
        promotion: resolved.promotion,
      });
      setPromoInput(resolved.code || code);
      showToast(
        `Áp dụng mã ${resolved.code || code} (−${formatVnd(resolved.discountAmount)})`,
      );
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err.message || "Mã giảm giá không hợp lệ hoặc đã hết hạn.");
    } finally {
      setPromoBusy(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoError("");
  };

  const validateContact = () => {
    const errs = {};
    if (!contact.fullName.trim()) {
      errs.fullName = "Vui lòng nhập họ tên người liên hệ.";
    }
    if (!contact.phone.trim()) {
      errs.phone = "Vui lòng nhập số điện thoại.";
    } else if (!isValidPhoneVi(contact.phone)) {
      errs.phone = "Số điện thoại chưa đúng định dạng (VD: 0901234567).";
    }
    if (!isValidEmail(contact.email)) {
      errs.email = "Email chưa đúng định dạng.";
    }
    setContactErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const courtUnavailable = Boolean(court && court.status !== "AVAILABLE");
  const canSubmit =
    Boolean(court) &&
    bookingParams.hasValidRange &&
    !bookingParams.isPastStart &&
    !courtUnavailable;

  const disabledReason = courtUnavailable
    ? court.status === "MAINTENANCE"
      ? "Sân đang bảo trì, tạm ngưng nhận đặt."
      : "Sân đã ngưng hoạt động."
    : !bookingParams.hasValidRange
      ? "Khung giờ hoặc ngày chơi chưa hợp lệ."
      : bookingParams.isPastStart
        ? "Khung giờ đã qua. Vui lòng quay lại trang sân chọn giờ khác."
        : "";

  const handleSubmit = async () => {
    if (!canSubmit || submitting) return;
    if (!validateContact()) {
      setSubmitError("Vui lòng kiểm tra lại thông tin người liên hệ.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const payload = {
        courtId: court._id,
        startTime: bookingParams.startIso,
        endTime: bookingParams.endIso,
        type: bookingParams.type,
        playerCount: bookingParams.playerCount,
        practiceId: bookingParams.practiceId,
        matchRequestId: bookingParams.matchRequestId,
        matchId: bookingParams.matchId,
        contactInfo: {
          fullName: contact.fullName.trim(),
          phone: normalizePhone(contact.phone),
          email: contact.email.trim(),
        },
        promotionCode: appliedPromo?.code || "",
        paymentType: amounts.effectiveType,
        paymentMethod,
      };

      const res = await bookingApi.createBooking(payload);
      setCreatedResult({
        booking: res.booking || res.data?.booking,
        payment: res.payment || res.data?.payment,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(err.message || "Tạo yêu cầu đặt sân thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyBookingId = async (id) => {
    try {
      await navigator.clipboard.writeText(String(id || ""));
      showToast("Đã sao chép mã đơn!");
    } catch {
      showToast("Không sao chép được mã đơn.");
    }
  };

  const renderToast = () =>
    toast ? (
      <div className="co-toast" role="status">
        <Check size={16} />
        <span>{toast}</span>
      </div>
    ) : null;

  // Loading state
  if (courtLoading) {
    return (
      <div className="co-page-shell">
        {renderHeader()}
        <main className="co-main">
          <div className="co-skel-line is-sm co-shimmer" />
          <div className="co-skel-line is-lg co-shimmer" />
          <div className="co-layout">
            <div className="co-skel-left">
              <div className="co-skel-card is-md co-shimmer" />
              <div className="co-skel-card is-sm co-shimmer" />
              <div className="co-skel-card is-lg co-shimmer" />
            </div>
            <div className="co-skel-card is-summary co-shimmer" />
          </div>
        </main>
      </div>
    );
  }

  // Missing court or invalid params
  if (courtError || !court || !bookingParams.hasValidRange) {
    return (
      <div className="co-page-shell">
        {renderHeader()}
        <main className="co-main">
          <div className="co-state-box">
            <AlertTriangle size={34} />
            <h2>Không thể mở trang thanh toán</h2>
            <p>
              {courtError ||
                "Đường dẫn thiếu ngày hoặc khung giờ đặt sân hợp lệ."}
            </p>
            <div className="co-state-actions">
              {bookingParams.courtId && (
                <Link
                  to={`/courts/${bookingParams.courtId}`}
                  className="co-btn-outline"
                >
                  <ArrowLeft size={15} />
                  <span>Chọn lại khung giờ</span>
                </Link>
              )}
              <Link to="/" className="co-btn-ghost">
                Về trang chủ
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Created booking confirmation
  if (createdResult?.booking) {
    return (
      <div className="co-page-shell">
        {renderHeader()}
        <main className="co-main">
          <CheckoutSuccessView
            booking={createdResult.booking}
            payment={createdResult.payment}
            court={court}
            bookingParams={bookingParams}
            onCopyId={handleCopyBookingId}
          />
        </main>
        {renderToast()}
      </div>
    );
  }

  const hasContext = Boolean(
    bookingParams.practiceId ||
    bookingParams.matchRequestId ||
    bookingParams.matchId,
  );

  return (
    <div className="co-page-shell">
      {renderHeader()}

      <main className="co-main">
        <nav className="co-breadcrumb" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link>
          <ChevronRight size={14} />
          <Link to={`/courts/${court._id}`}>{court.name}</Link>
          <ChevronRight size={14} />
          <span className="is-current">Xác nhận đặt sân</span>
        </nav>

        <div className="co-page-head">
          <div>
            <Link to={`/courts/${court._id}`} className="co-back-link">
              <ArrowLeft size={15} />
              <span>Quay lại chọn giờ</span>
            </Link>
            <h1 className="co-title">Xác nhận & Thanh toán</h1>
          </div>

          <ol className="co-steps" aria-label="Tiến trình đặt sân">
            <li className="is-done">
              <span className="co-step-dot">
                <Check size={13} />
              </span>
              <span>Chọn sân & giờ</span>
            </li>
            <li className="is-active">
              <span className="co-step-dot">2</span>
              <span>Thanh toán</span>
            </li>
            <li>
              <span className="co-step-dot">3</span>
              <span>Chờ duyệt</span>
            </li>
          </ol>
        </div>

        {(hasContext || disabledReason) && (
          <div className="co-alerts">
            {hasContext && (
              <div className="co-banner is-info">
                <Sparkles size={16} />
                <span>
                  {bookingParams.practiceId
                    ? "Đơn đặt sân này sẽ tự động liên kết với buổi tập đội của bạn."
                    : "Đơn đặt sân này sẽ tự động liên kết với kèo / trận đấu của bạn."}
                </span>
              </div>
            )}

            {disabledReason && (
              <div className="co-banner is-error">
                <AlertTriangle size={16} />
                <span>{disabledReason}</span>
                <Link to={`/courts/${court._id}`} className="co-banner__action">
                  Đổi giờ khác
                </Link>
              </div>
            )}
          </div>
        )}

        <div className="co-layout">
          <div className="co-left">
            {/* Section 1: Contact Info */}
            <section className="co-card">
              <div className="co-card__head">
                <span className="co-card__icon">
                  <User size={18} />
                </span>
                <div>
                  <h2>Thông tin người liên hệ</h2>
                  <p>Admin sẽ liên hệ theo số này nếu cần hỗ trợ nhận sân.</p>
                </div>
              </div>

              <div className="co-form-grid">
                <div className="co-field co-span-2">
                  <label htmlFor="co-fullname">
                    Họ và tên <span className="co-req">*</span>
                  </label>
                  <div className="co-input-wrap">
                    <User size={16} />
                    <input
                      id="co-fullname"
                      type="text"
                      placeholder="VD: Nguyễn Văn A"
                      value={contact.fullName}
                      className={contactErrors.fullName ? "is-invalid" : ""}
                      onChange={(e) =>
                        handleContactChange("fullName", e.target.value)
                      }
                    />
                  </div>
                  {contactErrors.fullName && (
                    <span className="co-field-err">
                      {contactErrors.fullName}
                    </span>
                  )}
                </div>

                <div className="co-field">
                  <label htmlFor="co-phone">
                    Số điện thoại <span className="co-req">*</span>
                  </label>
                  <div className="co-input-wrap">
                    <Phone size={16} />
                    <input
                      id="co-phone"
                      type="tel"
                      placeholder="VD: 0901234567"
                      value={contact.phone}
                      className={contactErrors.phone ? "is-invalid" : ""}
                      onChange={(e) =>
                        handleContactChange("phone", e.target.value)
                      }
                    />
                  </div>
                  {contactErrors.phone && (
                    <span className="co-field-err">{contactErrors.phone}</span>
                  )}
                </div>

                <div className="co-field">
                  <label htmlFor="co-email">Email nhận thông báo</label>
                  <div className="co-input-wrap">
                    <Mail size={16} />
                    <input
                      id="co-email"
                      type="email"
                      placeholder="email@example.com"
                      value={contact.email}
                      className={contactErrors.email ? "is-invalid" : ""}
                      onChange={(e) =>
                        handleContactChange("email", e.target.value)
                      }
                    />
                  </div>
                  {contactErrors.email && (
                    <span className="co-field-err">{contactErrors.email}</span>
                  )}
                </div>
              </div>
            </section>

            {/* Section 2: Promotion */}
            <section className="co-card">
              <div className="co-card__head">
                <span className="co-card__icon">
                  <Tag size={18} />
                </span>
                <div>
                  <h2>Mã giảm giá</h2>
                  <p>Nhập mã khuyến mãi hợp lệ để giảm trực tiếp vào đơn.</p>
                </div>
              </div>

              <form className="co-promo-row" onSubmit={handleApplyPromo}>
                <div className="co-input-wrap co-promo-input">
                  <Tag size={16} />
                  <input
                    type="text"
                    placeholder="VD: HOOP10, SUMMER50K"
                    value={promoInput}
                    disabled={promoBusy}
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase());
                      if (promoError) setPromoError("");
                    }}
                  />
                </div>

                <button
                  type="submit"
                  className="co-btn-outline"
                  disabled={promoBusy || !promoInput.trim() || subTotal <= 0}
                >
                  {promoBusy ? (
                    <>
                      <Loader2 size={15} className="co-spin" />
                      <span>Đang kiểm tra</span>
                    </>
                  ) : (
                    <span>Áp dụng</span>
                  )}
                </button>
              </form>

              {promoError && <p className="co-field-err">{promoError}</p>}

              {appliedPromo && (
                <div className="co-promo-applied">
                  <div>
                    <strong>{appliedPromo.code}</strong>
                    <span>
                      Đã giảm {formatVnd(appliedPromo.discountAmount)} cho đơn
                      này
                    </span>
                  </div>
                  <button
                    type="button"
                    className="co-promo-remove"
                    onClick={handleRemovePromo}
                    aria-label="Bỏ mã giảm giá"
                  >
                    <X size={15} />
                    <span>Bỏ mã</span>
                  </button>
                </div>
              )}
            </section>

            {/* Section 3: Payment method & type */}
            <section className="co-card">
              <div className="co-card__head">
                <span className="co-card__icon">
                  <Wallet size={18} />
                </span>
                <div>
                  <h2>Phương thức & Hình thức thanh toán</h2>
                  <p>
                    Đặt cọc 30% chỉ áp dụng với thanh toán online (VNPay /
                    MoMo).
                  </p>
                </div>
              </div>

              <div
                className="co-method-list"
                role="radiogroup"
                aria-label="Phương thức thanh toán"
              >
                {PAYMENT_METHOD_OPTIONS.map((opt) => {
                  const Icon = METHOD_ICONS[opt.value] || CreditCard;
                  const active = paymentMethod === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`co-method-card ${active ? "is-active" : ""}`}
                      onClick={() => handlePaymentMethodChange(opt.value)}
                    >
                      <span className="co-radio-circle">
                        {active && <span className="co-radio-dot" />}
                      </span>
                      <span className="co-method-icon">
                        <Icon size={18} />
                      </span>
                      <span className="co-method-text">
                        <strong>{opt.label}</strong>
                        <span>{opt.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {!amounts.isFree && (
                <div className="co-paytype-wrap">
                  <span className="co-sub-label">Chọn mức thanh toán</span>
                  <div
                    className="co-paytype-grid"
                    role="radiogroup"
                    aria-label="Hình thức thanh toán"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentType === "FULL"}
                      className={`co-paytype-card ${paymentType === "FULL" ? "is-active" : ""}`}
                      onClick={() => setPaymentType("FULL")}
                    >
                      <div className="co-paytype-top">
                        <strong>Trả đủ 100%</strong>
                        <span className="co-paytype-amt">
                          {formatVnd(amounts.totalPrice)}
                        </span>
                      </div>
                      <span className="co-paytype-desc">
                        Hoàn tất toàn bộ giá trị đơn ngay.
                      </span>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentType === "DEPOSIT"}
                      disabled={paymentMethod === "COD"}
                      className={`co-paytype-card ${paymentType === "DEPOSIT" ? "is-active" : ""} ${paymentMethod === "COD" ? "is-disabled" : ""}`}
                      onClick={() => {
                        if (paymentMethod !== "COD") setPaymentType("DEPOSIT");
                      }}
                    >
                      <div className="co-paytype-top">
                        <strong>Đặt cọc 30%</strong>
                        <span className="co-paytype-amt">
                          {formatVnd(amounts.depositAmount)}
                        </span>
                      </div>
                      <span className="co-paytype-desc">
                        {paymentMethod === "COD"
                          ? "Không áp dụng cho COD — hãy chọn VNPay hoặc MoMo."
                          : `Trả nốt ${formatVnd(amounts.totalPrice - amounts.depositAmount)} tại sân.`}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              <div className="co-policy-note">
                <Info size={16} />
                <div>
                  <strong>Lưu ý hủy đơn:</strong> Hủy miễn phí khi đơn còn chờ
                  duyệt. Sau khi đã xác nhận (<em>CONFIRMED</em>), tự hủy trước
                  giờ chơi sẽ giữ lại phí 30% (hoàn 70% nếu đã trả đủ); trường
                  hợp Admin hủy sẽ hoàn 100%.
                </div>
              </div>
            </section>

            {submitError && (
              <div className="co-banner is-error">
                <AlertTriangle size={16} />
                <span>{submitError}</span>
                <Link to={`/courts/${court._id}`} className="co-banner__action">
                  Xem lại lịch sân
                </Link>
              </div>
            )}
          </div>

          <div className="co-right">
            <CheckoutSummaryCard
              court={court}
              bookingParams={bookingParams}
              appliedPromo={appliedPromo}
              amounts={amounts}
              paymentMethod={paymentMethod}
              submitting={submitting}
              canSubmit={canSubmit}
              disabledReason={disabledReason}
              onSubmit={handleSubmit}
            />
          </div>
        </div>
      </main>

      {renderToast()}
    </div>
  );
}
