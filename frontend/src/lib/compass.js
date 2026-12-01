// Compass math for the direction field. Angles are in degrees, clockwise
// from north (0 = Bắc, 90 = Đông), like "degrees" in fields.json.

// Point at `radius` from the centre in the given direction (SVG: y goes down)
export const pointAt = (cx, cy, radius, degrees) => {
  const rad = (degrees * Math.PI) / 180;
  return { x: cx + radius * Math.sin(rad), y: cy - radius * Math.cos(rad) };
};

// Direction (0–360) of point (x, y) seen from the centre (cx, cy)
export const angleOf = (cx, cy, x, y) => {
  const degrees = (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
  return (degrees + 360) % 360;
};

// Gap between two directions, 0–180 (350° and 10° are 20° apart)
const gapBetween = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

// The option whose "degrees" is closest to the angle (null if no options)
export const nearestOption = (options, degrees) =>
  options.length === 0
    ? null
    : options.reduce((best, o) =>
        gapBetween(o.degrees, degrees) < gapBetween(best.degrees, degrees)
          ? o
          : best,
      );
