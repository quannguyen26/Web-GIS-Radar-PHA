import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GeoJSON, MapContainer, TileLayer, WMSTileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { AlertTriangle, Camera, Loader2, X } from "lucide-react";
import MapPanes from "../ui/MapPanes";
import { inputClass } from "./fieldStyles";
import {
  API_BASE_URL,
  GEOSERVER_WFS_URL,
  GEOSERVER_WMSC_URL,
  GEOSERVER_WMTS_URL,
  boundsNorthVN,
  locationPHA,
} from "../../lib/constants";
import { IMAGE_RATIO } from "./preview/radarStationStormBlocks";
import {
  captureMap,
  drawOverlays,
  formatTimestamp,
} from "../../lib/mapCapture";
import {
  checkRadarImageFile,
  uploadRadarImage,
} from "../../lib/radarImageUpload";

// Products that can be captured (spec: MAX or HMAX, chosen 04/12/2026)
const PRODUCTS = ["MAX", "HMAX"];

// Frame width limits (screen px); its height follows the template's ratio
const FRAME_MIN_WIDTH = 240;
const FRAME_SPACE = 48; // kept free around the frame inside the map area

// Boundary layers from GeoServer WFS (same as the main map)
const wfsUrl = (typeName) =>
  `${GEOSERVER_WFS_URL}?version=1.0.0&request=GetFeature&typeName=${typeName}&outputFormat=application/json&srsName=EPSG:4326`;
const PROVINCES_LAYER = "radar:all_new_provinces_2025";
const COMMUNES_LAYER = "radar:all_new_meger_sub_district";

const provinceStyle = { color: "#0f172a", weight: 1, fillOpacity: 0 };
const communeStyle = {
  color: "#475569",
  weight: 0.5,
  dashArray: "3,3",
  fillOpacity: 0,
};

// Options of "Hiển thị trên ảnh" (design "Chọn ảnh ra đa")
const SHOW_OPTIONS = [
  { key: "basemap", label: "Nền bản đồ" },
  { key: "provinces", label: "Ranh giới tỉnh" },
  { key: "communes", label: "Lớp gộp xã/phường" },
  { key: "legend", label: "Thang màu" },
  { key: "label", label: "Nhãn thời gian" },
];

// GeoJSON of a WFS layer, loaded once when `enabled` turns true.
// Returns the data or null (still loading, failed, or not enabled).
const useWfsLayer = (typeName, enabled) => {
  const [data, setData] = useState(null);
  const requested = useRef(false);

  useEffect(() => {
    if (!enabled || requested.current) return;
    requested.current = true;
    fetch(wfsUrl(typeName))
      .then((res) => {
        if (!res.ok) throw new Error(res.statusText);
        return res.json();
      })
      .then(setData)
      .catch((error) => {
        requested.current = false; // try again next time it is turned on
        console.error(`Lỗi tải lớp ${typeName}`, error);
      });
  }, [typeName, enabled]);

  return data;
};

// Latest timestamps of a product (GET /api/time, the map's SSE stream):
// only the first list is used, then the stream is closed.
const useProductTimes = (product) => {
  const [result, setResult] = useState({ product: null, list: [] });

  useEffect(() => {
    const source = new EventSource(`${API_BASE_URL}/time?product=${product}`);
    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.timestamps) {
          setResult({ product, list: data.timestamps });
          source.close();
        }
      } catch (error) {
        console.error("Lỗi đọc mốc thời gian", error);
      }
    };
    return () => source.close();
  }, [product]);

  return result.product === product ? result.list : null;
};

