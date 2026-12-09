import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import api from "../../lib/api";

const ORGANIZATION_TYPES = [
  { value: "RADAR_STATION", label: "Trạm ra đa" },
  { value: "PROVINCIAL_STATION", label: "Đài tỉnh" },
];

const fieldClass =
  "min-h-10 w-full min-w-0 sm:w-auto rounded-[10px] border border-slate-300 bg-white px-3 text-[13px] text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:[color-scheme:dark]";
const labelClass =
  "flex flex-col gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-400";

// Filter boxes of the published list (step 5.5), shown on the right of the
// list tabs as in the design. value: { organizationId, organizationType,
// from, to } ("" = no filter); onChange(next) gets the whole new value.
const PublishedBulletinFilters = ({ value, onChange, className = "" }) => {
  const [organizations, setOrganizations] = useState([]);

  // Organizations that have published bulletins, once
  useEffect(() => {
    let isCancelled = false;
    api
      .get("/bulletins/published/filters")
      .then((res) => {
        if (!isCancelled) setOrganizations(res.data.organizations);
      })
      .catch((err) => console.error("Lỗi khi tải danh sách đơn vị", err));
    return () => {
      isCancelled = true;
    };
  }, []);

  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  const hasFilter = Object.values(value).some(Boolean);

  return (
    <div
      className={`grid w-full grid-cols-2 items-end gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:justify-end ${className}`}
    >
      <label className={`${labelClass} col-span-2`}>
        Đơn vị
        <select
          value={value.organizationId}
          onChange={set("organizationId")}
          className={fieldClass}
        >
          <option value="">Tất cả đơn vị</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
      <label className={`${labelClass} col-span-2`}>
        Loại đơn vị
        <select
          value={value.organizationType}
          onChange={set("organizationType")}
          className={fieldClass}
        >
          <option value="">Tất cả</option>
          {ORGANIZATION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Từ ngày
        <input
          type="date"
          value={value.from}
          max={value.to || undefined}
          onChange={set("from")}
          className={fieldClass}
        />
      </label>
      <label className={labelClass}>
        Đến ngày
        <input
          type="date"
          value={value.to}
          min={value.from || undefined}
          onChange={set("to")}
          className={fieldClass}
        />
      </label>
      {hasFilter && (
        <button
          type="button"
          onClick={() =>
            onChange({
              organizationId: "",
              organizationType: "",
              from: "",
              to: "",
            })
          }
          className="col-span-2 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[13px] font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X size={14} />
          Xóa lọc
        </button>
      )}
    </div>
  );
};

export default PublishedBulletinFilters;
