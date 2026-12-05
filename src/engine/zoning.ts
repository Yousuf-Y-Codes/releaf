import type {
  BrushId,
  PlacementFeedback,
  PlacementStatus,
  SiteZone,
  ZoneKind,
} from '../types/sketch';
import { latLngToLocalMeters } from './geoMath';

/**
 * Standard ray-casting point-in-polygon check for closed [lat, lng] rings.
 */
export function isPointInPolygon(
  lat: number,
  lng: number,
  polygon: [number, number][],
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [yi, xi] = polygon[i];
    const [yj, xj] = polygon[j];

    const intersects =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;

    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Shortest distance in meters from a point to a polyline (e.g., Glenashton Drive).
 */
export function distanceToPolylineMeters(
  lat: number,
  lng: number,
  line: [number, number][],
): number {
  if (line.length === 0) return Infinity;
  const origin = { lat, lng };
  let minDist = Infinity;

  for (let i = 1; i < line.length; i++) {
    const a = latLngToLocalMeters({ lat: line[i - 1][0], lng: line[i - 1][1] }, origin);
    const b = latLngToLocalMeters({ lat: line[i][0], lng: line[i][1] }, origin);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;

    let t = 0;
    if (lenSq > 0) {
      t = Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / lenSq));
    }
    const projX = a.x + t * dx;
    const projY = a.y + t * dy;
    const dist = Math.hypot(projX, projY);
    if (dist < minDist) minDist = dist;
  }

  return minDist;
}

/**
 * Returns the visual centroid of a polygon or midpoint of a road polyline.
 */
export function getZoneAnchor(zone: SiteZone): [number, number] {
  if (zone.labelPos) return zone.labelPos;
  if (zone.kind === 'road') {
    const mid = Math.floor(zone.coords.length / 2);
    return zone.coords[mid] ?? [0, 0];
  }
  const n = zone.coords.length;
  if (n === 0) return [0, 0];
  let latSum = 0;
  let lngSum = 0;
  for (const [lat, lng] of zone.coords) {
    latSum += lat;
    lngSum += lng;
  }
  return [latSum / n, lngSum / n];
}

/**
 * Determines whether a given sustainability brush is Ideal, Allowed, or Blocked
 * inside a specific urban land-use zone.
 */
export function getRuleForZoneAndBrush(
  zoneKind: ZoneKind,
  brushId: BrushId,
  zoneName: string,
): { status: PlacementStatus; reason: string } {
  switch (zoneKind) {
    case 'building':
      if (zoneName === 'House / Building') {
        return {
          status: 'blocked',
          reason: 'That’s a house. Draw on the school field, the parking lot, or the street.',
        };
      }
      if (brushId === 'solar') {
        return {
          status: 'ideal',
          reason: `Rooftop solar fits on ${zoneName}.`,
        };
      }
      if (brushId === 'foodgarden') {
        return {
          status: 'allowed',
          reason: `Rooftop planters allowed on ${zoneName} (or try ground-level lawn).`,
        };
      }
      if (brushId === 'bikelane') {
        return {
          status: 'blocked',
          reason: 'Bike lanes only go on roads.',
        };
      }
      if (brushId === 'raingarden') {
        return {
          status: 'blocked',
          reason: `Can't dig a rain garden into the ${zoneName} roof. Use the parking lot.`,
        };
      }
      return {
        status: 'blocked',
          reason: 'Trees do not go on a roof. Plant them on the field or in a park.',
      };

    case 'road':
      if (brushId === 'bikelane') {
        return {
          status: 'ideal',
          reason: `Ideal! ${zoneName} is a prime corridor for a protected bike & transit lane.`,
        };
      }
      if (brushId === 'trees') {
        return {
          status: 'blocked',
          reason: 'Trees do not go in the street. Use the field or a park.',
        };
      }
      return {
        status: 'blocked',
        reason: `${zoneName} is live traffic. Rain gardens and solar go on the parking lot.`,
      };

    case 'parking':
      if (/townhouse/i.test(zoneName)) {
        return {
          status: 'blocked',
          reason: 'That’s residential parking. Use the school lot.',
        };
      }
      if (brushId === 'trees') {
        return {
          status: 'blocked',
          reason: 'Trees do not go in the parking lot. Plant them on the field or in a park.',
        };
      }
      if (brushId === 'bikelane') {
        return {
          status: 'blocked',
          reason: 'Bike lanes only go on roads.',
        };
      }
      if (brushId === 'raingarden' || brushId === 'solar') {
        return {
          status: 'ideal',
          reason: `${zoneName} is the spot for a rain garden or a solar canopy.`,
        };
      }
      if (brushId === 'foodgarden') {
        return {
          status: 'allowed',
          reason: `A garden bed can take unused stalls in ${zoneName}.`,
        };
      }
      return {
        status: 'blocked',
        reason: `${zoneName} is not the place for that.`,
      };

    case 'sports':
      if (brushId === 'trees') {
        return {
          status: 'ideal',
          reason: `${zoneName} needs shade. Trees go along the sidelines and around the track.`,
        };
      }
      if (brushId === 'raingarden') {
        return {
          status: 'ideal',
          reason: `Rain garden along the edge of ${zoneName}, where the field drains.`,
        };
      }
      if (brushId === 'foodgarden') {
        return {
          status: 'allowed',
          reason: `A garden bed fits at the edge of ${zoneName}.`,
        };
      }
      return {
        status: 'blocked',
        reason: `Leave ${zoneName} for play. Solar belongs on the lot or the roof, and bike lanes belong on the street.`,
      };

    case 'park':
      if (brushId === 'trees' || brushId === 'foodgarden' || brushId === 'raingarden') {
        return {
          status: 'ideal',
          reason: `Great natural fit for ${zoneName}!`,
        };
      }
      if (brushId === 'solar') {
        return {
          status: 'blocked',
          reason: `Avoid shading parkland in ${zoneName} — put Solar Panels on roofs or asphalt parking lots!`,
        };
      }
      return {
        status: 'blocked',
        reason: 'Bike lanes only go on roads.',
      };

    case 'water':
      return {
        status: 'blocked',
        reason: `Protected waterway (${zoneName}) — can't build on creeks or ponds!`,
      };

    case 'forest':
      return {
        status: 'blocked',
        reason: `${zoneName} is already protected woodland — focus new upgrades on hot concrete & streets!`,
      };

    case 'residential':
      return {
        status: 'blocked',
        reason: 'That is a yard. Draw on the field, a park, or the street.',
      };

    case 'commercial':
      if (brushId === 'bikelane') {
        return {
          status: 'blocked',
          reason: 'Bike lanes only go on roads.',
        };
      }
      if (brushId === 'solar' || brushId === 'raingarden' || brushId === 'trees') {
        return {
          status: 'ideal',
          reason: `High-pavement plaza (${zoneName}) — high impact for cooling, depaving & clean solar!`,
        };
      }
      return {
        status: 'allowed',
        reason: `Allowed upgrade zone across ${zoneName}.`,
      };
  }
}