// Full screen dialog to capture the radar map for the bulletin (step 3.7):
// pan / zoom the map, size the frame (template ratio), pick product, time
// and what to show, then "Dùng ảnh này" uploads the picture.
// onCaptured({ fileName, timestamp }) is called after the upload.
const MapCaptureDialog = ({ onCaptured, onClose }) => {
  const [map, setMap] = useState(null);
  const [product, setProduct] = useState("MAX");
  const [chosenTime, setChosenTime] = useState(null);
  const [show, setShow] = useState({
    basemap: true,
    provinces: true,
    communes: false,
    legend: true,
    label: false,
  });
  const [isDarkBase, setIsDarkBase] = useState(false);
  const [area, setArea] = useState(null); // map area size { width, height }
  const [frameWidth, setFrameWidth] = useState(null);
  // Frame center in the map area (px); null = the middle of the area
  const [frameCenter, setFrameCenter] = useState(null);
  const [radarFailed, setRadarFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const areaRef = useRef(null);
  const frameRef = useRef(null);
  const overlayRef = useRef(null);

  const times = useProductTimes(product);
  // The chosen time if it belongs to this product, else the latest one
  const timestamp =
    times && (times.includes(chosenTime) ? chosenTime : times.at(-1));
  const provinces = useWfsLayer(PROVINCES_LAYER, show.provinces);
  const communes = useWfsLayer(COMMUNES_LAYER, show.communes);

  // Frame size: as chosen, kept inside the map area (default 70% of it)
  const maxFrameWidth = area
    ? Math.max(
        FRAME_MIN_WIDTH,
        Math.min(
          area.width - FRAME_SPACE,
          (area.height - FRAME_SPACE) * IMAGE_RATIO,
        ),
      )
    : FRAME_MIN_WIDTH;
  const width = Math.round(
    Math.min(maxFrameWidth, frameWidth ?? maxFrameWidth * 0.7),
  );
  const height = Math.round(width / IMAGE_RATIO);
  // Center as chosen, moved back so the whole frame stays in the map area
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const centerX = area
    ? clamp(frameCenter?.x ?? area.width / 2, width / 2, area.width - width / 2)
    : 0;
  const centerY = area
    ? clamp(
        frameCenter?.y ?? area.height / 2,
        height / 2,
        area.height - height / 2,
      )
    : 0;
  const lastWheel = useRef(0);
  const overlayOptions = {
    product,
    timestamp,
    showLabel: show.label,
    showLegend: show.legend,
  };

  // Escape closes (not while saving)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSaving) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, isSaving]);

  // Size of the map area, to place and limit the frame
  useLayoutEffect(() => {
    const el = areaRef.current;
    const observer = new ResizeObserver(() =>
      setArea({ width: el.clientWidth, height: el.clientHeight }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Overlays shown on the frame exactly as they will be drawn on the image
  useEffect(() => {
    const canvas = overlayRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    drawOverlays(ctx, width, height, {
      product,
      timestamp,
      showLabel: show.label,
      showLegend: show.legend,
    });
  }, [width, height, product, timestamp, show.label, show.legend]);

  // Follow the pointer until it is released
  const trackPointer = (handleMove) => {
    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  // Drag inside the frame: move it (kept inside the map area)
  const startMove = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const fromX = centerX;
    const fromY = centerY;
    trackPointer((moveEvent) => {
      setFrameCenter({
        x: clamp(
          fromX + moveEvent.clientX - startX,
          width / 2,
          area.width - width / 2,
        ),
        y: clamp(
          fromY + moveEvent.clientY - startY,
          height / 2,
          area.height - height / 2,
        ),
      });
    });
  };

  // Mouse wheel over the frame zooms the map under it, as outside the frame
  // (one zoom level per notch, at most every 250 ms)
  const handleFrameWheel = (e) => {
    const now = Date.now();
    if (!map || now - lastWheel.current < 250) return;
    lastWheel.current = now;
    const step = e.deltaY < 0 ? 1 : -1;
    map.setZoomAround(
      map.mouseEventToContainerPoint(e.nativeEvent),
      map.getZoom() + step,
    );
  };

  // Drag a corner: the frame grows or shrinks around its center
  const startResize = (e) => {
    e.preventDefault();
    e.stopPropagation(); // not a move of the frame
    const box = areaRef.current.getBoundingClientRect();
    const screenX = box.left + centerX;
    const screenY = box.top + centerY;
    trackPointer((moveEvent) => {
      const dx = Math.abs(moveEvent.clientX - screenX);
      const dy = Math.abs(moveEvent.clientY - screenY);
      const next = 2 * Math.max(dx, dy * IMAGE_RATIO);
      setFrameWidth(Math.max(FRAME_MIN_WIDTH, Math.min(maxFrameWidth, next)));
    });
  };

  const handleUse = async () => {
    if (!map || !timestamp) return;
    setError("");
    setIsSaving(true);
    try {
      const blob = await captureMap(
        map,
        frameRef.current.getBoundingClientRect(),
        overlayOptions,
      );
      const file = new File([blob], "map.png", { type: "image/png" });
      const fileError = checkRadarImageFile(file);
      if (fileError) throw new Error(fileError);
      const fileName = await uploadRadarImage(file);
      onCaptured({ fileName, timestamp });
    } catch (err) {
      setIsSaving(false);
      if (err.name === "SecurityError") {
        setError(
          "Không chụp được: máy chủ bản đồ chưa cho phép lấy ảnh (CORS). Hãy bật CORS cho GeoServer hoặc tắt lớp bị chặn.",
        );
      } else {
        setError(
          err.response?.data?.message || err.message || "Không lưu được ảnh.",
        );
      }
    }
  };

  const baseName = isDarkBase ? "Dark" : "Light";
  const maskStyle = isDarkBase ? "dark" : "light";
  const handleClass =
    "absolute h-3.5 w-3.5 rounded-[3px] border-2 border-indigo-600 bg-white";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chụp ảnh ra đa từ bản đồ"
      className="fixed inset-0 z-[3000] flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
    >
      <header className="flex items-center justify-between gap-3 px-6 py-3 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-base font-extrabold">
          <Camera size={18} className="text-indigo-600 dark:text-indigo-400" />
          Chụp ảnh ra đa từ bản đồ
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          aria-label="Đóng"
          className="flex items-center justify-center w-10 h-10 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
        >
          <X size={20} />
        </button>
      </header>

      <div className="flex flex-1 min-h-0 gap-5 p-5">
        <section className="flex flex-col flex-1 min-w-0 gap-2">
          <p className="text-[13px] text-slate-600 dark:text-slate-400">
            Kéo ngoài khung để di chuyển bản đồ, kéo trong khung để di chuyển
            khung, kéo góc khung để đổi cỡ, lăn chuột để phóng to. Phần trong
            khung được đưa vào bản tin (tỉ lệ 11,5 × 9,9 như mẫu).
          </p>
          <div
            ref={areaRef}
            className="relative flex-1 min-h-0 overflow-hidden border rounded-2xl border-slate-300 dark:border-slate-700"
          >
            <MapContainer
              ref={setMap}
              center={locationPHA}
              zoom={7}
              minZoom={7}
              maxZoom={10}
              maxBounds={boundsNorthVN}
              preferCanvas // vector layers on canvases, so they can be copied
              fadeAnimation={false}
              attributionControl={false}
              className="w-full h-full bg-slate-200"
            >
              <MapPanes />
              {show.basemap && (
                <>
                  <TileLayer
                    key={`base-${baseName}`}
                    crossOrigin="anonymous"
                    url={`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${baseName}_Gray_Base/MapServer/tile/{z}/{y}/{x}`}
                  />
                  <TileLayer
                    key={`mask-${maskStyle}`}
                    crossOrigin="anonymous"
                    pane="paneMaskProvinces"
                    url={`${GEOSERVER_WMTS_URL}?REQUEST=GetTile&SERVICE=WMTS&VERSION=1.0.0&LAYER=radar:all_new_provinces_2025&STYLE=radar:${maskStyle}-provinces-mask&TILEMATRIXSET=EPSG:3857&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png`}
                  />
                </>
              )}
              {timestamp && (
                <WMSTileLayer
                  key={`${product}-${timestamp}`}
                  url={GEOSERVER_WMSC_URL}
                  crossOrigin="anonymous"
                  pane="paneRadarProducts"
                  params={{
                    layers: `radar:${product.toLowerCase()}_mosaic_index`,
                    format: "image/png",
                    transparent: true,
                    version: "1.1.1",
                    time: timestamp,
                  }}
                  eventHandlers={{
                    loading: () => setRadarFailed(false),
                    tileerror: () => setRadarFailed(true),
                  }}
                />
              )}
              {show.communes && communes && (
                <GeoJSON
                  data={communes}
                  style={communeStyle}
                  pane="paneDistricts"
                  interactive={false}
                />
              )}
              {show.provinces && provinces && (
                <GeoJSON
                  data={provinces}
                  style={provinceStyle}
                  pane="paneBoundaryProvinces"
                  interactive={false}
                />
              )}
            </MapContainer>

            {/* Frame; outside it is darkened. Dragging inside moves it,
                the corners resize it; the wheel still zooms the map. */}
            {area && (
              <div
                ref={frameRef}
                onPointerDown={startMove}
                onWheel={handleFrameWheel}
                className="absolute z-[1000] cursor-move touch-none outline-2 outline-white outline-dashed"
                style={{
                  width,
                  height,
                  left: centerX - width / 2,
                  top: centerY - height / 2,
                  boxShadow: "0 0 0 4000px rgba(15, 23, 42, 0.45)",
                }}
              >
                <canvas
                  ref={overlayRef}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                />
                {[
                  "-top-2 -left-2 cursor-nwse-resize",
                  "-top-2 -right-2 cursor-nesw-resize",
                  "-bottom-2 -left-2 cursor-nesw-resize",
                  "-right-2 -bottom-2 cursor-nwse-resize",
                ].map((position) => (
                  <span
                    key={position}
                    aria-hidden="true"
                    onPointerDown={startResize}
                    className={`${handleClass} ${position}`}
                  />
                ))}
              </div>
            )}
            <span className="absolute top-3 right-3 z-[1001] rounded-lg bg-slate-900/90 px-2.5 py-1.5 text-xs font-semibold text-white">
              Khung chọn: {width} × {height} px
            </span>
          </div>
        </section>

        <aside className="flex w-[340px] shrink-0 flex-col gap-4 overflow-y-auto">
          <section className="flex flex-col gap-3 p-5 bg-white border rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Sản phẩm
              <select
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                className={inputClass(false)}
              >
                {PRODUCTS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mốc thời gian
              {/* Newest first; the newest is chosen until another is picked */}
              <select
                value={timestamp ?? ""}
                onChange={(e) => setChosenTime(e.target.value)}
                disabled={!times || times.length === 0}
                className={inputClass(false)}
              >
                {!times ? (
                  <option value="">Đang tải…</option>
                ) : times.length === 0 ? (
                  <option value="">Chưa có mốc thời gian nào</option>
                ) : (
                  times
                    .slice()
                    .reverse()
                    .map((time, i) => {
                      const { clock, date } = formatTimestamp(time);
                      return (
                        <option key={time} value={time}>
                          {clock} – {date}
                          {i === 0 ? " (mới nhất)" : ""}
                        </option>
                      );
                    })
                )}
              </select>
            </label>
            {timestamp && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Giờ ảnh tự điền vào bản tin:{" "}
                <b>
                  {formatTimestamp(timestamp).clock} ngày{" "}
                  {formatTimestamp(timestamp).date}
                </b>
              </p>
            )}
            {radarFailed && (
              <p className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                Có ô ảnh ra đa không tải được (máy chủ GeoServer).
              </p>
            )}
          </section>

          <section className="flex flex-col gap-1 p-5 bg-white border rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-2 text-[15px] font-extrabold">
              Hiển thị trên ảnh
            </h3>
            {SHOW_OPTIONS.map(({ key, label }) => (
              <label
                key={key}
                className="flex min-h-8 items-center gap-1 text-[13px]"
              >
                <input
                  type="checkbox"
                  checked={show[key]}
                  onChange={(e) =>
                    setShow((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="h-[18px] w-[18px] accent-indigo-600"
                />
                {label}
              </label>
            ))}
            <label className="flex min-h-11 items-center gap-2.5 text-[13px]">
              <input
                type="checkbox"
                checked={isDarkBase}
                disabled={!show.basemap}
                onChange={(e) => setIsDarkBase(e.target.checked)}
                className="h-[18px] w-[18px] accent-indigo-600"
              />
              Nền tối
            </label>
          </section>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleUse}
              disabled={!map || !timestamp || isSaving}
              className="flex items-center justify-center gap-2 text-sm font-bold text-white bg-indigo-600 min-h-12 rounded-xl hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving && <Loader2 size={16} className="animate-spin" />}
              Dùng ảnh này
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="text-sm font-semibold bg-white border min-h-12 rounded-xl border-slate-300 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
          </div>
        </aside>
      </div>
    </div>,
    document.body,
  );
};

export default MapCaptureDialog;
