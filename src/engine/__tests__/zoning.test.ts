import { describe, expect, it } from 'vitest';
import { OAKVILLE_LOCATIONS } from '../../data/oakvilleData';
import { evaluatePlacement } from '../zoning';

const IRHS = OAKVILLE_LOCATIONS[0];

describe('ReLeaf smart Oakville zoning & placement validation', () => {
  it('blocks placing a Bike Lane or Canopy Trees on top of Iroquois Ridge HS building', () => {
    // Interior of IRHS school building roof
    const bikeCheck = evaluatePlacement(43.489, -79.6992, 'bikelane', IRHS.zones);
    expect(bikeCheck.status).toBe('blocked');
    expect(bikeCheck.zoneName).toContain('Iroquois Ridge High School');

    const treeCheck = evaluatePlacement(43.489, -79.6992, 'trees', IRHS.zones);
    expect(treeCheck.status).toBe('blocked');
  });

  it('allows Solar Canopy on top of Iroquois Ridge HS building roof', () => {
    const solarCheck = evaluatePlacement(43.489, -79.6992, 'solar', IRHS.zones);
    expect(solarCheck.status).toBe('ideal');
  });

  it('marks Glenashton Drive as ideal for Bike Lanes and blocked for Trees', () => {
    // Directly on Glenashton Drive roadway
    const bikeOnRoad = evaluatePlacement(43.48766, -79.69919, 'bikelane', IRHS.zones);
    expect(bikeOnRoad.status).toBe('ideal');
    expect(bikeOnRoad.zoneName).toContain('Glenashton Drive');

    const treeOnRoad = evaluatePlacement(43.48766, -79.69919, 'trees', IRHS.zones);
    expect(treeOnRoad.status).toBe('blocked');
  });

  it('marks IRHS Parking Lot as ideal for rain gardens and solar, and blocks trees and bike lanes', () => {
    const rainOnLot = evaluatePlacement(43.48855, -79.7001, 'raingarden', IRHS.zones);
    expect(rainOnLot.status).toBe('ideal');
    expect(rainOnLot.zoneName).toContain('Parking Lot');

    const solarOnLot = evaluatePlacement(43.48855, -79.7001, 'solar', IRHS.zones);
    expect(solarOnLot.status).toBe('ideal');

    const treesOnLot = evaluatePlacement(43.48855, -79.7001, 'trees', IRHS.zones);
    expect(treesOnLot.status).toBe('blocked');

    const bikeOnLot = evaluatePlacement(43.48855, -79.7001, 'bikelane', IRHS.zones);
    expect(bikeOnLot.status).toBe('blocked');
  });

  it('lets trees and rain gardens onto the IRHS sports field, and blocks solar there', () => {
    const treesOnField = evaluatePlacement(43.4892, -79.70105, 'trees', IRHS.zones);
    expect(treesOnField.status).toBe('ideal');
    expect(treesOnField.zoneName).toContain('Sports Field');

    const rainOnField = evaluatePlacement(43.4892, -79.70105, 'raingarden', IRHS.zones);
    expect(rainOnField.status).toBe('ideal');

    const solarOnField = evaluatePlacement(43.4892, -79.70105, 'solar', IRHS.zones);
    expect(solarOnField.status).toBe('blocked');
  });

  it('blocks every brush on houses and residential yards', () => {
    const house = evaluatePlacement(43.49006, -79.69249, 'solar', IRHS.zones);
    expect(house.status).toBe('blocked');
    expect(house.zoneName).toBe('House / Building');

    const yard = evaluatePlacement(43.4902, -79.6929, 'trees', IRHS.zones);
    expect(yard.status).toBe('blocked');
    expect(yard.zoneKind === 'residential' || yard.zoneName === 'House / Building').toBe(true);
  });

  it('blocks placing anything outside the active Oakville map boundary', () => {
    // Far outside IRHS studyBounds
    const outside = evaluatePlacement(43.51, -79.72, 'trees', IRHS.zones, IRHS.studyBounds);
    expect(outside.status).toBe('blocked');
    expect(outside.zoneKind).toBe('outside');
    expect(outside.zoneName).toContain('Outside Map Limit');
  });

  it('guarantees every preset sample stroke across all 3 Oakville sites obeys smart zoning & map limits', () => {
    for (const loc of OAKVILLE_LOCATIONS) {
      for (const stroke of loc.sampleStrokes) {
        for (const pt of stroke.points) {
          const res = evaluatePlacement(
            pt.lat,
            pt.lng,
            stroke.brushId,
            loc.zones,
            loc.studyBounds,
          );
          expect(
            res.status,
            `${loc.id}/${stroke.id} (${stroke.brushId}) at (${pt.lat},${pt.lng}) hit ${res.zoneName}: ${res.reason}`,
          ).not.toBe('blocked');
        }
      }
    }
  });
});
