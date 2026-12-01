import React, { useState } from "react";
import FieldShell from "./FieldShell";
import { angleOf, nearestOption, pointAt } from "../../lib/compass";

// Compass drawing, in SVG units (the SVG is drawn at this size in px)
const SIZE = 176;
const C = SIZE / 2; // centre
const RING = 70; // outer circle
const DOTS = 62; // circle where the direction dots sit
const LETTERS = 44; // circle where B, Đ, N, T sit
const CARDINALS = [
  { text: "B", degrees: 0 },
  { text: "Đ", degrees: 90 },
  { text: "N", degrees: 180 },
  { text: "T", degrees: 270 },
];

// Needle from the centre with an arrow head pointing at `degrees`.
// className sets the colour (text-*), used through currentColor.
const Needle = ({ degrees, className }) => {
  const tip = pointAt(C, C, DOTS, degrees);
  const base = pointAt(C, C, DOTS - 14, degrees);
  const left = pointAt(base.x, base.y, 7, degrees - 90);
  const right = pointAt(base.x, base.y, 7, degrees + 90);
  return (
    <g className={className}>
      <line
        x1={C}
        y1={C}
        x2={base.x}
        y2={base.y}
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <polygon
        points={`${tip.x},${tip.y} ${left.x},${left.y} ${right.x},${right.y}`}
        fill="currentColor"
      />
    </g>
  );
};

// Direction of travel {12}: click anywhere on the compass and the nearest of
// the template's directions is chosen (the way the storm is heading).
// Stores the option's code ("SSE"); shows its Vietnamese name.
const DirectionField = ({ field, value, error, onChange }) => {
  const options = [...(field.options || [])].sort(
    (a, b) => a.degrees - b.degrees,
  );
  const selected = options.find((o) => o.value === value) || null;
  // Direction under the mouse, previewed as a light needle
  const [hovered, setHovered] = useState(null);

  // Option under the pointer; null near the centre, where the angle is unclear
  const optionAt = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * SIZE;
    const y = ((e.clientY - box.top) / box.height) * SIZE;
    if (Math.hypot(x - C, y - C) < 10) return null;
    return nearestOption(options, angleOf(C, C, x, y));
  };

  const handleClick = (e) => {
    const option = optionAt(e);
    if (option) onChange(option.value);
  };

  // Arrow keys turn the needle one direction; Home goes back to north
  const handleKeyDown = (e) => {
    if (options.length === 0) return;
    if (e.key === "Home") {
      e.preventDefault();
      onChange(options[0].value);
      return;
    }
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[
      e.key
    ];
    if (!step) return;
    e.preventDefault();
    // Nothing chosen yet: right starts at north, left at the last direction
    const index = selected ? options.indexOf(selected) : step > 0 ? -1 : 0;
    onChange(options[(index + step + options.length) % options.length].value);
  };

  return (
    <FieldShell label={field.label} error={error}>
      <div className="flex flex-wrap items-center gap-5">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="slider"
          tabIndex={0}
          aria-label={`${field.label}: vòng la bàn`}
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={selected?.degrees}
          aria-valuetext={selected?.label ?? "Chưa chọn"}
          aria-invalid={!!error}
          onClick={handleClick}
          onPointerMove={(e) => setHovered(optionAt(e))}
          onPointerLeave={() => setHovered(null)}
          onKeyDown={handleKeyDown}
          className="shrink-0 cursor-pointer rounded-full outline-none select-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
        >
          <circle
            cx={C}
            cy={C}
            r={RING}
            strokeWidth="1.5"
            className={`fill-slate-50 dark:fill-slate-900/60 ${
              error ? "stroke-rose-500" : "stroke-slate-300 dark:stroke-slate-600"
            }`}
          />
          {/* One dot per direction, bigger on the four main ones */}
          {options.map((o) => {
            const p = pointAt(C, C, DOTS, o.degrees);
            return (
              <circle
                key={o.value}
                cx={p.x}
                cy={p.y}
                r={o.degrees % 90 === 0 ? 3.5 : 2.5}
                className="fill-slate-400 dark:fill-slate-500"
              />
            );
          })}
          {CARDINALS.map((c) => {
            const p = pointAt(C, C, LETTERS, c.degrees);
            return (
              <text
                key={c.text}
                x={p.x}
                y={p.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="13"
                fontWeight="700"
                className="fill-slate-900 dark:fill-slate-100"
              >
                {c.text}
              </text>
            );
          })}
          {hovered && hovered !== selected && (
            <Needle
              degrees={hovered.degrees}
              className="text-indigo-300 dark:text-indigo-800"
            />
          )}
          {selected && (
            <Needle
              degrees={selected.degrees}
              className="text-indigo-600 dark:text-indigo-400"
            />
          )}
          <circle
            cx={C}
            cy={C}
            r="5"
            className="fill-indigo-600 dark:fill-indigo-400"
          />
        </svg>

        <div className="flex min-w-48 flex-1 flex-col gap-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Hướng đang chọn
          </span>
          <div
            className={`flex min-h-11 items-center rounded-[10px] px-3 text-sm ${
              selected
                ? "bg-indigo-50 font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                : "bg-slate-50 text-slate-500 dark:bg-slate-900/60 dark:text-slate-400"
            }`}
          >
            {selected ? selected.label : "Chưa chọn"}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hovered
              ? `Bấm để chọn: ${hovered.label}`
              : "Bấm vào hướng mây đang đi tới; phím ← → để xoay."}
          </p>
        </div>
      </div>
    </FieldShell>
  );
};

export default DirectionField;
