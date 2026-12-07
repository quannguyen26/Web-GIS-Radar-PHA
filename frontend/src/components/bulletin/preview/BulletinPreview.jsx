import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertTriangle } from "lucide-react";
import radarStationStormBlocks from "./radarStationStormBlocks";
import { IMAGE_HEIGHT_MM } from "../../../lib/config/bulletinImage";

// Document blocks of each template (by template code)
const BLOCK_BUILDERS = {
  RADAR_STATION_STORM: radarStationStormBlocks,
};

// A4 and the template's margins, in mm (spec "Bản xem trước")
const PAGE = { width: 210, height: 297, top: 17.5, bottom: 17.5 };
const MARGIN_LEFT = 24.9;
const MARGIN_RIGHT = 20.1;
const CONTENT_WIDTH = PAGE.width - MARGIN_LEFT - MARGIN_RIGHT; // 165 mm
const CONTENT_HEIGHT = PAGE.height - PAGE.top - PAGE.bottom; // 262 mm
const PAGE_GAP = 8; // mm between pages on screen

// CSS pixels (96 per inch)
const MM = 96 / 25.4;
const PT = 96 / 72;

// Radar image height limits (spec "Ngắt trang")
const {
  default: IMAGE_DEFAULT_MM,
  min: IMAGE_MIN_MM,
  max: IMAGE_MAX_MM,
} = IMAGE_HEIGHT_MM;

// At least this many lines on each side of a break inside a paragraph
// (widow/orphan control)
const MIN_LINES = 2;

// Put blocks on pages (spec "Ngắt trang"). A block that does not fit the
// rest of the page goes to the next one, except a block with lineHeightPt
// ("Dự báo"), which breaks between lines. The space above the first block
// of a page is dropped.
// heights: measured height (px) of each block, without its space above.
// Returns pages of parts { index, offset, height }: the part of a block
// from offset (px) down, height px tall (null = the whole block).
const paginate = (blocks, heights) => {
  const limit = CONTENT_HEIGHT * MM;
  const pages = [[]];
  let used = 0;

  blocks.forEach((block, index) => {
    let offset = 0;
    let rest = heights[index];
    for (;;) {
      const page = pages[pages.length - 1];
      const space = page.length > 0 ? block.spaceBeforePt * PT : 0;

      // The rest of the block fits on this page
      if (used + space + rest <= limit + 0.5) {
        page.push({ index, offset, height: offset > 0 ? rest : null });
        used += space + rest;
        return;
      }

      // Break between lines when both sides keep enough lines
      if (block.lineHeightPt) {
        const line = block.lineHeightPt * PT;
        const fitLines = Math.floor((limit - used - space) / line);
        const restLines = Math.round(rest / line);
        if (fitLines >= MIN_LINES && restLines - fitLines >= MIN_LINES) {
          page.push({ index, offset, height: fitLines * line });
          offset += fitLines * line;
          rest -= fitLines * line;
          pages.push([]);
          used = 0;
          continue;
        }
      }

      // Taller than a whole page and cannot break: it overflows its page
      if (page.length === 0) {
        page.push({ index, offset, height: offset > 0 ? rest : null });
        used = rest;
        return;
      }
      pages.push([]);
      used = 0;
    }
  });
  return pages;
};

// Single line spacing as in Word (1.15 x font size for Times New Roman)
const docClass =
  "font-['Times_New_Roman',Times,serif] text-[14pt] leading-[1.15] text-black";

