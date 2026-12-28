import { useEffect } from "react";
import { useOutletContext } from "react-router-dom";

import CourtDeleteModal from "../components/CourtDeleteModal";
import CourtFormModal from "../components/CourtFormModal";
import CourtsFilter from "../components/CourtsFilter";
import CourtsHeader from "../components/CourtsHeader";
import CourtsPagination from "../components/CourtsPagination";
import CourtsStatusTabs from "../components/CourtsStatusTabs";
import CourtsTable from "../components/CourtsTable";
import useCourtForm from "../hooks/useCourtForm";
import useCourts from "../hooks/useCourts";

import "./AdminCourtsPage.css";

export default function AdminCourtsPage() {
  const { showToast } = useOutletContext() || {};
  const courtsData = useCourts({ showToast });
  const courtForm = useCourtForm({
    fetchCourts: courtsData.fetchCourts,
    page: courtsData.page,
    setPage: courtsData.setPage,
    showToast,
  });
  const { targetDelete, setTargetDelete } = courtsData;
  const { modalOpen, saving, setModalOpen } = courtForm;

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (targetDelete) {
        setTargetDelete(null);
      } else if (modalOpen && !saving) {
        setModalOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen, saving, setModalOpen, setTargetDelete, targetDelete]);

  return (
    <div className="admin-courts">
      <CourtsHeader
        total={courtsData.pagination.total}
        loading={courtsData.loading}
        onRefresh={courtsData.fetchCourts}
        onCreate={courtForm.openCreateModal}
      />

      <CourtsStatusTabs
        value={courtsData.filters.status}
        onChange={(status) => courtsData.setFilters({ status })}
      />

      <CourtsFilter
        filters={courtsData.filters}
        hasActiveFilters={courtsData.hasActiveFilters}
        onChange={courtsData.setFilters}
        onReset={courtsData.resetFilters}
      />

      <div className="ac-card">
        <CourtsTable
          courts={courtsData.courts}
          loading={courtsData.loading}
          errorMsg={courtsData.errorMsg}
          busyId={courtsData.busyId}
          hasActiveFilters={courtsData.hasActiveFilters}
          onRetry={courtsData.fetchCourts}
          onResetFilters={courtsData.resetFilters}
          onEdit={courtForm.openEditModal}
          onQuickStatus={courtsData.handleQuickStatus}
          onDelete={courtsData.setTargetDelete}
        />
        <CourtsPagination
          pagination={courtsData.pagination}
          loading={courtsData.loading}
          onPageChange={courtsData.setPage}
        />
      </div>

      <CourtFormModal
        open={courtForm.modalOpen}
        editingCourt={courtForm.editingCourt}
        form={courtForm.form}
        formError={courtForm.formError}
        saving={courtForm.saving}
        onClose={() => courtForm.setModalOpen(false)}
        onSubmit={courtForm.handleSubmit}
        onUpdateField={courtForm.updateField}
        onUpdateImageUrl={courtForm.updateImageUrl}
        onAddImageRow={courtForm.addImageRow}
        onRemoveImageRow={courtForm.removeImageRow}
      />

      <CourtDeleteModal
        court={courtsData.targetDelete}
        busy={Boolean(courtsData.busyId)}
        onClose={() => courtsData.setTargetDelete(null)}
        onConfirm={courtsData.handleConfirmDelete}
      />
    </div>
  );
}
