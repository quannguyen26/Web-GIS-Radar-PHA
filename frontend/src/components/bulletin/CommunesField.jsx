import React, { useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import FieldShell from "./FieldShell";
import CommunePickerDialog from "./CommunePickerDialog";
import {
  buildWarningAreaTexts,
  chosenInProvince,
  compareVi,
  fetchCommunesByProvince,
  orderProvinces,
  readWarningAreas,
} from "../../lib/communes";

const buttonClass =
  "min-h-11 rounded-[10px] border px-3.5 text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40";

// Badge colors of the design: part of a province, or the whole province
const partBadge =
  "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
const wholeBadge =
  "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300";

// Warning communes and provinces ({21}, {22}), as in the design: a summary
// by province, and a "Tìm theo tên" dialog to choose. Choosing on the map
// comes in a later step. The sentences are shown under the box until the
// preview (step 2.10) exists.
const CommunesField = ({ field, value, error, onChange }) => {
  const provinces = field.provinces || [];
  // null while loading; a Map once loaded (empty Map when loading failed)
  const [communesByProvince, setCommunesByProvince] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    fetchCommunesByProvince(field.layer)
      .then((byProvince) => {
        if (!isCancelled) setCommunesByProvince(byProvince);
      })
      .catch((err) => {
        console.error("Error loading communes:", err);
        if (!isCancelled) {
          // Every province can still be chosen as a whole province
          setCommunesByProvince(new Map());
          setLoadFailed(true);
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [field.layer]);

  const isLoading = communesByProvince === null;
  const { wholeProvinces } = readWarningAreas(value);
  const texts = buildWarningAreaTexts(value, provinces, communesByProvince);

  // One summary row per province that has something chosen
  const rows = orderProvinces(provinces, value).map((province) => {
    const names = chosenInProvince(value, province).sort(compareVi);
    const allCount = communesByProvince?.get(province)?.length;
    const isWhole =
      wholeProvinces.includes(province) ||
      (allCount > 0 && names.length >= allCount);
    return { province, names, isWhole };
  });

  return (
    <FieldShell label={field.label} error={error}>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          disabled
          title="Làm ở bước sau"
          className={`${buttonClass} cursor-not-allowed border-slate-300 bg-white text-slate-900 opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100`}
        >
          Chọn trên bản đồ
        </button>
        <button
          type="button"
          onClick={() => setIsPickerOpen(true)}
          disabled={isLoading}
          className={`${buttonClass} inline-flex items-center gap-2 border-indigo-600 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 disabled:cursor-wait disabled:opacity-60 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200`}
        >
          {isLoading && <Loader2 size={14} className="animate-spin" />}
          Tìm theo tên
        </button>
      </div>

      {loadFailed && (
        <p
          role="alert"
          className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          Không tải được danh sách xã/phường. Hiện chỉ chọn được cả tỉnh.
        </p>
      )}

      <div
        className={`overflow-hidden rounded-[10px] border ${
          error
            ? "border-rose-500 dark:border-rose-400"
            : "border-slate-300 dark:border-slate-700"
        }`}
      >
        {rows.length === 0 ? (
          <p className="px-3 py-3 text-sm text-slate-500 dark:text-slate-400">
            Chưa chọn xã/phường nào.
          </p>
        ) : (
          rows.map((row) => (
            <div
              key={row.province}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 px-3 py-2.5 text-[13px] last:border-b-0 dark:border-slate-800"
            >
              <span className="w-24 shrink-0 font-bold">{row.province}</span>
              <span className="min-w-48 flex-1 text-slate-700 dark:text-slate-300">
                {row.isWhole
                  ? "Đã chọn tất cả xã/phường của tỉnh"
                  : row.names.join(", ")}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                  row.isWhole ? wholeBadge : partBadge
                }`}
              >
                {row.isWhole ? "Toàn tỉnh" : `${row.names.length} xã/phường`}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Until the preview (step 2.10): the sentences that will be printed */}
      {rows.length > 0 && (
        <dl className="flex flex-col gap-1 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex gap-1.5">
            <dt className="font-semibold">{`{21}:`}</dt>
            <dd>{texts.communes || "(trống)"}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="font-semibold">{`{22}:`}</dt>
            <dd>{texts.wholeProvinces || "(trống)"}</dd>
          </div>
        </dl>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Tỉnh chọn đủ mọi xã sẽ tự ghi thành "các xã phường thuộc tỉnh ...".
      </p>

      {isPickerOpen && (
        <CommunePickerDialog
          provinces={provinces}
          communesByProvince={communesByProvince}
          value={value}
          onChange={onChange}
          onClose={() => setIsPickerOpen(false)}
        />
      )}
    </FieldShell>
  );
};

export default CommunesField;