// Preview like the real document (step 2.10): A4 pages with the template's
// margins, scaled down to fit the column. Close to, not exactly, Word's
// layout: the PDF preview (phase 4) is the exact one.
// imageHeightMm / onImageHeightChange: height of the radar image, kept by the
// compose page (saved with the image in the draft).
const BulletinPreview = ({
  templateCode,
  texts,
  signatureUrl,
  signatureText,
  imageUrl,
  imageText,
  imageHeightMm,
  onImageHeightChange,
}) => {
  const buildBlocks = BLOCK_BUILDERS[templateCode];
  // Text in the height box while typing (null = show the current height)
  const [imageDraft, setImageDraft] = useState(null);
  const [heights, setHeights] = useState(null);
  const [scale, setScale] = useState(1);
  const boxRef = useRef(null);
  const measureRefs = useRef([]);

  const blocks = useMemo(
    () =>
      buildBlocks
        ? buildBlocks({
            texts,
            signatureUrl,
            signatureText,
            imageHeightMm,
            imageUrl,
            imageText,
          })
        : [],
    [
      buildBlocks,
      texts,
      signatureUrl,
      signatureText,
      imageHeightMm,
      imageUrl,
      imageText,
    ],
  );

  // Measure every block when the content changes; store only real changes
  // (texts is rebuilt on each form render, so this runs then too)
  useLayoutEffect(() => {
    const next = blocks.map(
      (_, i) => measureRefs.current[i]?.offsetHeight ?? 0,
    );
    setHeights((prev) =>
      prev && prev.length === next.length && prev.every((h, i) => h === next[i])
        ? prev
        : next,
    );
  }, [blocks]);

  // Fit the page width to the column
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    const observer = new ResizeObserver(() => {
      setScale(Math.min(1, box.clientWidth / (PAGE.width * MM)));
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [buildBlocks]);

  if (!buildBlocks) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-[13px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Chưa có bản xem trước cho mẫu này.
      </p>
    );
  }

  // Before the first measure: every block whole on one page
  const pages = heights
    ? paginate(blocks, heights)
    : [blocks.map((_, index) => ({ index, offset: 0, height: null }))];
  // A block that cannot break and is taller than a page
  const hasOverflow =
    heights?.some(
      (h, i) => !blocks[i]?.lineHeightPt && h > CONTENT_HEIGHT * MM + 1,
    ) ?? false;
  const stackHeightMm =
    pages.length * PAGE.height + (pages.length - 1) * PAGE_GAP;

  // Image height typed in cm; applied when it is a number in range
  const handleImageInput = (text) => {
    setImageDraft(text);
    const mm = Math.round(Number(text.replace(",", ".")) * 10);
    if (mm >= IMAGE_MIN_MM && mm <= IMAGE_MAX_MM && mm !== imageHeightMm) {
      onImageHeightChange(mm);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-extrabold">
          Xem trước{" "}
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            ({pages.length} trang)
          </span>
        </h2>
        <div className="flex items-center gap-2 text-xs">
          <label
            htmlFor="preview-image-height"
            className="font-semibold text-slate-700 dark:text-slate-300"
          >
            Cao ảnh (cm)
          </label>
          <input
            id="preview-image-height"
            type="number"
            step="0.1"
            min={IMAGE_MIN_MM / 10}
            max={IMAGE_MAX_MM / 10}
            value={imageDraft ?? String(imageHeightMm / 10)}
            onChange={(e) => handleImageInput(e.target.value)}
            onBlur={() => setImageDraft(null)}
            className="h-9 w-20 rounded-lg border border-gray-200 bg-gray-50 px-2 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={() => {
              setImageDraft(null);
              if (imageHeightMm !== IMAGE_DEFAULT_MM) {
                onImageHeightChange(IMAGE_DEFAULT_MM);
              }
            }}
            className="h-9 rounded-lg border border-slate-300 px-2.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Mặc định
          </button>
        </div>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-400">
        Phần tô nền lấy từ form, "…" là chưa nhập. Chỉnh cao ảnh (
        {IMAGE_MIN_MM / 10}–{IMAGE_MAX_MM / 10} cm) để phân bổ trang cho hợp lý.
        Ngắt trang gần đúng; bản chính xác là PDF.
      </p>
      {hasOverflow && (
        <p
          role="status"
          className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400"
        >
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          Có một khối dài hơn cả một trang A4.
        </p>
      )}

      {/* Measuring layer: each block at the real text width, unseen */}
      <div
        aria-hidden="true"
        className={`invisible absolute top-0 -left-[10000px] ${docClass}`}
        style={{ width: `${CONTENT_WIDTH}mm` }}
      >
        {blocks.map((block, i) => (
          <div key={block.key} ref={(el) => (measureRefs.current[i] = el)}>
            {block.node}
          </div>
        ))}
      </div>

      {/* Pages keep their real size in mm and are scaled as a whole; the
          outer box takes the scaled height so nothing overlaps below */}
      <div ref={boxRef} style={{ height: `${stackHeightMm * MM * scale}px` }}>
        <div
          className="flex origin-top-left flex-col"
          style={{
            width: `${PAGE.width}mm`,
            gap: `${PAGE_GAP}mm`,
            transform: `scale(${scale})`,
          }}
        >
          {pages.map((parts, pageNo) => (
            <div
              key={pageNo}
              aria-label={`Trang ${pageNo + 1}`}
              className={`overflow-hidden bg-white shadow-[0_10px_30px_rgba(15,23,42,0.12)] ring-1 ring-slate-300 ${docClass}`}
              style={{
                height: `${PAGE.height}mm`,
                padding: `${PAGE.top}mm ${MARGIN_RIGHT}mm ${PAGE.bottom}mm ${MARGIN_LEFT}mm`,
              }}
            >
              {parts.map(({ index, offset, height }, pos) => (
                // A part of a broken paragraph shows the same paragraph,
                // clipped to its lines (offset px down, height px tall)
                <div
                  key={`${blocks[index].key}-${offset}`}
                  style={{
                    marginTop:
                      pos === 0 ? 0 : `${blocks[index].spaceBeforePt}pt`,
                    height: height === null ? undefined : `${height}px`,
                    overflow: height === null ? undefined : "hidden",
                  }}
                >
                  <div style={{ marginTop: offset ? `${-offset}px` : 0 }}>
                    {blocks[index].node}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BulletinPreview;
