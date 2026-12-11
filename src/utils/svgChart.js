/**
 * Converts an array of { x, y } points into a smooth SVG cubic Bezier path
 * using Catmull-Rom to Bezier control point conversion.
 */
export function buildSmoothPath(points, tension = 0.25) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x},${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x},${points[0].y} L ${points[1].x},${points[1].y}`;
  }

  let d = `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : points.length - 1];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    // Clamp Y control points within chart bounds to prevent overshoot
    const minY = Math.min(p1.y, p2.y);
    const maxY = Math.max(p1.y, p2.y);
    const safeCp1y = Math.max(0, Math.min(100, Math.max(minY - 6, Math.min(maxY + 6, cp1y))));
    const safeCp2y = Math.max(0, Math.min(100, Math.max(minY - 6, Math.min(maxY + 6, cp2y))));

    d += ` C ${cp1x.toFixed(2)},${safeCp1y.toFixed(2)} ${cp2x.toFixed(2)},${safeCp2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }

  return d;
}
