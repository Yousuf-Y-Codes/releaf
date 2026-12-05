import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import L from 'leaflet';
import { BRUSHES, BRUSH_ORDER, SQ_METERS_PER_TREE } from '../data/oakvilleData';
import {
  computeStrokeLengthMeters,
  metersPerPixelAtZoom,
  rasterizeStrokesToMeterCells,
} from '../engine/geoMath';
import {
  evaluatePlacement,
  getRuleForZoneAndBrush,
  getZoneAnchor,
} from '../engine/zoning';
import type {
  BasemapMode,
  BrushId,
  GeoPoint,
  InteractionMode,
  OakvilleLocation,
  PlacementFeedback,
  Stroke,
} from '../types/sketch';

const brushArt: Partial<Record<BrushId, HTMLImageElement | 'missing'>> = {};
let requestStampRedraw = () => {};

function brushArtImage(id: BrushId): HTMLImageElement | null {
  const cached = brushArt[id];
  if (cached === 'missing') return null;
  if (cached instanceof HTMLImageElement) {
    return cached.complete && cached.naturalWidth > 0 ? cached : null;
  }
  const img = new Image();
  brushArt[id] = img;
  img.onload = () => {
    if (img.naturalWidth > 0) requestStampRedraw();
  };
  img.onerror = () => {
    brushArt[id] = 'missing';
  };
  img.src = `/art/${id}.png`;
  return null;
}

function paintArtStamps(
  ctx: CanvasRenderingContext2D,
  brushId: BrushId,
  screenPts: { x: number; y: number }[],
  pxWidth: number,
  spacingScale: number,
  sizeScale: number,
): boolean {
  const stamp = brushArtImage(brushId);
  if (!stamp) return false;
  const step = Math.max(26, pxWidth * spacingScale);
  const size = Math.max(16, pxWidth * sizeScale);
  let walked = step;
  ctx.save();
  ctx.shadowColor = 'rgba(28, 49, 38, 0.38)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 1.5;
  ctx.shadowOffsetY = 2.5;
  for (let i = 0; i < screenPts.length; i++) {
    const pt = screenPts[i];
    if (i > 0) {
      walked += Math.hypot(pt.x - screenPts[i - 1].x, pt.y - screenPts[i - 1].y);
    }
    if (i > 0 && walked < step) continue;
    walked = 0;
    ctx.drawImage(stamp, pt.x - size / 2, pt.y - size / 2, size, size);
  }
  ctx.restore();
  return true;
}

export interface MapCanvasHandle {
  captureSnapshot: () => string;
  zoomIn: () => void;
  zoomOut: () => void;
  recenter: () => void;
}

interface MapCanvasProps {
  location: OakvilleLocation;
  basemap: BasemapMode;
  interactionMode: InteractionMode;
  activeBrush: BrushId;
  brushWidthMeters: number;
  strokes: Stroke[];
  compareEnabled: boolean;
  showZones: boolean;
  strictZoning: boolean;
  budgetBlocked: boolean;
  modalOpen?: boolean;
  onAddStroke: (stroke: Stroke) => void;
  onEraseStroke: (strokeId: string) => void;
  onNotify: (message: string, tone: 'info' | 'warn' | 'success') => void;
}

interface ProjectedLabel {
  id: string;
  shortLabel: string;
  name: string;
  tip: string;
  status: 'ideal' | 'allowed' | 'blocked';
  x: number;
  y: number;
}

interface StrokePopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

function summarizeSingleStroke(stroke: Stroke, origin: { lat: number; lng: number }): string {
  const brush = BRUSHES[stroke.brushId];
  if (brush.mode === 'linear') {
    const m = Math.round(computeStrokeLengthMeters(stroke));
    if (m <= 0) return '';
    const co2 = Math.round(m * brush.co2KgPerUnitPerYear);
    return `+${m}m bike lane • +${co2} kg CO₂/yr`;
  }
  const sqm = rasterizeStrokesToMeterCells([stroke], origin).size;
  if (sqm <= 0) return '';
  if (stroke.brushId === 'trees') {
    const trees = Math.max(1, Math.round(sqm / SQ_METERS_PER_TREE));
    const water = Math.round(sqm * brush.stormwaterLitersPerUnit);
    return `+${trees} native trees • +${(water / 1000).toFixed(1)}k L`;
  }
  if (stroke.brushId === 'raingarden') {
    const water = Math.round(sqm * brush.stormwaterLitersPerUnit);
    return `+${sqm} m² depaved • +${(water / 1000).toFixed(1)}k L/storm`;
  }
  if (stroke.brushId === 'foodgarden') {
    const kg = Math.round(sqm * brush.produceKgPerUnitPerYear);
    return `+${sqm} m² garden • +${kg} kg food/yr`;
  }
  const kwh = Math.round(sqm * brush.solarKwhPerUnitPerYear);
  return `+${sqm} m² solar • +${(kwh / 1000).toFixed(1)} MWh/yr`;
}

const TILE_URLS: Record<'satellite' | 'street', { url: string; attribution: string }> = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, Maxar, Earthstar Geographics',
  },
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
};

function createRedHatchPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = 12;
  tile.height = 12;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  tctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
  tctx.fillRect(0, 0, 12, 12);
  tctx.strokeStyle = 'rgba(239, 68, 68, 0.42)';
  tctx.lineWidth = 1.4;
  tctx.beginPath();
  tctx.moveTo(-2, 10);
  tctx.lineTo(10, -2);
  tctx.moveTo(2, 14);
  tctx.lineTo(14, 2);
  tctx.stroke();
  return ctx.createPattern(tile, 'repeat');
}

// Residential land-use polygons cover whole neighbourhoods, including streets
// and the school. Drawing them paints every map red. Placement is still
// blocked in zoning.ts. House footprints are kind "building" and draw below.
const ZONE_DRAW_ORDER: Array<
  'commercial' | 'park' | 'forest' | 'parking' | 'road' | 'sports' | 'water' | 'building'