/**
 * Checks whether a geographic coordinate lies within the active [[south, west], [north, east]] map limit.
 */
export function isWithinStudyBounds(
  lat: number,
  lng: number,
  bounds?: [[number, number], [number, number]],
): boolean {
  if (!bounds) return true;
  const [[south, west], [north, east]] = bounds;
  return lat >= south && lat <= north && lng >= west && lng <= east;
}

/**
 * Finds which named Oakville zone contains the given geographic point and
 * evaluates whether the active brush can be placed there.
 * Priority order: study boundary -> building -> road -> sports -> parking -> park -> open neighbourhood ground.
 */
export function evaluatePlacement(
  lat: number,
  lng: number,
  brushId: BrushId,
  zones: SiteZone[],
  studyBounds?: [[number, number], [number, number]],
): PlacementFeedback {
  if (!isWithinStudyBounds(lat, lng, studyBounds)) {
    return {
      status: 'blocked',
      zoneName: 'Outside Map Limit',
      zoneKind: 'outside',
      reason: 'Stay inside the highlighted Oakville site boundary!',
    };
  }

  const priority: ZoneKind[] = [
    'water',
    'building',
    'road',
    'sports',
    'forest',
    'parking',
    'park',
    'commercial',
    'residential',
  ];

  for (const kind of priority) {
    for (const zone of zones) {
      if (zone.kind !== kind) continue;

      const hit =
        zone.kind === 'road'
          ? distanceToPolylineMeters(lat, lng, zone.coords) <= (zone.roadHalfWidthMeters ?? 11)
          : isPointInPolygon(lat, lng, zone.coords);

      if (hit) {
        const rule = getRuleForZoneAndBrush(zone.kind, brushId, zone.name);
        return {
          status: rule.status,
          zoneName: zone.name,
          zoneKind: zone.kind,
          reason: rule.reason,
        };
      }
    }
  }

  if (brushId === 'bikelane') {
    return {
      status: 'blocked',
      zoneName: 'Open ground',
      zoneKind: 'open',
      reason: 'Bike lanes only go on roads.',
    };
  }

  return {
    status: 'allowed',
    zoneName: 'Open ground',
    zoneKind: 'open',
    reason: 'Open ground. Fine for trees, gardens, and rain gardens.',
  };
}
