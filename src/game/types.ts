import { CommsMessage, PlayableCharacterId } from './characters';

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'SHOP_OPEN'
  | 'MISSION_BRIEF'
  | 'GAME_OVER'
  | 'VICTORY';

export type GameMode = 'BLITZ_RACE' | 'MOST_WANTED' | 'SYNDICATE_CONTRACT';

export type MissionStage = 'STASH_HEIST' | 'BOSS_TAKEDOWN' | 'EXTRACTION';

export type VehicleId = 'vipera' | 'brawler' | 'interceptor';

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  classLabel: string;
  topSpeed: number;
  accel: number;
  handling: number;
  driftFactor: number;
  maxHp: number;
  mass: number;
  primaryColor: string;
  stripeColor: string;
  length: number;
  width: number;
  summary: string;
}

export const VEHICLE_SPECS: Record<VehicleId, VehicleSpec> = {
  vipera: {
    id: 'vipera',
    name: 'Vipera GT',
    classLabel: 'Sports Coupe',
    topSpeed: 760,
    accel: 620,
    handling: 3.4,
    driftFactor: 0.91,
    maxHp: 100,
    mass: 1.0,
    primaryColor: '#DC2626',
    stripeColor: '#F8FAFC',
    length: 46,
    width: 22,
    summary: 'Highest top speed and razor-sharp cornering.',
  },
  brawler: {
    id: 'brawler',
    name: 'Brawler 77',
    classLabel: 'Muscle Heavy',
    topSpeed: 690,
    accel: 580,
    handling: 2.95,
    driftFactor: 0.87,
    maxHp: 145,
    mass: 1.55,
    primaryColor: '#D97706',
    stripeColor: '#111827',
    length: 50,
    width: 24,
    summary: 'Heavy steel frame built to smash roadblocks.',
  },
  interceptor: {
    id: 'interceptor',
    name: 'Apex RS',
    classLabel: 'Street Tuner',
    topSpeed: 725,
    accel: 670,
    handling: 3.25,
    driftFactor: 0.89,
    maxHp: 115,
    mass: 1.2,
    primaryColor: '#2563EB',
    stripeColor: '#E2E8F0',
    length: 46,
    width: 22,
    summary: 'Fastest off-the-line launch and balanced grip.',
  },
};

export interface Vec2 {
  x: number;
  y: number;
}

export interface Building {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  height: number; // 2.5D extrusion height factor
  roofColor: string;
  wallColor: string;
  trimColor: string;
  roofType: 'ac' | 'helipad' | 'skylight' | 'plain';
}

export interface CityBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'urban' | 'park' | 'plaza';
}

export interface StreetProp {
  id: string;
  x: number;
  y: number;
  radius: number;
  kind: 'hydrant' | 'crate' | 'cone' | 'barrier';
  destroyed: boolean;
}

export interface Pickup {
  id: string;
  x: number;
  y: number;
  kind: 'repair' | 'nitro' | 'bribe' | 'cash';
  respawnTimer: number; // 0 = active
}

export interface Checkpoint {
  index: number;
  x: number;
  y: number;
  radius: number;
}

export interface CarEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angularVel: number;
  length: number;
  width: number;
  mass: number;
  hp: number;
  maxHp: number;
  topSpeed: number;
  accel: number;
  handling: number;
  driftFactor: number;
  color: string;
  stripeColor?: string;
  role:
    | 'player'
    | 'parked'
    | 'traffic'
    | 'cop_patrol'
    | 'cop_interceptor'
    | 'cop_enforcer';
  isTaxi?: boolean;
  isDrifting?: boolean;
  braking?: boolean;
  aiTargetAngle?: number;
  aiLaneAxis?: 'h' | 'v';
  aiLaneDir?: 1 | -1;
  aiStuckTimer?: number;
  sirenPhase?: number;
  wrecked?: boolean;
  wreckTimer?: number;
}

