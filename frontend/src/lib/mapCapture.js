// Map capture for the radar image (step 3.7): the part of a Leaflet map
// inside a frame is redrawn on a canvas (tiles and vector canvases, in pane
// order), then the time label and the color scale are drawn on top.
// Tiles from other servers must be loaded with crossOrigin="anonymous" and
// their server must allow CORS, or the canvas cannot be exported
// (SecurityError).

import { productLegendConfigs } from "./config/legendConfigs";

const pad = (n) => String(n).padStart(2, "0");

// "2026-06-06T16:20:04Z" -> local "2026-06-06T23:20" (form datetime format)
export const toLocalDatetime = (timestamp) => {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};

// "2026-06-06T16:20:04Z" -> { clock: "23h20", date: "06/06/2026" } (local)
export const formatTimestamp = (timestamp) => {
  const d = new Date(timestamp);
  return {
    clock: `${pad(d.getHours())}h${pad(d.getMinutes())}`,
    date: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
  };
};

// Opacity of an element as seen on screen (its own times its parents')
const visibleOpacity = (el, stopAt) => {
  let opacity = 1;
  for (let node = el; node && node !== stopAt; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.display === "none" || style.visibility === "hidden") return 0;
    opacity *= Number(style.opacity);
  }
  return opacity;
};

// Draw the map inside `frame` (a DOMRect in screen pixels) on ctx: every
// loaded tile and vector canvas, pane by pane from the lowest z-index
const drawMapLayers = (ctx, map, frame) => {
  const container = map.getContainer();
  const panes = Object.values(map.getPanes())
    .filter((pane) => pane !== map.getPane("mapPane"))
    .map((pane) => ({ pane, z: Number(getComputedStyle(pane).zIndex) || 0 }))
    .sort((a, b) => a.z - b.z);

  for (const { pane } of panes) {
    const items = pane.querySelectorAll("img.leaflet-tile-loaded, canvas");
    for (const el of items) {
      const opacity = visibleOpacity(el, container);
      if (opacity <= 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      ctx.globalAlpha = opacity;
      ctx.drawImage(
        el,
        rect.left - frame.left,
        rect.top - frame.top,
        rect.width,
        rect.height,
      );
    }
  }
  ctx.globalAlpha = 1;
};

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

// Sizes of the overlays drawn on the image (CSS pixels)
const MARGIN = 10;
const FONT = "700 12px 'Plus Jakarta Sans', Arial, sans-serif";
const SMALL_FONT = "600 10px 'Plus Jakarta Sans', Arial, sans-serif";
// Vertical color scale: bar width, height limits, least space between labels
const BAR = { width: 12, minHeight: 90, maxHeight: 180 };
const LABEL_GAP = 12;

// Time label (top left) and color scale (bottom right, vertical: low values
// at the bottom, as on the map), drawn the same way on the dialog's frame
// and on the exported image.
// options: { product, timestamp, showLabel, showLegend }
export const drawOverlays = (ctx, width, height, options) => {
  const { product, timestamp, showLabel, showLegend } = options;
  ctx.textBaseline = "middle";

  if (showLabel && timestamp) {
    const { clock, date } = formatTimestamp(timestamp);
    const text = `${product} · ${clock} · ${date}`;
    ctx.font = FONT;
    const w = ctx.measureText(text).width + 20;
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    roundRect(ctx, MARGIN, MARGIN, w, 26, 6);
    ctx.fillStyle = "#0f172a";
    ctx.fillText(text, MARGIN + 10, MARGIN + 13);
  }

  const legend = productLegendConfigs[product];
  if (showLegend && legend) {
    const last = legend.steps.length - 1;
    // Bar about 45% of the image height, within its limits
    const barH = Math.round(
      Math.min(BAR.maxHeight, Math.max(BAR.minHeight, height * 0.45)),
    );
    // Label every n-th value so labels keep LABEL_GAP apart
    const every = Math.max(1, Math.ceil(LABEL_GAP / (barH / last)));

    ctx.font = SMALL_FONT;
    const labelW = Math.max(
      ...legend.steps.map((step) => ctx.measureText(String(step.value)).width),
      ctx.measureText(legend.unit).width - BAR.width - 6,
    );
    const boxW = 8 + BAR.width + 6 + labelW + 8;
    const boxH = 8 + 14 + 6 + barH + 8; // unit line above the bar
    const x = width - MARGIN - boxW;
    const y = height - MARGIN - boxH;
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    roundRect(ctx, x, y, boxW, boxH, 6);

    // Unit on top
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "left";
    ctx.fillText(legend.unit, x + 8, y + 8 + 7);

    // Colors spread evenly, lowest value at the bottom
    const barX = x + 8;
    const barY = y + 8 + 14 + 6;
    const gradient = ctx.createLinearGradient(0, barY + barH, 0, barY);
    legend.steps.forEach((step, i) => {
      gradient.addColorStop(i / last, step.color);
    });
    ctx.fillStyle = gradient;
    ctx.fillRect(barX, barY, BAR.width, barH);

    // Values right of the bar: every n-th one and the highest
    ctx.fillStyle = "#0f172a";
    legend.steps.forEach((step, i) => {
      const isShown = i === last || (i % every === 0 && last - i >= every);
      if (!isShown) return;
      const labelY = barY + barH - (barH * i) / last;
      ctx.fillText(String(step.value), barX + BAR.width + 6, labelY);
    });
  }
};

/**
 * Picture of the map inside `frame` (DOMRect, screen pixels) as a PNG Blob,
 * with the overlays. Throws a SecurityError when a layer's server does not
 * allow CORS.
 */
export const captureMap = (map, frame, overlayOptions) => {
  const width = Math.round(frame.width);
  const height = Math.round(frame.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Background of the map area (seen where no tile is loaded)
  ctx.fillStyle = getComputedStyle(map.getContainer()).backgroundColor;
  ctx.fillRect(0, 0, width, height);
  drawMapLayers(ctx, map, frame);
  drawOverlays(ctx, width, height, overlayOptions);

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Không tạo được ảnh"));
      }, "image/png");
    } catch (error) {
      reject(error); // SecurityError: a layer without CORS
    }
  });
};
