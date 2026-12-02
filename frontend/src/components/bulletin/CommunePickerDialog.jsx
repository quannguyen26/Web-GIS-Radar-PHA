import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Search, X } from "lucide-react";
import { inputClass } from "./fieldStyles";
import {
  chosenInProvince,
  readWarningAreas,
  setWholeProvince,
  toggleCommune,
} from "../../lib/communes";

// Lower case without accents, so "tuan giao" finds "Tuần Giáo"
const fold = (text) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

// Dialog to choose warning communes by name ("Tìm theo tên").
// Every change is applied at once; "Xong" only closes.
// communesByProvince: Map province -> commune names (empty Map if the layer
// could not be loaded: then only whole provinces can be chosen).
const CommunePickerDialog = ({
  provinces,
  communesByProvince,
  value,
  onChange,
  onClose,
}) => {
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const { wholeProvinces } = readWarningAreas(value);

  // Focus the search box once, on open
  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  // Escape closes
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // A province is shown when its name matches (all its communes) or when
  // some of its communes match (only those)
  const needle = fold(query.trim());
  const shown = provinces
    .map((province) => {
      const all = communesByProvince.get(province) || [];
      const provinceMatches = !needle || fold(province).includes(needle);
      const names = provinceMatches
        ? all
        : all.filter((n) => fold(n).includes(needle));
      return { province, all, names, provinceMatches };
    })
    .filter((p) => p.provinceMatches || p.names.length > 0);

  // Rendered into <body> (portal), like the admin dialogs: the page sits in
  // the map area, whose stacking context would keep it under the header
  return createPortal(
    <div
      className="fixed inset-0 z-1200 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="commune-picker-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#1e293b]">
        <div className="flex items-center justify-between gap-4 px-6 pt-5 pb-3">
          <h2
            id="commune-picker-title"
            className="text-lg font-bold text-slate-800 dark:text-slate-100"
          >
            Chọn xã/phường cảnh báo
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative px-6 pb-3">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-9 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Gõ tên xã/phường hoặc tỉnh..."
            aria-label="Tìm xã/phường hoặc tỉnh"
            className={`${inputClass(false)} pl-9`}
          />
        </div>

        <div className="flex-1 overflow-y-auto border-y border-slate-200 px-6 py-2 dark:border-slate-800">
          {shown.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Không tìm thấy "{query.trim()}".
            </p>
          )}
          {shown.map(({ province, all, names }) => {
            const isWhole = wholeProvinces.includes(province);
            const chosen = isWhole ? all : chosenInProvince(value, province);
            return (
              <section
                key={province}
                aria-label={province}
                className="border-b border-slate-100 py-3 last:border-b-0 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {province}
                    {all.length > 0 && (
                      <span className="ml-2 font-medium text-slate-500 dark:text-slate-400">
                        ({chosen.length}/{all.length})
                      </span>
                    )}
                  </h3>
                  <button
                    type="button"
                    aria-pressed={isWhole}
                    onClick={() =>
                      onChange(setWholeProvince(value, province, !isWhole))
                    }
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold ${
                      isWhole
                        ? "border-green-600 bg-green-100 text-green-800 dark:border-green-400 dark:bg-green-500/15 dark:text-green-300"
                        : "border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {isWhole && <Check size={14} />}
                    Cả tỉnh
                  </button>
                </div>

                {all.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Chưa có danh sách xã/phường: chỉ chọn được cả tỉnh.
                  </p>
                ) : (
                  <div className="mt-2 grid grid-cols-3 gap-x-3">
                    {names.map((name) => (
                      <label
                        key={name}
                        className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-1.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <input
                          type="checkbox"
                          checked={chosen.includes(name)}
                          onChange={() =>
                            onChange(toggleCommune(value, province, name, all))
                          }
                          className="h-4 w-4 accent-indigo-600"
                        />
                        {name}
                      </label>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <div className="flex justify-end px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl bg-indigo-600 px-6 text-[13px] font-bold text-white hover:bg-indigo-700"
          >
            Xong
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default CommunePickerDialog;
