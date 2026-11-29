import { Building, Checkpoint, CityBlock, Pickup, ShopLocation, StreetProp } from './types';

export const ROAD_WIDTH = 160;
export const BLOCK_SIZE = 440;
export const GRID_STEP = ROAD_WIDTH + BLOCK_SIZE; // 600
export const GRID_COUNT = 6; // 6x6 city blocks, 7x7 road avenues
export const WORLD_SIZE = GRID_COUNT * BLOCK_SIZE + (GRID_COUNT + 1) * ROAD_WIDTH; // 3760

export const ROAD_CENTERS: number[] = Array.from(
  { length: GRID_COUNT + 1 },
  (_, i) => i * GRID_STEP + ROAD_WIDTH / 2
);

export interface CityMapData {
  blocks: CityBlock[];
  buildings: Building[];
  props: StreetProp[];
  pickups: Pickup[];
  checkpoints: Checkpoint[];
  trees: { x: number; y: number; radius: number }[];
  sprayBays: { x: number; y: number; w: number; h: number }[];
  syndicateStashes: Checkpoint[];
  extractionPoint: Checkpoint;
  shops: ShopLocation[];
  missionHub: { x: number; y: number; radius: number };
  nextAreaHub: { x: number; y: number; radius: number; name: string };
}

const ROOF_PALETTES = [
  { roof: '#2A2F3A', wall: '#1B1F27', trim: '#475569' },
  { roof: '#3B2E2A', wall: '#241B18', trim: '#785A4E' },
  { roof: '#263238', wall: '#182024', trim: '#455A64' },
  { roof: '#33302B', wall: '#1F1D1A', trim: '#5C554B' },
  { roof: '#272936', wall: '#171923', trim: '#434861' },
];

