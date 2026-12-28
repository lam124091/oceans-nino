import { STATUS_TABS } from "../utils/courtHelpers";

import "../styles/courts-status-tabs.css";

export default function CourtsStatusTabs({ value, onChange }) {
  return (
    <div className="ac-tabs" role="tablist">
      {STATUS_TABS.map((tab) => (
        <button
          key={tab.value || "default"}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          className={`ac-tab ${value === tab.value ? "is-active" : ""}`}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
