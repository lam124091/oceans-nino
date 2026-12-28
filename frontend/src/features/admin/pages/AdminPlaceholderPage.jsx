import {
  CalendarDays,
  MapPin,
  Tags,
  Trophy,
  UsersRound,
} from "lucide-react";

import "../styles/admin.css";

const PLACEHOLDER_ICONS = {
  courts: MapPin,
  promotions: Tags,
  bookings: CalendarDays,
  players: UsersRound,
  teams: UsersRound,
  matches: Trophy,
};

const AdminPlaceholderPage = ({ title, description, endpoint, iconKey }) => {
  const Icon = PLACEHOLDER_ICONS[iconKey] || MapPin;

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ADMINISTRATION</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>
      <div className="admin-placeholder-card">
        <span className="admin-placeholder-icon">
          <Icon aria-hidden="true" />
        </span>
        <h2>Chức năng đang được phát triển</h2>
        <p>Trang quản lý này sẽ được hoàn thiện ở bước tiếp theo.</p>
        <code>{endpoint}</code>
      </div>
    </section>
  );
};

export default AdminPlaceholderPage;