// Deterministic PRNG so the city stays consistent across restarts
function createRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildCityMap(): CityMapData {
  const rng = createRng(199709);
  const blocks: CityBlock[] = [];
  const buildings: Building[] = [];
  const props: StreetProp[] = [];
  const pickups: Pickup[] = [];
  const trees: { x: number; y: number; radius: number }[] = [];
  const sprayBays: { x: number; y: number; w: number; h: number }[] = [];

  for (let row = 0; row < GRID_COUNT; row++) {
    for (let col = 0; col < GRID_COUNT; col++) {
      const bx = ROAD_WIDTH + col * GRID_STEP;
      const by = ROAD_WIDTH + row * GRID_STEP;

      const isCentralPark = (row === 2 && col === 2) || (row === 2 && col === 3);
      const isSprayPlaza = (row === 1 && col === 1) || (row === 4 && col === 4);

      const kind: CityBlock['kind'] = isCentralPark
        ? 'park'
        : isSprayPlaza
          ? 'plaza'
          : 'urban';

      blocks.push({ x: bx, y: by, w: BLOCK_SIZE, h: BLOCK_SIZE, kind });

      if (kind === 'park') {
        // Open drive-through park with scattered trees and central fountain/monument
        for (let t = 0; t < 10; t++) {
          const tx = bx + 55 + rng() * (BLOCK_SIZE - 110);
          const ty = by + 55 + rng() * (BLOCK_SIZE - 110);
          // Leave central pathway clear
          if (Math.abs(tx - (bx + BLOCK_SIZE / 2)) > 48 || Math.abs(ty - (by + BLOCK_SIZE / 2)) > 48) {
            trees.push({ x: tx, y: ty, radius: 18 + rng() * 10 });
          }
        }
        // Cash or nitro inside the park
        pickups.push({
          id: `pk-park-${row}-${col}`,
          x: bx + BLOCK_SIZE / 2,
          y: by + BLOCK_SIZE / 2,
          kind: col === 2 ? 'nitro' : 'cash',
          respawnTimer: 0,
        });
        continue;
      }

      if (kind === 'plaza') {
        // Open plaza with a Pay & Spray / Bribe & Repair bay
        sprayBays.push({
          x: bx + BLOCK_SIZE / 2 - 70,
          y: by + BLOCK_SIZE / 2 - 48,
          w: 140,
          h: 96,
        });
        pickups.push({
          id: `pk-spray-${row}-${col}`,
          x: bx + BLOCK_SIZE / 2,
          y: by + BLOCK_SIZE / 2,
          kind: 'bribe',
          respawnTimer: 0,
        });
        // Small corner kiosk buildings on plaza corners
        const palette = ROOF_PALETTES[1];
        buildings.push({
          id: `bld-${row}-${col}-kiosk1`,
          x: bx + 28,
          y: by + 28,
          w: 110,
          h: 110,
          height: 0.08,
          roofColor: palette.roof,
          wallColor: palette.wall,
          trimColor: palette.trim,
          roofType: 'ac',
        });
        buildings.push({
          id: `bld-${row}-${col}-kiosk2`,
          x: bx + BLOCK_SIZE - 138,
          y: by + BLOCK_SIZE - 138,
          w: 110,
          h: 110,
          height: 0.08,
          roofColor: palette.roof,
          wallColor: palette.wall,
          trimColor: palette.trim,
          roofType: 'plain',
        });
        continue;
      }

      // Urban block: 2x2 sub-buildings separated by a driveable 56px cross-alley!
      const margin = 24;
      const alley = 52;
      const subW = (BLOCK_SIZE - margin * 2 - alley) / 2;
      const subH = (BLOCK_SIZE - margin * 2 - alley) / 2;

      for (let sr = 0; sr < 2; sr++) {
        for (let sc = 0; sc < 2; sc++) {
          const pal = ROOF_PALETTES[Math.floor(rng() * ROOF_PALETTES.length)];
          const sx = bx + margin + sc * (subW + alley);
          const sy = by + margin + sr * (subH + alley);
          const inset = Math.floor(rng() * 14);
          const hFactor = 0.07 + rng() * 0.14;
          const rTypes: Building['roofType'][] = ['ac', 'helipad', 'skylight', 'plain'];
          const roofType = hFactor > 0.17 ? 'helipad' : rTypes[Math.floor(rng() * rTypes.length)];

          buildings.push({
            id: `bld-${row}-${col}-${sr}-${sc}`,
            x: sx + inset * 0.5,
            y: sy + inset * 0.5,
            w: subW - inset,
            h: subH - inset,
            height: hFactor,
            roofColor: pal.roof,
            wallColor: pal.wall,
            trimColor: pal.trim,
            roofType,
          });
        }
      }

      // Corner fire hydrants & crates on sidewalk corners
      if (rng() > 0.35) {
        props.push({
          id: `prop-hyd-${row}-${col}`,
          x: bx + 10,
          y: by + 10,
          radius: 8,
          kind: 'hydrant',
          destroyed: false,
        });
      }
      if (rng() > 0.45) {
        props.push({
          id: `prop-crate-${row}-${col}`,
          x: bx + BLOCK_SIZE - 12,
          y: by + BLOCK_SIZE - 12,
          radius: 10,
          kind: 'crate',
          destroyed: false,
        });
      }
    }
  }

  // Scatter road pickups along avenues and alleys
  const pickupNodes: { x: number; y: number; kind: Pickup['kind'] }[] = [
    { x: ROAD_CENTERS[0], y: ROAD_CENTERS[2], kind: 'nitro' },
    { x: ROAD_CENTERS[2], y: ROAD_CENTERS[0], kind: 'repair' },
    { x: ROAD_CENTERS[4], y: ROAD_CENTERS[1], kind: 'nitro' },
    { x: ROAD_CENTERS[5], y: ROAD_CENTERS[3], kind: 'repair' },
    { x: ROAD_CENTERS[1], y: ROAD_CENTERS[5], kind: 'nitro' },
    { x: ROAD_CENTERS[3], y: ROAD_CENTERS[6], kind: 'repair' },
    { x: ROAD_CENTERS[6], y: ROAD_CENTERS[4], kind: 'nitro' },
    { x: ROAD_CENTERS[3], y: ROAD_CENTERS[1], kind: 'cash' },
    { x: ROAD_CENTERS[1], y: ROAD_CENTERS[3], kind: 'cash' },
    { x: ROAD_CENTERS[5], y: ROAD_CENTERS[5], kind: 'cash' },
    { x: ROAD_CENTERS[2], y: ROAD_CENTERS[4], kind: 'bribe' },
    { x: ROAD_CENTERS[4], y: ROAD_CENTERS[2], kind: 'repair' },
  ];

  pickupNodes.forEach((p, idx) => {
    pickups.push({
      id: `pk-road-${idx}`,
      x: p.x,
      y: p.y,
      kind: p.kind,
      respawnTimer: 0,
    });
  });

  // 12-Checkpoint Street Circuit across the entire city grid
  const checkpoints: Checkpoint[] = [
    { index: 0, x: ROAD_CENTERS[1], y: ROAD_CENTERS[0], radius: 66 },
    { index: 1, x: ROAD_CENTERS[3], y: ROAD_CENTERS[0], radius: 66 },
    { index: 2, x: ROAD_CENTERS[5], y: ROAD_CENTERS[1], radius: 66 },
    { index: 3, x: ROAD_CENTERS[6], y: ROAD_CENTERS[3], radius: 66 },
    { index: 4, x: ROAD_CENTERS[5], y: ROAD_CENTERS[5], radius: 66 },
    { index: 5, x: ROAD_CENTERS[3], y: ROAD_CENTERS[6], radius: 66 },
    { index: 6, x: ROAD_CENTERS[1], y: ROAD_CENTERS[5], radius: 66 },
    { index: 7, x: ROAD_CENTERS[0], y: ROAD_CENTERS[3], radius: 66 },
    { index: 8, x: ROAD_CENTERS[2], y: ROAD_CENTERS[2], radius: 66 },
    { index: 9, x: ROAD_CENTERS[4], y: ROAD_CENTERS[2], radius: 66 },
    { index: 10, x: ROAD_CENTERS[4], y: ROAD_CENTERS[4], radius: 66 },
    { index: 11, x: ROAD_CENTERS[2], y: ROAD_CENTERS[4], radius: 74 },
  ];

  // 5 Syndicate Stashes across Vinnie Bellini's territory + Extraction Garage
  const syndicateStashes: Checkpoint[] = [
    { index: 0, x: ROAD_CENTERS[2], y: ROAD_CENTERS[1], radius: 56 },
    { index: 1, x: ROAD_CENTERS[4], y: ROAD_CENTERS[1], radius: 56 },
    { index: 2, x: ROAD_CENTERS[5], y: ROAD_CENTERS[4], radius: 56 },
    { index: 3, x: ROAD_CENTERS[3], y: ROAD_CENTERS[5], radius: 56 },
    { index: 4, x: ROAD_CENTERS[1], y: ROAD_CENTERS[4], radius: 56 },
  ];

  const extractionPoint: Checkpoint = {
    index: 99,
    x: ROAD_CENTERS[1] + 220 + ROAD_WIDTH / 2,
    y: ROAD_CENTERS[1] + 220 + ROAD_WIDTH / 2,
    radius: 74,
  };

  // Street Shops (drive or walk in to buy gear, repairs, ammo, turbo)
  const shops: ShopLocation[] = [
    {
      id: 'shop-west',
      name: "Mina's Garage & Gear Shop",
      x: ROAD_WIDTH + 1 * GRID_STEP + 310,
      y: ROAD_WIDTH + 1 * GRID_STEP + 110,
      radius: 48,
    },
    {
      id: 'shop-east',
      name: 'Harbor Auto & Armory',
      x: ROAD_WIDTH + 4 * GRID_STEP + 110,
      y: ROAD_WIDTH + 4 * GRID_STEP + 310,
      radius: 48,
    },
  ];

  // Side Character Mission Contact Hub (Downtown West)
  const missionHub = {
    x: ROAD_CENTERS[0] + 95,
    y: ROAD_CENTERS[1] - 115,
    radius: 44,
  };

  // Next Area Hub (Harbor East — 6 additional missions)
  const nextAreaHub = {
    x: ROAD_CENTERS[5] + 95,
    y: ROAD_CENTERS[4] - 115,
    radius: 52,
    name: 'Harbor East',
  };

  return {
    blocks,
    buildings,
    props,
    pickups,
    checkpoints,
    trees,
    sprayBays,
    syndicateStashes,
    extractionPoint,
    shops,
    missionHub,
    nextAreaHub,
  };
}
