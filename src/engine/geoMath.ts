import type { GeoPoint, Stroke } from '../types/sketch';

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle distance in meters between two geographic coordinates using
 * the Haversine formula. Accurate to well under 1% across city-block scales.
 */
export function haversineDistanceMeters(
  a: Pick<GeoPoint, 'lat' | 'lng'>,
  b: Pick<GeoPoint, 'lat' | 'lng'>,
): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Projects a lat/lng point into a local Cartesian plane in meters relative to
 * a site origin (equirectangular approximation, ideal for neighbourhood scales).
 */
export function latLngToLocalMeters(
  point: Pick<GeoPoint, 'lat' | 'lng'>,
  origin: { lat: number; lng: number },
): { x: number; y: number } {
  const metersPerDegLat = 111_132;
  const metersPerDegLng = 111_320 * Math.cos(toRadians(origin.lat));

  return {
    x: (point.lng - origin.lng) * metersPerDegLng,
    y: (point.lat - origin.lat) * metersPerDegLat,
  };
}

/**
 * Computes the real-world length of a stroke polyline in meters.
 */
export function computeStrokeLengthMeters(stroke: Stroke): number {
  if (stroke.points.length < 2) return 0;

  let total = 0;
  for (let i = 1; i < stroke.points.length; i++) {
    total += haversineDistanceMeters(stroke.points[i - 1], stroke.points[i]);
  }
  return total;
}

/**
 * Stamps a circular disk onto a 1m x 1m integer cell grid.
 * Using a Set of "x,y" cell keys ensures painting over the same spot multiple
 * times NEVER double-counts square meters, CO2, stormwater, or cost.
 */
function stampDiskOnMeterGrid(
  cx: number,
  cy: number,
  radiusMeters: number,
  cells: Set<string>,
): void {
  const r = Math.max(0.6, radiusMeters);
  const rSq = r * r;
  const minX = Math.floor(cx - r);
  const maxX = Math.ceil(cx + r);
  const minY = Math.floor(cy - r);
  const maxY = Math.ceil(cy + r);

  for (let gx = minX; gx <= maxX; gx++) {
    const dx = gx + 0.5 - cx;
    const dxSq = dx * dx;
    for (let gy = minY; gy <= maxY; gy++) {
      const dy = gy + 0.5 - cy;
      if (dxSq + dy * dy <= rSq) {
        cells.add(`${gx},${gy}`);
      }
    }
  }
}

/**
 * Rasterizes one or more area strokes onto a 1m x 1m deduplicated spatial grid
 * and returns the exact set of covered 1m² cells.
 */
export function rasterizeStrokesToMeterCells(
  strokes: Stroke[],
  origin: { lat: number; lng: number },
): Set<string> {
  const cells = new Set<string>();

  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;

    const baseRadius = Math.max(0.75, stroke.widthMeters / 2);
    const localPts = stroke.points.map((p) => ({
      ...latLngToLocalMeters(p, origin),
      pressure: p.pressure,
    }));

    if (localPts.length === 1) {
      stampDiskOnMeterGrid(localPts[0].x, localPts[0].y, baseRadius, cells);
      continue;
    }

    for (let i = 1; i < localPts.length; i++) {
      const p0 = localPts[i - 1];
      const p1 = localPts[i];
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const dist = Math.hypot(dx, dy);
      const step = Math.max(0.5, baseRadius * 0.45);
      const steps = Math.max(1, Math.ceil(dist / step));

      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const px = p0.x + dx * t;
        const py = p0.y + dy * t;
        stampDiskOnMeterGrid(px, py, baseRadius, cells);
      }
    }
  }

  return cells;
}

/**
 * Computes meters per CSS pixel at a given latitude and Leaflet zoom level.
 * Used to scale physical meter brush widths cleanly onto the map canvas.
 */
export function metersPerPixelAtZoom(lat: number, zoom: number): number {
  const earthCircumference = 40_075_016.686;
  return (earthCircumference * Math.cos(toRadians(lat))) / (256 * Math.pow(2, zoom));
}
