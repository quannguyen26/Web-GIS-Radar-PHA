import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileText,
  Loader2,
} from "lucide-react";
import api from "../../lib/api";
import { notify } from "../../lib/notify";
import {
  blobErrorMessage,
  downloadFile,
  fileNameOf,
} from "../../lib/fileDownload";

// Issue time in Vietnam time whatever the PC's zone: "08h20 · 29/11/2026"
const VIETNAM_PARTS = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hourCycle: "h23",
});
const formatIssueTime = (value) => {
  const p = Object.fromEntries(
    VIETNAM_PARTS.formatToParts(new Date(value)).map((x) => [x.type, x.value]),
  );
  return `${p.hour}h${p.minute} · ${p.day}/${p.month}/${p.year}`;
};

// "Loại" column (design): wide-area storms when the title says "DIỆN RỘNG",
// the same rule as the MLDR file names
const kindOf = (title) =>
  (title || "").toLocaleUpperCase("vi").includes("DIỆN RỘNG")
    ? {
        label: "Mưa dông diện rộng",
        className:
          "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
      }
    : {
        label: "Mưa dông",
        className:
          "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300",
      };

// "1/RĐPĐ", as on the bulletin's "Số:" line
const numberOf = (item) =>
  `${item.bulletinNumber}/${item.docSymbol || item.bulletinYear}`;

