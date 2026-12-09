import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useConfirm } from "../context/ConfirmContext";
import api from "../lib/api";
import { removeLocalDraft } from "../lib/draftStorage";
import { notify } from "../lib/notify";
import { AUTHOR_ROLES } from "../lib/config/navItems";
import PublishedBulletinList from "../components/bulletin/PublishedBulletinList";
import PublishedBulletinFilters from "../components/bulletin/PublishedBulletinFilters";

// "2026-11-29T01:20:00Z" → "08h20 · 29/11/2026" (browser time), as in the design
const formatTime = (value) => {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}h${pad(d.getMinutes())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

// Classes of one list tab (design: white pill when selected)
const tabClass = (isSelected) =>
  `min-h-9 rounded-lg px-3.5 text-[13px] transition-colors ${
    isSelected
      ? "bg-white font-bold text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100"
      : "font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
  }`;

// Bulletins page (step 2.6): own drafts for authors, published list later
const Bulletins = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const confirm = useConfirm();
  // Guests and SYSTEM_ADMIN only read; ADMIN and USER also compose
  const isAuthor = AUTHOR_ROLES.includes(user?.roleCode);
  // true: the drafts list replaces the published one (authors, 1024px+)
  const [showDrafts, setShowDrafts] = useState(false);
  // Filters of the published list ("" = no filter), set beside the tabs
  const [publishedFilters, setPublishedFilters] = useState({
    organizationId: "",
    organizationType: "",
    from: "",
    to: "",
  });

  // Own drafts (authors only), with loading and error states
  const [drafts, setDrafts] = useState([]);
  const [isLoadingDrafts, setIsLoadingDrafts] = useState(true);
  const [draftsError, setDraftsError] = useState("");

  // Load the drafts once we know the user may compose
  useEffect(() => {
    if (!isAuthor) return;
    let isCancelled = false;

    const loadDrafts = async () => {
      try {
        const res = await api.get("/bulletins/drafts");
        if (!isCancelled) {
          setDrafts(res.data || []);
          setDraftsError("");
        }
      } catch (error) {
        if (!isCancelled) {
          setDraftsError(
            error.response?.data?.message ||
              "Không tải được danh sách bản nháp.",
          );
        }
      } finally {
        if (!isCancelled) setIsLoadingDrafts(false);
      }
    };

    loadDrafts();
    // Ignore a late response if the user already left the page
    return () => {
      isCancelled = true;
    };
  }, [isAuthor]);

  const draftsLabel =
    !isLoadingDrafts && !draftsError
      ? `Bản nháp của tôi (${drafts.length})`
      : "Bản nháp của tôi";

  // Id of the draft being deleted (disables its button)
  const [deletingId, setDeletingId] = useState(null);

  // Delete one own draft after a confirmation (spec: drafts can be deleted)
  const handleDelete = async (draft) => {
    const isConfirmed = await confirm({
      title: "Xóa bản nháp?",
      message: "Bản nháp này sẽ bị xóa và không khôi phục lại được.",
      confirmText: "Xóa",
      tone: "danger",
    });
    if (!isConfirmed) return;

    setDeletingId(draft.id);
    try {
      await api.delete(`/bulletins/${draft.id}`);
      removeLocalDraft(user.id, draft.id); // its unsaved copy, if any
      // Drop only that row; no need to reload the whole list
      setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
      notify.success("Đã xóa bản nháp");
    } catch (error) {
      notify.error(error.response?.data?.message || "Không xóa được bản nháp.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    // Drawn inside ContentPanel (over the map area); App Sidebar and Header
    // stay visible. Padding as in the design: 28px top, 32px sides, 40px bottom
    <div className="w-full px-4 pt-7 pb-10 text-slate-800 md:px-8 dark:text-slate-200">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[26px] font-extrabold tracking-[-0.01em]">
            Bản tin
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Bản tin đã ban hành của các trạm ra đa và đài tỉnh, cùng bản nháp
            của bạn.
          </p>
        </div>

        {isAuthor && (
          <>
            {/* Composing is desktop only (1024px and up) */}
            <Link
              to="/bulletins/new"
              className="hidden min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4.5 text-[13px] font-bold text-white hover:bg-indigo-700 lg:inline-flex"
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Tạo bản tin</span>
            </Link>
            <p className="text-xs text-slate-500 lg:hidden dark:text-slate-400">
              Soạn bản tin trên máy tính.
            </p>
          </>
        )}
      </div>
      {/* Tabs on the left, the published list's filters on the right (as
          in the design); "drafts" tab for authors on 1024px+ only */}
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div
          role="tablist"
          aria-label="Loại danh sách"
          className="flex w-fit gap-1 rounded-xl bg-slate-200 p-1 dark:bg-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!showDrafts}
            onClick={() => setShowDrafts(false)}
            className={tabClass(!showDrafts)}
          >
            Đã ban hành
          </button>
          {isAuthor && (
            <button
              type="button"
              role="tab"
              aria-selected={showDrafts}
              onClick={() => setShowDrafts(true)}
              className={`hidden lg:block ${tabClass(showDrafts)}`}
            >
              {draftsLabel}
            </button>
          )}
        </div>
        <PublishedBulletinFilters
          value={publishedFilters}
          onChange={setPublishedFilters}
          className={`flex-grow ${showDrafts ? "lg:hidden" : ""}`}
        />
      </div>

      {/* Published list: everyone, any screen width (step 5.5).
          Hidden on 1024px+ while the drafts list is open; below 1024px
          the drafts tab is hidden, so this list always shows */}
      <div className={showDrafts ? "lg:hidden" : ""}>
        <PublishedBulletinList
          filters={publishedFilters}
          isLoggedIn={Boolean(user)}
        />
      </div>

      {/* Own drafts: authors on 1024px+ only, while the drafts button is on */}
      {isAuthor && showDrafts && (
        <section
          aria-label="Bản nháp của tôi"
          className="mt-5 hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-[#1e293b]"
        >
          {isLoadingDrafts ? (
            <div className="flex items-center justify-center gap-2 p-10 text-[13px] text-slate-500 dark:text-slate-400">
              <Loader2 size={18} className="animate-spin" />
              <span>Đang tải bản nháp...</span>
            </div>
          ) : draftsError ? (
            <div
              role="alert"
              className="flex items-start gap-3 p-6 text-[13px] text-rose-700 dark:text-rose-400"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{draftsError}</span>
            </div>
          ) : drafts.length === 0 ? (
            <p className="p-10 text-center text-[13px] text-slate-500 dark:text-slate-400">
              Bạn chưa có bản nháp nào.
            </p>
          ) : (
            <table className="w-full min-w-[760px] border-collapse text-[13px]">
              <thead>
                <tr className="text-left text-[11px] tracking-[0.06em] text-slate-600 dark:text-slate-400">
                  <th className="border-b border-slate-200 px-4 py-3.5 font-bold dark:border-slate-800">
                    TIÊU ĐỀ
                  </th>
                  <th className="border-b border-slate-200 px-4 py-3.5 font-bold dark:border-slate-800">
                    TỈNH CÓ MƯA DÔNG
                  </th>
                  <th className="border-b border-slate-200 px-4 py-3.5 font-bold dark:border-slate-800">
                    TẠO LÚC
                  </th>
                  <th className="border-b border-slate-200 px-4 py-3.5 font-bold dark:border-slate-800">
                    SỬA LẦN CUỐI
                  </th>
                  <th className="border-b border-slate-200 px-4 py-3.5 font-bold dark:border-slate-800">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {drafts.map((draft) => {
                  // Drafts may be incomplete: any field can be missing
                  const { title, provinces } = draft.fieldValues || {};
                  const editPath = `/bulletins/${draft.id}/edit`;
                  return (
                    // Clicking the row opens the draft to go on composing;
                    // the title is also a real link (keyboard, new tab)
                    <tr
                      key={draft.id}
                      onClick={() => navigate(editPath)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/70"
                    >
                      <td className="border-b border-slate-100 px-4 py-3.5 font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                        <Link
                          to={editPath}
                          onClick={(e) => e.stopPropagation()}
                          className="hover:text-indigo-700 hover:underline dark:hover:text-indigo-300"
                        >
                          {title || (
                            <span className="font-normal text-slate-500 italic dark:text-slate-400">
                              (Chưa có tiêu đề)
                            </span>
                          )}
                        </Link>
                      </td>
                      <td className="border-b border-slate-100 px-4 py-3.5 text-slate-700 dark:border-slate-800 dark:text-slate-300">
                        {provinces?.length ? provinces.join(", ") : "—"}
                      </td>
                      <td className="border-b border-slate-100 px-4 py-3.5 whitespace-nowrap text-slate-700 dark:border-slate-800 dark:text-slate-300">
                        {formatTime(draft.createdAt)}
                      </td>
                      <td className="border-b border-slate-100 px-4 py-3.5 whitespace-nowrap text-slate-700 dark:border-slate-800 dark:text-slate-300">
                        {formatTime(draft.updatedAt)}
                      </td>
                      <td className="border-b border-slate-100 px-4 py-2 text-right dark:border-slate-800">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation(); // do not open the draft
                            handleDelete(draft);
                          }}
                          disabled={deletingId === draft.id}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                        >
                          {deletingId === draft.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                          <span>Xóa</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
};

export default Bulletins;