> = [
  'commercial',
  'park',
  'forest',
  'parking',
  'road',
  'sports',
  'water',
  'building',
];

function renderStudyBoundaryAndZones(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  location: OakvilleLocation,
  activeBrush: BrushId,
  map: L.Map,
  showZones: boolean,
): void {
  if (!showZones) return;

  const redHatch = createRedHatchPattern(ctx);

  // Whisper-clean full-viewport buildable veil so satellite imagery stays razor-sharp
  ctx.save();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
  ctx.fillRect(0, 0, width, height);

  // Layer ALL real OpenStreetMap features across the entire neighbourhood cleanly by z-order
  for (const kind of ZONE_DRAW_ORDER) {
    for (const zone of location.zones) {
      if (zone.kind !== kind || zone.coords.length < 2) continue;

      const pts = zone.coords.map(([lat, lng]) => map.latLngToContainerPoint([lat, lng]));

      // Fast off-screen cull for 60fps smooth panning across 250+ features
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      if (maxX < -40 || minX > width + 40 || maxY < -40 || minY > height + 40) {
        continue;
      }

      const rule = getRuleForZoneAndBrush(zone.kind, activeBrush, zone.name);
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      if (zone.kind === 'road') {
        const centerLat = zone.coords[0][0];
        const mpp = metersPerPixelAtZoom(centerLat, map.getZoom());
        const corridorPx = ((zone.roadHalfWidthMeters ?? 10) * 2) / Math.max(0.05, mpp);

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }

        if (rule.status === 'ideal') {
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.34)';
          ctx.lineWidth = corridorPx;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.92)';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.stroke();
        } else if (rule.status === 'blocked') {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.24)';
          ctx.lineWidth = corridorPx;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([5, 6]);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();

      if (rule.status === 'ideal') {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.96)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
      } else if (rule.status === 'blocked') {
        ctx.fillStyle = 'rgba(185, 28, 28, 0.28)';
        ctx.fill();
        if (redHatch) {
          ctx.fillStyle = redHatch;
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(252, 165, 165, 0.88)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  ctx.restore();
}

function renderStrokeOnContext(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  map: L.Map,
): void {
  if (stroke.points.length === 0) return;

  const brush = BRUSHES[stroke.brushId];
  const centerLat = stroke.points[0].lat;
  const mpp = metersPerPixelAtZoom(centerLat, map.getZoom());
  const pxWidth = Math.max(7, Math.min(180, stroke.widthMeters / Math.max(0.05, mpp)));

  const screenPts = stroke.points.map((pt) => {
    const p = map.latLngToContainerPoint([pt.lat, pt.lng]);
    return { x: p.x, y: p.y, pressure: pt.pressure };
  });

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const traceSmoothPath = () => {
    ctx.beginPath();
    if (screenPts.length === 1) {
      ctx.arc(screenPts[0].x, screenPts[0].y, pxWidth / 2, 0, Math.PI * 2);
      return;
    }
    ctx.moveTo(screenPts[0].x, screenPts[0].y);
    for (let i = 1; i < screenPts.length - 1; i++) {
      const midX = (screenPts[i].x + screenPts[i + 1].x) / 2;
      const midY = (screenPts[i].y + screenPts[i + 1].y) / 2;
      ctx.quadraticCurveTo(screenPts[i].x, screenPts[i].y, midX, midY);
    }
    const last = screenPts[screenPts.length - 1];
    ctx.lineTo(last.x, last.y);
  };

  if (stroke.brushId === 'bikelane') {
    traceSmoothPath();
    ctx.strokeStyle = 'rgba(21, 128, 61, 0.9)';
    ctx.lineWidth = pxWidth + 6;
    ctx.stroke();

    traceSmoothPath();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.96)';
    ctx.lineWidth = pxWidth;
    ctx.stroke();

    traceSmoothPath();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = Math.max(2, pxWidth * 0.16);
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    paintArtStamps(ctx, 'bikelane', screenPts, pxWidth, 2.4, 0.9);
    ctx.restore();
    return;
  }

  // Soft elevation drop shadow
  if (screenPts.length === 1) {
    ctx.fillStyle = 'rgba(10, 25, 16, 0.24)';
    ctx.beginPath();
    ctx.arc(screenPts[0].x + 3, screenPts[0].y + 4, pxWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.save();
    ctx.translate(3, 4);
    traceSmoothPath();
    ctx.strokeStyle = 'rgba(10, 25, 16, 0.24)';
    ctx.lineWidth = pxWidth;
    ctx.stroke();
    ctx.restore();
  }

  // Main textured stroke body
  traceSmoothPath();
  if (screenPts.length === 1) {
    ctx.fillStyle = `${brush.color}d4`;
    ctx.fill();
  } else {
    ctx.strokeStyle = `${brush.color}d4`;
    ctx.lineWidth = pxWidth;
    ctx.stroke();
  }

  const stamped = paintArtStamps(ctx, stroke.brushId, screenPts, pxWidth, 1.15, 0.95);
  if (stamped) {
    ctx.restore();
    return;
  }

  const stepPx = Math.max(12, pxWidth * 0.65);
  let accum = 0;

  for (let i = 0; i < screenPts.length; i++) {
    const pt = screenPts[i];
    if (i > 0) {
      accum += Math.hypot(pt.x - screenPts[i - 1].x, pt.y - screenPts[i - 1].y);
      if (accum < stepPx && i < screenPts.length - 1) continue;
      accum = 0;
    }

    const r = Math.max(4, pxWidth * 0.38 * (0.75 + pt.pressure * 0.35));

    if (stroke.brushId === 'trees') {
      // Multi-layered sunlit botanical watercolour oak/maple crown
      ctx.fillStyle = 'rgba(21, 128, 61, 0.65)';
      ctx.beginPath();
      ctx.arc(pt.x + r * 0.14, pt.y + r * 0.14, r * 0.88, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(74, 222, 128, 0.58)';
      ctx.beginPath();
      ctx.arc(pt.x - r * 0.18, pt.y - r * 0.2, r * 0.68, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(187, 247, 208, 0.42)';
      ctx.beginPath();
      ctx.arc(pt.x - r * 0.3, pt.y - r * 0.3, r * 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(6, 78, 59, 0.78)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 0.92, 0, Math.PI * 2);
      ctx.stroke();
    } else if (stroke.brushId === 'raingarden') {
      // Water-infiltration ripple + native Ontario pollinator wildflowers
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 0.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 0.52, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(pt.x + r * 0.42, pt.y - r * 0.3, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8b4fe';
      ctx.beginPath();
      ctx.arc(pt.x - r * 0.38, pt.y + r * 0.32, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (stroke.brushId === 'foodgarden') {
      // Cedar raised-bed soil frame + lush garden rows + tiny tomato accent
      const bw = r * 1.15;
      const bh = r * 0.85;
      ctx.fillStyle = 'rgba(120, 53, 15, 0.52)';
      ctx.fillRect(pt.x - bw / 2, pt.y - bh / 2, bw, bh);
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(pt.x - bw / 2, pt.y - bh / 2, bw, bh);

      ctx.strokeStyle = 'rgba(190, 242, 100, 0.95)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pt.x - bw * 0.34, pt.y - bh * 0.18);
      ctx.lineTo(pt.x + bw * 0.34, pt.y - bh * 0.18);
      ctx.moveTo(pt.x - bw * 0.34, pt.y + bh * 0.18);
      ctx.lineTo(pt.x + bw * 0.34, pt.y + bh * 0.18);
      ctx.stroke();

      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(pt.x + bw * 0.2, pt.y - bh * 0.18, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (stroke.brushId === 'solar') {
      // Architectural photovoltaic sapphire module with metallic glint
      const box = r * 1.18;
      const h = box * 0.74;
      ctx.fillStyle = 'rgba(29, 78, 216, 0.88)';
      ctx.fillRect(pt.x - box / 2, pt.y - h / 2, box, h);
      // Sunlight diagonal reflection sheen
      ctx.fillStyle = 'rgba(147, 197, 253, 0.26)';
      ctx.beginPath();
      ctx.moveTo(pt.x - box / 2, pt.y - h / 2);
      ctx.lineTo(pt.x, pt.y - h / 2);
      ctx.lineTo(pt.x - box * 0.2, pt.y + h / 2);
      ctx.lineTo(pt.x - box / 2, pt.y + h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(219, 234, 254, 0.95)';
      ctx.lineWidth = 1.15;
      ctx.strokeRect(pt.x - box / 2, pt.y - h / 2, box, h);
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y - h / 2);
      ctx.lineTo(pt.x, pt.y + h / 2);
      ctx.moveTo(pt.x - box / 2, pt.y);
      ctx.lineTo(pt.x + box / 2, pt.y);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Renders the REAL OpenStreetMap buildings, parking lots, sports fields, and roads
 * onto a crisp architectural blueprint backdrop — 100% Wi-Fi independent!
 */
function renderOfflineBlueprint(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  location: OakvilleLocation,
  map: L.Map,
): void {
  ctx.save();
  ctx.fillStyle = '#0c2335';
  ctx.fillRect(0, 0, width, height);

  // Drafting grid
  ctx.strokeStyle = 'rgba(148, 210, 235, 0.12)';
  ctx.lineWidth = 1;
  const grid = 28;
  for (let x = 0; x < width; x += grid) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += grid) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Draw real OpenStreetMap site polygons in exact geo-coordinates
  for (const zone of location.zones) {
    const pts = zone.coords.map(([lat, lng]) => map.latLngToContainerPoint([lat, lng]));
    if (pts.length < 2) continue;

    ctx.save();
    if (zone.kind === 'road') {
      const mpp = metersPerPixelAtZoom(zone.coords[0][0], map.getZoom());
      const roadPx = ((zone.roadHalfWidthMeters ?? 11) * 1.8) / Math.max(0.05, mpp);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = roadPx;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();

    if (zone.kind === 'building') {
      ctx.fillStyle = 'rgba(30, 64, 95, 0.9)';
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.lineWidth = 1.6;
    } else if (zone.kind === 'water') {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 1.5;
    } else if (zone.kind === 'parking' || zone.kind === 'commercial') {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
      ctx.strokeStyle = 'rgba(253, 186, 116, 0.65)';
      ctx.lineWidth = 1.3;
    } else if (zone.kind === 'sports' || zone.kind === 'park' || zone.kind === 'forest') {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.55)';
      ctx.lineWidth = 1.3;
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1;
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export const MapCanvas = forwardRef<MapCanvasHandle, MapCanvasProps>(
  (
    {
      location,
      basemap,
      interactionMode,
      activeBrush,
      brushWidthMeters,
      strokes,
      compareEnabled,
      showZones,
      strictZoning,
      budgetBlocked,
      modalOpen = false,
      onAddStroke,
      onEraseStroke,
      onNotify,
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapDivRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const tileLayerRef = useRef<L.TileLayer | null>(null);

    const activeStrokeRef = useRef<Stroke | null>(null);
    const isPointerDownRef = useRef(false);
    const isPanningRef = useRef(false);
    const isErasingStrokeRef = useRef(false);
    const lastPanPointRef = useRef<{ x: number; y: number } | null>(null);
    const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const lastPinchRef = useRef<{ midX: number; midY: number; dist: number } | null>(null);
    const wheelAccumRef = useRef(0);
    const lastWarnTimeRef = useRef<number>(0);

    const [spaceHeld, setSpaceHeld] = useState(false);
    const spaceHeldRef = useRef(false);
    spaceHeldRef.current = spaceHeld;

    const [isActivelyPanning, setIsActivelyPanning] = useState(false);

    const strokesRef = useRef<Stroke[]>(strokes);
    strokesRef.current = strokes;

    const basemapRef = useRef<BasemapMode>(basemap);
    basemapRef.current = basemap;

    const locationRef = useRef<OakvilleLocation>(location);
    locationRef.current = location;

    const activeBrushRef = useRef<BrushId>(activeBrush);
    activeBrushRef.current = activeBrush;

    const showZonesRef = useRef<boolean>(showZones);
    showZonesRef.current = showZones;

    const [comparePct, setComparePct] = useState(50);
    const comparePctRef = useRef(comparePct);
    comparePctRef.current = comparePct;

    const compareEnabledRef = useRef(compareEnabled);
    compareEnabledRef.current = compareEnabled;

    const [hoverInfo, setHoverInfo] = useState<PlacementFeedback | null>(null);
    const [labels, setLabels] = useState<ProjectedLabel[]>([]);
    const [penDetected, setPenDetected] = useState(false);
    const [strokePopups, setStrokePopups] = useState<StrokePopup[]>([]);
    const [showControlsHelp, setShowControlsHelp] = useState(false);

    const spawnStrokePopup = useCallback((stroke: Stroke) => {
      const map = mapInstanceRef.current;
      if (!map || stroke.points.length === 0) return;
      const text = summarizeSingleStroke(stroke, locationRef.current.center);
      if (!text) return;
      const mid = stroke.points[Math.floor(stroke.points.length / 2)];
      const pt = map.latLngToContainerPoint([mid.lat, mid.lng]);
      const id = Date.now() + Math.random();
      const color = BRUSHES[stroke.brushId].color;
      setStrokePopups((prev) => [...prev.slice(-3), { id, x: pt.x, y: pt.y, text, color }]);
      window.setTimeout(() => {
        setStrokePopups((prev) => prev.filter((p) => p.id !== id));
      }, 2150);
    }, []);

    const cursorRef = useRef<{
      x: number;
      y: number;
      status: 'ideal' | 'allowed' | 'blocked';
    } | null>(null);
    const brushWidthRef = useRef<number>(brushWidthMeters);
    brushWidthRef.current = brushWidthMeters;
    const interactionModeRef = useRef<InteractionMode>(interactionMode);
    interactionModeRef.current = interactionMode;

    const computeProjectedLabels = useCallback(() => {
      const map = mapInstanceRef.current;
      const container = containerRef.current;
      if (!map || !container) return;

      const w = container.clientWidth;
      const h = container.clientHeight;

      const projected: ProjectedLabel[] = [];
      for (const zone of locationRef.current.zones) {
        if (!zone.shortLabel) continue;
        const [lat, lng] = getZoneAnchor(zone);
        const pt = map.latLngToContainerPoint([lat, lng]);
        if (pt.x < 30 || pt.x > w - 30 || pt.y < 60 || pt.y > h - 90) continue;
        const rule = getRuleForZoneAndBrush(zone.kind, activeBrushRef.current, zone.name);
        projected.push({
          id: zone.id,
          shortLabel: zone.shortLabel,
          name: zone.name,
          tip: zone.tip,
          status: rule.status,
          x: pt.x,
          y: pt.y,
        });
      }
      setLabels(projected);
    }, []);

    const redraw = useCallback(() => {
      const canvas = canvasRef.current;
      const map = mapInstanceRef.current;
      if (!canvas || !map) return;

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (basemapRef.current === 'blueprint') {
        renderOfflineBlueprint(ctx, width, height, locationRef.current, map);
      }

      if (!compareEnabledRef.current) {
        renderStudyBoundaryAndZones(
          ctx,
          width,
          height,
          locationRef.current,
          activeBrushRef.current,
          map,
          showZonesRef.current,
        );
      }

      if (compareEnabledRef.current) {
        const splitX = (comparePctRef.current / 100) * width;
        ctx.save();
        ctx.beginPath();
        ctx.rect(splitX, 0, width - splitX, height);
        ctx.clip();
      }

      for (const stroke of strokesRef.current) {
        renderStrokeOnContext(ctx, stroke, map);
      }
      if (activeStrokeRef.current) {
        renderStrokeOnContext(ctx, activeStrokeRef.current, map);
      }

      if (compareEnabledRef.current) {
        ctx.restore();
      }

      // Live real-scale stylus brush ring preview (hidden while panning!)
      const cursor = cursorRef.current;
      if (
        cursor &&
        interactionModeRef.current === 'draw' &&
        !spaceHeldRef.current &&
        !isPanningRef.current &&
        !compareEnabledRef.current
      ) {
        const mpp = metersPerPixelAtZoom(locationRef.current.center.lat, map.getZoom());
        const radiusPx = Math.max(
          5,
          Math.min(90, brushWidthRef.current / Math.max(0.05, mpp) / 2),
        );
        ctx.save();
        ctx.beginPath();
        ctx.arc(cursor.x, cursor.y, radiusPx, 0, Math.PI * 2);
        if (cursor.status === 'blocked') {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
          ctx.strokeStyle = 'rgba(220, 38, 38, 0.95)';
          ctx.lineWidth = 2;
          ctx.fill();
          ctx.stroke();
          // Crisp X inside blocked cursor
          const arm = Math.min(7, radiusPx * 0.45);
          ctx.beginPath();
          ctx.moveTo(cursor.x - arm, cursor.y - arm);
          ctx.lineTo(cursor.x + arm, cursor.y + arm);
          ctx.moveTo(cursor.x + arm, cursor.y - arm);
          ctx.lineTo(cursor.x - arm, cursor.y + arm);
          ctx.stroke();
        } else if (cursor.status === 'ideal') {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
          ctx.strokeStyle = 'rgba(5, 150, 105, 0.95)';
          ctx.lineWidth = 2;
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 4]);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
      computeProjectedLabels();
    }, [computeProjectedLabels]);

    useEffect(() => {
      requestStampRedraw = () => redraw();
      for (const id of BRUSH_ORDER) brushArtImage(id);
      return () => {
        requestStampRedraw = () => {};
      };
    }, [redraw]);

    // Initialize Leaflet map once with comfortable site pan/zoom limits
    useEffect(() => {
      if (!mapDivRef.current || mapInstanceRef.current) return;

      const [[south, west], [north, east]] = location.studyBounds;
      const mapLimitBounds = L.latLngBounds([south, west], [north, east]);

      const map = L.map(mapDivRef.current, {
        center: [location.center.lat, location.center.lng],
        zoom: location.zoom,
        zoomControl: false,
        dragging: false, // Handled directly & smoothly by our unified pointer/gesture controller
        scrollWheelZoom: false,
        doubleClickZoom: false,
        zoomSnap: 0.25,
        zoomDelta: 0.5,
        maxZoom: 19,
        minZoom: 16.5,
        maxBounds: mapLimitBounds,
        maxBoundsViscosity: 0.9,
      });

      mapInstanceRef.current = map;

      const handleMapEvent = () => redraw();
      map.on('move', handleMapEvent);
      map.on('zoom', handleMapEvent);
      map.on('zoomend', handleMapEvent);
      map.on('resize', handleMapEvent);

      const resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
        redraw();
      });
      if (containerRef.current) {
        resizeObserver.observe(containerRef.current);
      }

      return () => {
        resizeObserver.disconnect();
        map.off('move', handleMapEvent);
        map.off('zoom', handleMapEvent);
        map.off('zoomend', handleMapEvent);
        map.off('resize', handleMapEvent);
        map.remove();
        mapInstanceRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Switch basemap tiles
    useEffect(() => {
      const map = mapInstanceRef.current;
      if (!map) return;

      if (tileLayerRef.current) {
        map.removeLayer(tileLayerRef.current);
        tileLayerRef.current = null;
      }

      if (basemap !== 'blueprint') {
        const cfg = TILE_URLS[basemap];
        const layer = L.tileLayer(cfg.url, {
          attribution: cfg.attribution,
          maxZoom: 19,
          crossOrigin: true,
        });
        layer.addTo(map);
        tileLayerRef.current = layer;
      }

      redraw();
    }, [basemap, redraw]);

    // Fly to location and update map pan limits whenever site changes
    useEffect(() => {
      const map = mapInstanceRef.current;
      if (!map) return;
      const [[south, west], [north, east]] = location.studyBounds;
      const mapLimitBounds = L.latLngBounds([south, west], [north, east]);
      map.setMaxBounds(mapLimitBounds);
      map.setView([location.center.lat, location.center.lng], location.zoom, {
        animate: true,
      });
      setHoverInfo(null);
      redraw();
    }, [location, redraw]);

    // Hold Spacebar anywhere to temporarily grab-pan the map (Krita / Figma style!)
    // Disabled while a modal is open or when a button/input has focus so Space still clicks buttons.
    useEffect(() => {
      if (modalOpen) {
        setSpaceHeld(false);
        return;
      }
      const onKeyDown = (e: KeyboardEvent) => {
        if (
          e.code === 'Space' &&
          !(e.target instanceof HTMLInputElement) &&
          !(e.target instanceof HTMLTextAreaElement) &&
          !(e.target instanceof HTMLSelectElement) &&
          !(e.target instanceof HTMLButtonElement)
        ) {
          e.preventDefault();
          if (!spaceHeldRef.current) {
            setSpaceHeld(true);
            redraw();
          }
        }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        if (e.code === 'Space') {
          setSpaceHeld(false);
          redraw();
        }
      };
      const onBlur = () => setSpaceHeld(false);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
      };
    }, [modalOpen, redraw]);

    // Redraw on strokes / active brush / zone visibility / compare slider change
    useEffect(() => {
      redraw();
    }, [strokes, activeBrush, showZones, compareEnabled, comparePct, redraw]);

    useImperativeHandle(
      ref,
      () => ({
        captureSnapshot: () => {
          const map = mapInstanceRef.current;
          const canvas = canvasRef.current;
          if (!map || !canvas) return '';

          const exportCanvas = document.createElement('canvas');
          const w = Math.max(800, canvas.clientWidth);
          const h = Math.max(460, canvas.clientHeight);
          exportCanvas.width = w;
          exportCanvas.height = h;
          const ctx = exportCanvas.getContext('2d');
          if (!ctx) return '';

          renderOfflineBlueprint(ctx, w, h, locationRef.current, map);
          for (const stroke of strokesRef.current) {
            renderStrokeOnContext(ctx, stroke, map);
          }

          ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
          ctx.fillRect(16, h - 42, 310, 28);
          ctx.fillStyle = '#ecfdf5';
          ctx.font = '600 12px "DM Sans", sans-serif';
          ctx.fillText(`ReLeaf • ${locationRef.current.name}`, 26, h - 24);

          return exportCanvas.toDataURL('image/png');
        },
        zoomIn: () => mapInstanceRef.current?.zoomIn(),
        zoomOut: () => mapInstanceRef.current?.zoomOut(),
        recenter: () =>
          mapInstanceRef.current?.setView(
            [locationRef.current.center.lat, locationRef.current.center.lng],
            locationRef.current.zoom,
            { animate: true },
          ),
      }),
      [],
    );

    const getGeoPointFromPointer = (e: React.PointerEvent<HTMLCanvasElement>): GeoPoint | null => {
      const map = mapInstanceRef.current;
      const canvas = canvasRef.current;
      if (!map || !canvas) return null;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const latLng = map.containerPointToLatLng([x, y]);

      const rawPressure = e.pointerType === 'pen' ? e.pressure : 0.72;
      const pressure = Math.max(0.25, Math.min(1, rawPressure || 0.72));

      return { lat: latLng.lat, lng: latLng.lng, pressure };
    };

    const emitThrottledWarn = (msg: string) => {
      const now = Date.now();
      if (now - lastWarnTimeRef.current > 1600) {
        lastWarnTimeRef.current = now;
        onNotify(msg, 'warn');
      }
    };

    const eraseNearestStroke = (clientX: number, clientY: number) => {
      const map = mapInstanceRef.current;
      const canvas = canvasRef.current;
      if (!map || !canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const thresholdPx = 24;
      for (let s = strokesRef.current.length - 1; s >= 0; s--) {
        const stroke = strokesRef.current[s];
        for (const pt of stroke.points) {
          const sp = map.latLngToContainerPoint([pt.lat, pt.lng]);
          if (Math.hypot(sp.x - x, sp.y - y) <= thresholdPx) {
            onEraseStroke(stroke.id);
            return;
          }
        }
      }
    };

    // Non-passive native wheel listener for smooth cursor-centered zoom with zero console warnings
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const onNativeWheel = (e: WheelEvent) => {
        const map = mapInstanceRef.current;
        if (!map) return;
        e.preventDefault();
        wheelAccumRef.current += e.deltaY;
        if (Math.abs(wheelAccumRef.current) < 35) return;

        const zoomStep = wheelAccumRef.current < 0 ? 0.5 : -0.5;
        wheelAccumRef.current = 0;

        const rect = canvas.getBoundingClientRect();
        const targetLatLng = map.containerPointToLatLng([
          e.clientX - rect.left,
          e.clientY - rect.top,
        ]);
        const nextZoom = Math.max(16.5, Math.min(19, map.getZoom() + zoomStep));
        map.setZoomAround(targetLatLng, nextZoom, { animate: false });
        redraw();
      };
      canvas.addEventListener('wheel', onNativeWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', onNativeWheel);
    }, [redraw]);

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      if (e.pointerType === 'pen') setPenDetected(true);

      // Track multi-touch pointers for seamless 2-finger pan & pinch-zoom (Procreate style!)
      if (e.pointerType === 'touch') {
        activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouchesRef.current.size >= 2) {
          // Cancel any accidental 1-finger stroke that just started
          if (activeStrokeRef.current && activeStrokeRef.current.points.length <= 5) {
            activeStrokeRef.current = null;
          }
          isPointerDownRef.current = false;
          isPanningRef.current = true;
          setIsActivelyPanning(true);
          const pts = Array.from(activeTouchesRef.current.values());
          lastPinchRef.current = {
            midX: (pts[0].x + pts[1].x) / 2,
            midY: (pts[0].y + pts[1].y) / 2,
            dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
          };
          redraw();
          return;
        }
      }

      // Pan triggers: Pan tool, Spacebar held, Right-click, or Middle-click drag
      const wantsPan =
        interactionMode === 'pan' ||
        spaceHeldRef.current ||
        e.button === 1 ||
        e.button === 2;

      if (wantsPan) {
        isPanningRef.current = true;
        setIsActivelyPanning(true);
        lastPanPointRef.current = { x: e.clientX, y: e.clientY };
        return;
      }

      // Erase triggers: Erase tool OR stylus eraser tip (button === 5)
      if (interactionMode === 'erase' || e.button === 5) {
        isPointerDownRef.current = true;
        isErasingStrokeRef.current = true;
        eraseNearestStroke(e.clientX, e.clientY);
        return;
      }

      if (e.button !== 0 && e.pointerType === 'mouse') return;

      if (budgetBlocked) {
        emitThrottledWarn(
          'Out of budget. Undo a stroke, or raise the cap.',
        );
        return;
      }

      const geoPt = getGeoPointFromPointer(e);
      if (!geoPt) return;

      const placement = evaluatePlacement(
        geoPt.lat,
        geoPt.lng,
        activeBrush,
        locationRef.current.zones,
        locationRef.current.studyBounds,
      );
      setHoverInfo(placement);

      // Always enforce the outer map boundary; enforce interior land-use rules when strictZoning is ON
      if (
        placement.zoneKind === 'outside' ||
        (strictZoning && placement.status === 'blocked')
      ) {
        emitThrottledWarn(placement.reason);
        return;
      }

      isPointerDownRef.current = true;
      isErasingStrokeRef.current = false;
      activeStrokeRef.current = {
        id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        brushId: activeBrush,
        widthMeters: brushWidthMeters,
        points: [geoPt],
      };
      redraw();
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const map = mapInstanceRef.current;
      const canvas = canvasRef.current;

      // 1) Two-finger touch pan & pinch-zoom
      if (e.pointerType === 'touch' && activeTouchesRef.current.has(e.pointerId)) {
        activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouchesRef.current.size >= 2 && map && canvas) {
          const pts = Array.from(activeTouchesRef.current.values());
          const midX = (pts[0].x + pts[1].x) / 2;
          const midY = (pts[0].y + pts[1].y) / 2;
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);

          if (lastPinchRef.current) {
            const dx = midX - lastPinchRef.current.midX;
            const dy = midY - lastPinchRef.current.midY;
            map.panBy([-dx, -dy], { animate: false });

            if (lastPinchRef.current.dist > 20 && Math.abs(dist - lastPinchRef.current.dist) > 12) {
              const scaleDelta = dist / lastPinchRef.current.dist;
              const zoomDelta = Math.log2(scaleDelta);
              const rect = canvas.getBoundingClientRect();
              const anchor = map.containerPointToLatLng([midX - rect.left, midY - rect.top]);
              const nextZoom = Math.max(16.5, Math.min(19, map.getZoom() + zoomDelta));
              map.setZoomAround(anchor, nextZoom, { animate: false });
              lastPinchRef.current = { midX, midY, dist };
            } else {
              lastPinchRef.current = { ...lastPinchRef.current, midX, midY };
            }
            redraw();
          } else {
            lastPinchRef.current = { midX, midY, dist };
          }
          return;
        }
      }

      // 2) Smooth 1:1 mouse/stylus/spacebar drag panning
      if (isPanningRef.current && lastPanPointRef.current && map) {
        const dx = e.clientX - lastPanPointRef.current.x;
        const dy = e.clientY - lastPanPointRef.current.y;
        lastPanPointRef.current = { x: e.clientX, y: e.clientY };
        map.panBy([-dx, -dy], { animate: false });
        redraw();
        return;
      }

      const geoPt = getGeoPointFromPointer(e);

      // 3) Live location / zoning hover indicator + real-scale brush preview ring
      if (geoPt && canvas && interactionMode === 'draw' && !spaceHeldRef.current) {
        const rect = canvas.getBoundingClientRect();
        const placement = evaluatePlacement(
          geoPt.lat,
          geoPt.lng,
          activeBrush,
          locationRef.current.zones,
          locationRef.current.studyBounds,
        );
        setHoverInfo(placement);
        const isDisallowed =
          placement.zoneKind === 'outside' ||
          (strictZoning && placement.status === 'blocked');

        cursorRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          status: isDisallowed
            ? 'blocked'
            : placement.status === 'blocked'
              ? 'allowed'
              : placement.status,
        };

        if (isPointerDownRef.current && !isErasingStrokeRef.current && isDisallowed) {
          // Cleanly end the current valid stroke at the boundary so it NEVER bridges across a building/road or outside the map!
          if (activeStrokeRef.current) {
            const committed = activeStrokeRef.current;
            onAddStroke(committed);
            spawnStrokePopup(committed);
            activeStrokeRef.current = null;
          }
          isPointerDownRef.current = false;
          emitThrottledWarn(placement.reason);
          redraw();
          return;
        }

        if (!isPointerDownRef.current) {
          redraw();
          return;
        }
      }

      if (!isPointerDownRef.current) return;

      if (isErasingStrokeRef.current || interactionMode === 'erase') {
        eraseNearestStroke(e.clientX, e.clientY);
        return;
      }

      const current = activeStrokeRef.current;
      if (!current || !geoPt) return;

      if (map && current.points.length > 0) {
        const prev = current.points[current.points.length - 1];
        const p0 = map.latLngToContainerPoint([prev.lat, prev.lng]);
        const p1 = map.latLngToContainerPoint([geoPt.lat, geoPt.lng]);
        if (Math.hypot(p1.x - p0.x, p1.y - p0.y) < 3) return;
      }

      current.points.push(geoPt);
      redraw();
    };

    const finishStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
      if (e && e.pointerType === 'touch') {
        activeTouchesRef.current.delete(e.pointerId);
        if (activeTouchesRef.current.size < 2) {
          lastPinchRef.current = null;
        }
      }

      if (isPanningRef.current && activeTouchesRef.current.size === 0) {
        isPanningRef.current = false;
        setIsActivelyPanning(false);
        lastPanPointRef.current = null;
      }

      isErasingStrokeRef.current = false;

      if (!isPointerDownRef.current) return;
      isPointerDownRef.current = false;

      if (activeStrokeRef.current) {
        const committed = activeStrokeRef.current;
        onAddStroke(committed);
        spawnStrokePopup(committed);
        activeStrokeRef.current = null;
        redraw();
      }
    };

    return (
      <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-[#d8dfd8]">
        {/* Full-Bleed Leaflet Map */}
        <div ref={mapDivRef} className="absolute inset-0 z-0" />

        {/* Geo-Locked High-DPI Stylus, Unified Pan/Zoom & Smart Zoning Overlay */}
        <canvas
          ref={canvasRef}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onPointerLeave={(e) => {
            setHoverInfo(null);
            cursorRef.current = null;
            finishStroke(e);
            redraw();
          }}
          style={{ touchAction: 'none' }}
          className={`absolute inset-0 z-10 w-full h-full ${
            isActivelyPanning
              ? 'cursor-grabbing'
              : interactionMode === 'pan' || spaceHeld
                ? 'cursor-grab'
                : interactionMode === 'erase'
                  ? 'cursor-not-allowed'
                  : 'cursor-crosshair'
          }`}
        />

        {/* Floating Hand-Drawn Oakville Landmark Tags */}
        {!compareEnabled && (
          <div className="absolute inset-0 z-15 pointer-events-none overflow-hidden">
            {labels.map((lbl) => (
              <button
                key={lbl.id}
                type="button"
                onClick={() => onNotify(`${lbl.name}: ${lbl.tip}`, 'info')}
                style={{ left: `${lbl.x}px`, top: `${lbl.y}px` }}
                className="hd-pin pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-extrabold cursor-pointer"
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    lbl.status === 'ideal'
                      ? 'bg-emerald-600'
                      : lbl.status === 'blocked'
                        ? 'bg-rose-600'
                        : 'bg-sky-600'
                  }`}
                />
                <span className="whitespace-nowrap font-display text-[13px] leading-none">
                  {lbl.shortLabel}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Delightful Floating Stroke-Impact Micro-Popups */}
        <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
          {strokePopups.map((pop) => (
            <div
              key={pop.id}
              style={{ left: `${pop.x}px`, top: `${pop.y}px` }}
              className="hd-pin animate-stroke-popup absolute px-2.5 py-0.5 text-[11px] font-extrabold flex items-center gap-1.5 whitespace-nowrap"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: pop.color }}
              />
              {pop.text}
            </div>
          ))}
        </div>

        {/* Live Hover Zone Indicator Pill */}
        {hoverInfo && interactionMode === 'draw' && !compareEnabled && (
          <div className="absolute top-[70px] left-3.5 z-25 pointer-events-none max-w-[calc(100vw-395px)] min-w-[220px]">
            <div className="hd-bar inline-flex items-center gap-2 px-3 py-1 text-xs font-bold max-w-full">
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                  hoverInfo.status === 'ideal'
                    ? 'bg-[#24633c] text-white'
                    : hoverInfo.status === 'blocked'
                      ? 'bg-rose-700 text-white'
                      : 'bg-sky-600 text-white'
                }`}
              >
                {hoverInfo.status === 'ideal' ? '✓' : hoverInfo.status === 'blocked' ? '✕' : '•'}
              </span>
              <span className="truncate text-[#3a200d]">
                <strong className="font-extrabold">{hoverInfo.zoneName}:</strong> {hoverInfo.reason}
              </span>
            </div>
          </div>
        )}

        {/* Before / After Comparison Curtain */}
        {compareEnabled && (
          <>
            <div
              className="absolute top-0 bottom-0 z-20 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.45)] pointer-events-none"
              style={{ left: `${comparePct}%` }}
            />
            <div className="hd-bar absolute top-20 left-4 z-20 px-3 py-1 text-[#3a200d] text-xs font-display font-bold pointer-events-none">
              Before • Raw Asphalt
            </div>
            <div className="hd-bar absolute top-20 right-4 z-20 px-3 py-1 text-[#1e5734] text-xs font-display font-bold pointer-events-none">
              After • ReLeaf Redesign
            </div>
            <div className="hd-bar absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-1.5">
              <span className="text-xs font-display font-bold text-[#6f4420]">Before</span>
              <input
                type="range"
                min={5}
                max={95}
                value={comparePct}
                onChange={(e) => setComparePct(Number(e.target.value))}
                aria-label="Before and after comparison slider"
                className="w-44 wood-slider cursor-ew-resize"
              />
              <span className="text-xs font-display font-bold text-[#24633c]">After</span>
            </div>
          </>
        )}

        {/* Bottom-Left Hand-Drawn Map Legend, Controls & Interactive `?` Guide */}
        <div className="absolute bottom-28 sm:bottom-4 left-3.5 z-25 flex flex-col items-start gap-2">
          {penDetected && (
            <div className="hd-btn px-2.5 py-0.5 text-[11px] font-display font-bold text-[#1e5734]">
              ✦ Stylus Ready
            </div>
          )}

          {showControlsHelp && (
            <div className="animate-gentle-pop hd-panel text-[#3a200d] p-3 w-60 text-[11px] space-y-2">
              <div className="flex items-center justify-between font-bold font-display text-base leading-none">
                <span>Controls &amp; Gestures</span>
                <button
                  type="button"
                  onClick={() => setShowControlsHelp(false)}
                  className="text-[#6f3b16] hover:text-[#3a200d] text-xs font-sans font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-1 text-[#5c3515] font-semibold">
                <div className="flex justify-between">
                  <span>Draw / Erase</span>
                  <span className="font-mono font-bold text-[#24633c]">Pen / Click</span>
                </div>
                <div className="flex justify-between">
                  <span>Pan Map</span>
                  <span className="font-mono font-bold text-[#24633c]">Space / Right-Drag</span>
                </div>
                <div className="flex justify-between">
                  <span>Touch Pan/Zoom</span>
                  <span className="font-mono font-bold text-[#24633c]">2 Fingers</span>
                </div>
                <div className="flex justify-between">
                  <span>Zoom</span>
                  <span className="font-mono font-bold text-[#24633c]">Scroll Wheel</span>
                </div>
                <div className="flex justify-between">
                  <span>Brushes</span>
                  <span className="font-mono font-bold text-[#24633c]">Keys 1 – 5</span>
                </div>
                <div className="flex justify-between">
                  <span>Undo / Zones</span>
                  <span className="font-mono font-bold text-[#24633c]">Ctrl+Z / Z</span>
                </div>
              </div>
            </div>
          )}

          {showZones && !compareEnabled && (
            <div className="hd-bar px-2.5 py-1.5 flex flex-col gap-1 text-[11px] font-bold text-[#3a200d]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                Ideal Spot
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                Allowed Area
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                Restricted
              </div>
            </div>
          )}

          <div className="hd-bar p-0.5 flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => mapInstanceRef.current?.zoomIn()}
              title="Zoom in"
              className="w-7 h-7 hover:bg-[#e5c994] text-[#3a200d] font-bold text-base flex items-center justify-center rounded transition cursor-pointer"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => mapInstanceRef.current?.zoomOut()}
              title="Zoom out"
              className="w-7 h-7 hover:bg-[#e5c994] text-[#3a200d] font-bold text-base flex items-center justify-center rounded transition cursor-pointer"
            >
              −
            </button>
            <button
              type="button"
              onClick={() =>
                mapInstanceRef.current?.setView(
                  [location.center.lat, location.center.lng],
                  location.zoom,
                  { animate: true },
                )
              }
              title="Recenter on Oakville site"
              className="w-7 h-7 hover:bg-[#e5c994] text-[#3a200d] text-xs font-mono font-bold flex items-center justify-center rounded transition cursor-pointer"
            >
              ⌖
            </button>
            <button
              type="button"
              onClick={() => setShowControlsHelp((v) => !v)}
              title="Controls & gestures"
              className={`w-7 h-7 text-xs font-extrabold flex items-center justify-center rounded transition cursor-pointer ${
                showControlsHelp
                  ? 'bg-[#24633c] text-white'
                  : 'hover:bg-[#e5c994] text-[#24633c]'
              }`}
            >
              ?
            </button>
          </div>
        </div>
      </div>
    );
  },
);

MapCanvas.displayName = 'MapCanvas';