const KindBadge = ({ title }) => {
  const kind = kindOf(title);
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${kind.className}`}
    >
      {kind.label}
    </span>
  );
};

const ManualTag = ({ item }) =>
  item.isManual ? (
    <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
      Làm thủ công
    </span>
  ) : null;

const HEADINGS = [
  "SỐ",
  "LOẠI",
  "ĐƠN VỊ",
  "NGƯỜI BAN HÀNH",
  "TIN PHÁT LÚC",
  "TẢI VỀ",
];

const cellClass =
  "border-b border-slate-100 px-4 py-3.5 text-slate-700 dark:border-slate-800 dark:text-slate-300";
const smallButtonClass =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800";

// Public URL of a published bulletin's PDF (anyone may open it, step 5.4)
const pdfUrl = (id) => `/api/bulletins/published/${id}/pdf`;

// Opening a bulletin = its PDF in the browser's own viewer, in a new tab
// (chosen 09/12/2026)
const openPdf = (id) => window.open(pdfUrl(id), "_blank", "noopener");

// Published bulletins (step 5.5). filters: { organizationId,
// organizationType, from, to } from the boxes beside the tabs. Everyone sees
// the list; isLoggedIn adds the Word download.
const PublishedBulletinList = ({ filters, isLoggedIn }) => {
  // The page belongs to the filters it was chosen with: other filters = page 1
  const [paging, setPaging] = useState({ filters, page: 1 });
  const page = paging.filters === filters ? paging.page : 1;

  // Last answer and the request it answers (loading = asking another one)
  const [loaded, setLoaded] = useState({ key: null, result: null, error: "" });
  const [downloadingId, setDownloadingId] = useState(null);

  const params = { page };
  for (const [key, value] of Object.entries(filters)) {
    if (value) params[key] = value;
  }
  const requestKey = JSON.stringify(params);
  const isLoading = loaded.key !== requestKey;

  // The list, again whenever a filter or the page changes
  useEffect(() => {
    let isCancelled = false;
    api
      .get("/bulletins/published", { params: JSON.parse(requestKey) })
      .then((res) => {
        if (!isCancelled) {
          setLoaded({ key: requestKey, result: res.data, error: "" });
        }
      })
      .catch((err) => {
        if (isCancelled) return;
        setLoaded((prev) => ({
          key: requestKey,
          result: prev.result,
          error:
            err.response?.data?.message || "Không tải được danh sách bản tin.",
        }));
      });
    return () => {
      isCancelled = true;
    };
  }, [requestKey]);

  // Word file: needs the login token, so it is fetched through api.js
  const downloadWord = async (item) => {
    setDownloadingId(item.id);
    try {
      const res = await api.get(`/bulletins/published/${item.id}/docx`, {
        responseType: "blob",
      });
      downloadFile({
        blob: res.data,
        fileName: fileNameOf(res, "ban-tin.docx"),
      });
    } catch (err) {
      notify.error(await blobErrorMessage(err, "Không tải được file Word."));
    } finally {
      setDownloadingId(null);
    }
  };

  // Props that make a row or card open the bulletin's PDF (click or Enter)
  const openProps = (item) => ({
    tabIndex: 0,
    title: "Mở bản tin (PDF)",
    "aria-label": `Mở bản tin số ${numberOf(item)} (PDF)`,
    onClick: () => openPdf(item.id),
    onKeyDown: (e) => {
      if (e.key === "Enter") openPdf(item.id);
    },
  });

  // Download buttons: they only download, not the row's open
  const renderDownloads = (item) => (
    <div
      className="flex gap-1.5"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <a href={pdfUrl(item.id)} download className={smallButtonClass}>
        <FileDown size={14} />
        PDF
      </a>
      {isLoggedIn && (
        <button
          type="button"
          onClick={() => downloadWord(item)}
          disabled={downloadingId === item.id}
          className={smallButtonClass}
        >
          {downloadingId === item.id ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <FileText size={14} />
          )}
          Word
        </button>
      )}
    </div>
  );

  const { result, error } = loaded;
  const hasFilter = Object.values(filters).some(Boolean);
  const items = result?.items ?? [];
  const total = result?.total ?? 0;
  const pageSize = result?.pageSize ?? 20;
  const shownPage = result?.page ?? page;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const firstShown = total === 0 ? 0 : (shownPage - 1) * pageSize + 1;
  const lastShown = Math.min(shownPage * pageSize, total);

  return (
    <section
      aria-label="Bản tin đã ban hành"
      className="mt-5 flex flex-col gap-4"
    >
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#1e293b]">
        {isLoading && !result ? (
          <div className="flex items-center justify-center gap-2 p-10 text-[13px] text-slate-500 dark:text-slate-400">
            <Loader2 size={18} className="animate-spin" />
            <span>Đang tải bản tin...</span>
          </div>
        ) : error && !isLoading ? (
          <div
            role="alert"
            className="flex items-start gap-3 p-6 text-[13px] text-rose-700 dark:text-rose-400"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : items.length === 0 ? (
          <p className="p-10 text-center text-[13px] text-slate-500 dark:text-slate-400">
            {hasFilter
              ? "Không có bản tin nào khớp bộ lọc."
              : "Chưa có bản tin đã ban hành."}
          </p>
        ) : (
          <>
            {/* 768px and up: a table */}
            <table
              className={`hidden w-full border-collapse text-[13px] transition-opacity md:table ${isLoading ? "opacity-60" : ""}`}
            >
              <thead>
                <tr className="text-left text-[11px] tracking-[0.06em] text-slate-600 dark:text-slate-400">
                  {HEADINGS.map((heading) => (
                    <th
                      key={heading}
                      className="border-b border-slate-200 px-4 py-3.5 font-bold dark:border-slate-800"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  // Clicking the row (or Enter on it) opens the PDF in a new
                  // tab, like a drafts row opens the draft
                  <tr
                    key={item.id}
                    {...openProps(item)}
                    className="cursor-pointer outline-indigo-500 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 dark:hover:bg-slate-700/70"
                  >
                    <td
                      className={`${cellClass} font-bold whitespace-nowrap text-slate-900 dark:text-slate-100`}
                    >
                      {numberOf(item)}
                      <ManualTag item={item} />
                    </td>
                    <td className={cellClass}>
                      <KindBadge title={item.title} />
                    </td>
                    <td className={cellClass}>{item.organization.name}</td>
                    <td className={`${cellClass} whitespace-nowrap`}>
                      {item.author.fullName}
                    </td>
                    <td className={`${cellClass} whitespace-nowrap`}>
                      {formatIssueTime(item.issuedAt)}
                    </td>
                    <td className={`${cellClass} py-2 whitespace-nowrap`}>
                      {renderDownloads(item)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Below 768px (phones): one card per bulletin */}
            <ul
              className={`divide-y divide-slate-100 transition-opacity md:hidden dark:divide-slate-800 ${isLoading ? "opacity-60" : ""}`}
            >
              {items.map((item) => (
                <li
                  key={item.id}
                  {...openProps(item)}
                  className="flex cursor-pointer flex-col gap-2 px-4 py-3.5 text-[13px] outline-indigo-500 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 dark:hover:bg-slate-700/70"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      Số {numberOf(item)}
                      <ManualTag item={item} />
                    </span>
                    <KindBadge title={item.title} />
                  </div>
                  <div className="text-slate-700 dark:text-slate-300">
                    {item.organization.name}
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">
                    {item.author.fullName} · Tin phát lúc{" "}
                    {formatIssueTime(item.issuedAt)}
                  </div>
                  {renderDownloads(item)}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-slate-600 dark:text-slate-400">
          <span>
            Hiển thị {firstShown}–{lastShown} trong {total} bản tin
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPaging({ filters, page: page - 1 })}
              disabled={page <= 1 || isLoading}
              className={`${smallButtonClass} min-h-10 px-3.5 text-[13px]`}
            >
              <ChevronLeft size={16} />
              Trang trước
            </button>
            <button
              type="button"
              onClick={() => setPaging({ filters, page: page + 1 })}
              disabled={page >= lastPage || isLoading}
              className={`${smallButtonClass} min-h-10 px-3.5 text-[13px]`}
            >
              Trang sau
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default PublishedBulletinList;
