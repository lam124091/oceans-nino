import { useCallback, useState } from "react";

import { createCourt, updateCourt } from "../../api/adminApi.js";
import { createEmptyForm, toMinutes } from "../utils/courtHelpers";

export default function useCourtForm({
  fetchCourts,
  page,
  setPage,
  showToast,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourt, setEditingCourt] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const openCreateModal = useCallback(() => {
    setEditingCourt(null);
    setForm(createEmptyForm());
    setFormError("");
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((court) => {
    setEditingCourt(court);
    setForm({
      name: court.name || "",
      region: court.region || "SOUTH",
      environment: court.environment || "OUTDOOR",
      courtType: court.courtType || "5x5",
      pricePerHour:
        court.pricePerHour !== undefined ? String(court.pricePerHour) : "",
      status: court.status || "AVAILABLE",
      openTime: court.operatingHours?.openTime || "06:00",
      closeTime: court.operatingHours?.closeTime || "22:00",
      street: court.address?.street || "",
      ward: court.address?.ward || "",
      city: court.address?.city || "",
      province: court.address?.province || "",
      description: court.description || "",
      images:
        Array.isArray(court.images) && court.images.length > 0
          ? court.images.map((image) => ({
              url: image.url || "",
              publicId: image.publicId || null,
            }))
          : [{ url: "", publicId: null }],
    });
    setFormError("");
    setModalOpen(true);
  }, []);

  const updateField = useCallback((key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  }, []);

  const updateImageUrl = useCallback((index, value) => {
    setForm((current) => ({
      ...current,
      images: current.images.map((image, imageIndex) =>
        imageIndex === index ? { ...image, url: value } : image,
      ),
    }));
  }, []);

  const addImageRow = useCallback(() => {
    setForm((current) => ({
      ...current,
      images: [...current.images, { url: "", publicId: null }],
    }));
  }, []);

  const removeImageRow = useCallback((index) => {
    setForm((current) => {
      const images = current.images.filter(
        (_image, imageIndex) => imageIndex !== index,
      );
      return {
        ...current,
        images: images.length > 0 ? images : [{ url: "", publicId: null }],
      };
    });
  }, []);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      setFormError("");

      const name = form.name.trim();
      const price = Number(form.pricePerHour);
      const street = form.street.trim();
      const ward = form.ward.trim();
      const city = form.city.trim();
      const province = form.province.trim();

      // Kiểm tra dữ liệu trước khi tạo payload gửi lên API.
      if (!name) return setFormError("Vui lòng nhập tên sân.");
      if (form.pricePerHour === "" || Number.isNaN(price) || price < 0) {
        return setFormError("Giá thuê/giờ phải là số >= 0.");
      }
      if (!street || !ward || !city || !province) {
        return setFormError(
          "Vui lòng điền đủ số nhà/đường, phường/xã, quận/huyện và tỉnh/thành.",
        );
      }

      const openMin = toMinutes(form.openTime);
      const closeMin = toMinutes(form.closeTime);
      if (openMin < 0 || closeMin < 0 || openMin >= closeMin) {
        return setFormError("Giờ đóng cửa phải sau giờ mở cửa.");
      }

      const payload = {
        name,
        region: form.region,
        environment: form.environment,
        courtType: form.courtType,
        pricePerHour: price,
        status: form.status,
        operatingHours: {
          openTime: form.openTime,
          closeTime: form.closeTime,
        },
        address: { street, ward, city, province },
        description: form.description.trim(),
        images: form.images
          .map((image) => ({
            url: image.url.trim(),
            publicId: image.publicId || null,
          }))
          .filter((image) => image.url),
      };

      setSaving(true);
      try {
        if (editingCourt) {
          await updateCourt(editingCourt._id, payload);
          showToast?.("Đã cập nhật thông tin sân.", "success");
          setModalOpen(false);
          await fetchCourts();
          return;
        }

        await createCourt(payload);
        showToast?.("Đã tạo sân bóng mới.", "success");
        setModalOpen(false);
        if (page !== 1) {
          setPage(1);
        } else {
          await fetchCourts();
        }
      } catch (error) {
        setFormError(error.message || "Lưu thông tin sân thất bại.");
      } finally {
        setSaving(false);
      }
    },
    [editingCourt, fetchCourts, form, page, setPage, showToast],
  );

  return {
    modalOpen,
    setModalOpen,
    editingCourt,
    form,
    formError,
    saving,
    openCreateModal,
    openEditModal,
    updateField,
    updateImageUrl,
    addImageRow,
    removeImageRow,
    handleSubmit,
  };
}