export interface Skidmark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  maxSize: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
}

export interface FloatingEvent {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PlayerOnFootState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  ammo: number;
  walkCycle: number;
  fireCooldown: number;
  muzzleFlashTimer: number;
  punchTimer: number;
  turboLevel: number;
  shirtColor: string;
  hairColor: string;
  characterName: string;
}

export interface SideCompanionState {
  id: 'mina' | 'nico';
  name: string;
  x: number;
  y: number;
  angle: number;
  walkCycle: number;
  shirtColor: string;
  hairColor: string;
  following: boolean;
}

export interface PedestrianEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  walkPhase: number;
  shirtColor: string;
  hairColor: string;
  role: 'civilian' | 'villain' | 'villain_boss';
  hp: number;
  maxHp: number;
  name?: string;
  state: 'walk' | 'flee' | 'dead';
  deadTimer: number;
  turnTimer: number;
  cashDrop: number;
}

export interface BulletEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  fromPlayer: boolean;
}

export interface ShopLocation {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
}

export interface MinaMissionDef {
  id: string;
  index: number;
  areaId: 'downtown' | 'harbor_east';
  areaName: string;
  title: string;
  briefing: string;
  objectiveLabel: string;
  kind: 'villains' | 'boss_ped';
  targetCount: number;
  rewardCash: number;
  timeLimitSeconds: number;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  nitro: boolean;
  attack: boolean;
  punch: boolean;
  joyX: number;
  joyY: number;
  aimWorldX: number | null;
  aimWorldY: number | null;
}

export interface HudSnapshot {
  speedMph: number;
  hp: number;
  maxHp: number;
  nitro: number;
  cash: number;
  wantedStars: number;
  heatProgress: number; // 0..1 towards next star
  bustProgress: number; // 0..1 when pinned by police
  checkpointIndex: number;
  totalCheckpoints: number;
  elapsedSeconds: number;
  copsWrecked: number;
  pedsKilled: number;
  villainsKilled: number;
  characterId: PlayableCharacterId;
  characterName: string;
  sideCharacterId: 'mina' | 'nico';
  sideCharacterName: string;
  sideFollowing: boolean;
  driftScore: number;
  activeDriftPoints: number;
  bannerText: string | null;
  endReason: 'WRECKED' | 'BUSTED' | 'FINISHED' | null;
  maxHeatReached: number;
  nearSprayShop: boolean;
  onFoot: boolean;
  playerHp: number;
  playerMaxHp: number;
  ammo: number;
  turboLevel: number;
  nearVehiclePrompt: boolean;
  nearShopName: string | null;
  nearMissionHub: boolean;
  activeMinaMission: {
    title: string;
    areaName: string;
    objectiveLabel: string;
    progress: number;
    targetCount: number;
    rewardCash: number;
    timeRemainingSeconds: number;
    timeLimitSeconds: number;
  } | null;
  currentAreaName: string;
  missionsCompleted: number;
  radioTransmission: {
    callsign: string;
    text: string;
    stars: number;
    urgent: boolean;
    speaking: boolean;
  } | null;
  missionStage: MissionStage | null;
  missionObjective: string | null;
  stashesCollected: number;
  totalStashes: number;
  bossHp: number;
  bossMaxHp: number;
  commsMessage: CommsMessage | null;
}

export interface MinimapData {
  worldSize: number;
  playerX: number;
  playerY: number;
  playerAngle: number;
  checkpoint: { x: number; y: number } | null;
  bossTarget: { x: number; y: number } | null;
  missionMarker: { x: number; y: number } | null;
  nextAreaMarker: { x: number; y: number } | null;
  shops: { x: number; y: number }[];
  cops: { x: number; y: number; role: string }[];
  villains: { x: number; y: number }[];
  pickups: { x: number; y: number; kind: string }[];
  buildings: { x: number; y: number; w: number; h: number }[];
}
