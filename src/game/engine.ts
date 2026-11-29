import { soundEngine } from './audio';
import {
  CHARACTERS,
  CharacterId,
  CommsMessage,
  getPlayableCharacter,
  PlayableCharacterId,
} from './characters';
import {
  BLOCK_SIZE,
  buildCityMap,
  CityMapData,
  GRID_COUNT,
  GRID_STEP,
  ROAD_CENTERS,
  ROAD_WIDTH,
  WORLD_SIZE,
} from './cityMap';
import { policeRadio } from './policeRadio';
import { renderGame } from './renderer';
import {
  BulletEntity,
  CarEntity,
  FloatingEvent,
  GameMode,
  HudSnapshot,
  InputState,
  MinimapData,
  MinaMissionDef,
  MissionStage,
  Particle,
  PedestrianEntity,
  PlayerOnFootState,
  SideCompanionState,
  Skidmark,
  VEHICLE_SPECS,
  VehicleId,
} from './types';

const SHIRT_COLORS = ['#CBD5E1', '#38BDF8', '#F59E0B', '#A855F7', '#10B981', '#F43F5E', '#94A3B8'];
const HAIR_COLORS = ['#1E293B', '#451A03', '#78350F', '#0F172A', '#D97706'];

export const MINA_MISSIONS: MinaMissionDef[] = [
  {
    id: 'mina-1',
    index: 0,
    areaId: 'downtown',
    areaName: 'Downtown West',
    title: 'Street Takedown',
    briefing:
      'Vinnie’s street villains are patrolling Downtown West on foot—no cars. Come with me and punch or shoot 2 Villain Characters before time runs out!',
    objectiveLabel: 'Kill Villain Characters',
    kind: 'villains',
    targetCount: 2,
    rewardCash: 1200,
    timeLimitSeconds: 60,
  },
  {
    id: 'mina-2',
    index: 1,
    areaId: 'downtown',
    areaName: 'Downtown West',
    title: 'Syndicate Purge',
    briefing:
      'More Syndicate villains hit the Downtown sidewalks on foot. Hunt down 4 Villain Characters fast—they can’t kill you, just beat the clock!',
    objectiveLabel: 'Kill Villain Characters',
    kind: 'villains',
    targetCount: 4,
    rewardCash: 1800,
    timeLimitSeconds: 90,
  },
  {
    id: 'mina-3',
    index: 2,
    areaId: 'downtown',
    areaName: 'Downtown West',
    title: 'Don Vinnie On Foot',
    briefing:
      'Don Vinnie Bellini is walking Downtown West on foot—not in a car! Track him down with me and take out the Villain Boss before he slips away!',
    objectiveLabel: 'Kill Don Vinnie (On Foot)',
    kind: 'boss_ped',
    targetCount: 1,
    rewardCash: 3000,
    timeLimitSeconds: 110,
  },
  {
    id: 'mina-4',
    index: 3,
    areaId: 'downtown',
    areaName: 'Downtown West',
    title: 'Final Sweep',
    briefing:
      'Vinnie’s last Downtown captains are roaming on foot. Wipe out 5 Villain Characters to unlock the 6 missions in the next area: Harbor East!',
    objectiveLabel: 'Kill Villain Characters',
    kind: 'villains',
    targetCount: 5,
    rewardCash: 2500,
    timeLimitSeconds: 105,
  },
  // --- NEXT AREA: HARBOR EAST (6 MISSIONS) ---
  {
    id: 'area2-1',
    index: 4,
    areaId: 'harbor_east',
    areaName: 'Harbor East (Next Area)',
    title: 'Harbor Docks Sweep',
    briefing:
      'Welcome to Harbor East! Vinnie’s dockside villains are walking the piers on foot. Take out 3 Villain Characters before the timer runs out!',
    objectiveLabel: 'Kill Harbor Villains',
    kind: 'villains',
    targetCount: 3,
    rewardCash: 1600,
    timeLimitSeconds: 75,
  },
  {
    id: 'area2-2',
    index: 5,
    areaId: 'harbor_east',
    areaName: 'Harbor East (Next Area)',
    title: 'Pier Ambush',
    briefing:
      'Syndicate crews reinforced Harbor East on foot. Clear out 4 Villain Characters along the avenues before backup seals the docks!',
    objectiveLabel: 'Kill Harbor Villains',
    kind: 'villains',
    targetCount: 4,
    rewardCash: 2000,
    timeLimitSeconds: 80,
  },
  {
    id: 'area2-3',
    index: 6,
    areaId: 'harbor_east',
    areaName: 'Harbor East (Next Area)',
    title: 'Shipyard Enforcers',
    briefing:
      'Vinnie’s heavy street crew is marching through Harbor East on foot. Drop 5 Villain Characters fast to break their grip!',
    objectiveLabel: 'Kill Harbor Villains',
    kind: 'villains',
    targetCount: 5,
    rewardCash: 2400,
    timeLimitSeconds: 90,
  },
  {
    id: 'area2-4',
    index: 7,
    areaId: 'harbor_east',
    areaName: 'Harbor East (Next Area)',
    title: 'Eastside Kingpin',
    briefing:
      'Don Vinnie Bellini showed up in Harbor East on foot! Move in with me and knock him down before the clock hits zero!',
    objectiveLabel: 'Kill Don Vinnie (Harbor)',
    kind: 'boss_ped',
    targetCount: 1,
    rewardCash: 3400,
    timeLimitSeconds: 100,
  },
  {
    id: 'area2-5',
    index: 8,
    areaId: 'harbor_east',
    areaName: 'Harbor East (Next Area)',
    title: 'Container Yard Purge',
    briefing:
      'Six more street villains are guarding the Harbor East grid on foot. Hunt down all 6 Villain Characters before time expires!',
    objectiveLabel: 'Kill Harbor Villains',
    kind: 'villains',
    targetCount: 6,
    rewardCash: 2800,
    timeLimitSeconds: 95,
  },
  {
    id: 'area2-6',
    index: 9,
    areaId: 'harbor_east',
    areaName: 'Harbor East (Next Area)',
    title: 'Harbor Final Showdown',
    briefing:
      'This is it—Don Vinnie Bellini’s last stand in Harbor East on foot! End his syndicate for good before the final countdown ends!',
    objectiveLabel: 'Defeat Don Vinnie (Final)',
    kind: 'boss_ped',
    targetCount: 1,
    rewardCash: 4500,
    timeLimitSeconds: 90,
  },
];

const TRAFFIC_COLORS = ['#64748B', '#475569', '#0D9488', '#6366F1', '#84CC16', '#EAB308', '#94A3B8'];

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class GameEngine {
  public map: CityMapData;
  public player: CarEntity;
  public cars: CarEntity[] = [];
  public skidmarks: Skidmark[] = [];
  public particles: Particle[] = [];
  public floatingEvents: FloatingEvent[] = [];

  public mode: GameMode = 'BLITZ_RACE';
  public vehicleId: VehicleId = 'vipera';
  public characterId: PlayableCharacterId = 'nico';
  private playerSpeedMult = 1.0;
  private playerPunchDamage = 24;
  private playerCashBonus = 1.0;
  public elapsedSeconds = 0;
  public nitro = 100;
  public cash = 0;
  public heatScore = 0;
  public wantedStars = 0;
  public maxHeatReached = 0;
  public bustProgress = 0;
  public checkpointIndex = 0;
  public copsWrecked = 0;
  public villainsKilled = 0;
  public driftScore = 0;
  public activeDriftPoints = 0;

  public camX = ROAD_CENTERS[0];
  public camY = ROAD_CENTERS[0];
  public zoom = 1;
  public userZoomScale = 1.0;
  private shakeMag = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private endReason: 'WRECKED' | 'BUSTED' | 'FINISHED' | null = null;

  private sprayCooldowns = new Map<string, number>();
  private copSpawnTimer = 0;
  private roadblockTimer = 6;
  private eventIdSeq = 1;
  private carIdSeq = 1;
  private prevRearLeft: { x: number; y: number } | null = null;
  private prevRearRight: { x: number; y: number } | null = null;

  public missionStage: MissionStage | null = null;
  public stashesCollected = 0;
  private bossPedId: string | null = null;
  private bossMaxHp = 240;
  private commsMessage: CommsMessage | null = null;
  private commsTimer = 0;
  private commsSeq = 1;
  private lowHpWarned = false;

  public pedestrians: PedestrianEntity[] = [];
  public bullets: BulletEntity[] = [];
  public onFoot: PlayerOnFootState = {
    active: false,
    x: ROAD_CENTERS[0],
    y: ROAD_CENTERS[1],
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    hp: 100,
    maxHp: 100,
    ammo: 18,
    walkCycle: 0,
    fireCooldown: 0,
    muzzleFlashTimer: 0,
    punchTimer: 0,
    turboLevel: 0,
    shirtColor: '#27272A',
    hairColor: '#0F172A',
    characterName: 'Nico Mercer',
  };

  public sideCompanion: SideCompanionState = {
    id: 'mina',
    name: 'Mina Vance',
    x: ROAD_CENTERS[0] + 95,
    y: ROAD_CENTERS[1] - 115,
    angle: Math.PI / 2,
    walkCycle: 0,
    shirtColor: '#4D7C0F',
    hairColor: '#1E293B',
    following: false,
  };

  public pedsKilled = 0;
  private pedIdSeq = 1;
  private bulletIdSeq = 1;
  private shopTriggerCooldown = 0;
  private missionTriggerCooldown = 0;

  public activeMinaMission: {
    def: MinaMissionDef;
    progress: number;
    timeRemaining: number;
  } | null = null;
  private missionLowTimeWarned = false;
  public nextMinaMissionIdx = 0;
  public missionsCompleted = 0;

  private onFinishCallback: ((reason: 'WRECKED' | 'BUSTED' | 'FINISHED', hud: HudSnapshot) => void) | null = null;
  private onOpenShopCallback: ((shopName: string) => void) | null = null;
  private onOpenMissionCallback: ((mission: MinaMissionDef) => void) | null = null;

  constructor(
    mode: GameMode,
    vehicleId: VehicleId,
    characterId: PlayableCharacterId,
    onFinish: (reason: 'WRECKED' | 'BUSTED' | 'FINISHED', hud: HudSnapshot) => void,
    onOpenShop?: (shopName: string) => void,
    onOpenMission?: (mission: MinaMissionDef) => void
  ) {
    this.mode = mode;
    this.vehicleId = vehicleId;
    this.characterId = characterId;
    this.onFinishCallback = onFinish;
    this.onOpenShopCallback = onOpenShop ?? null;
    this.onOpenMissionCallback = onOpenMission ?? null;

    const charSpec = getPlayableCharacter(characterId);
    this.playerSpeedMult = charSpec.speedMult;
    this.playerPunchDamage = charSpec.punchDamage;
    this.playerCashBonus = charSpec.cashBonus;
    this.onFoot.hp = charSpec.maxHp;
    this.onFoot.maxHp = charSpec.maxHp;
    this.onFoot.ammo = charSpec.startAmmo;
    this.onFoot.turboLevel = charSpec.startTurbo;
    this.onFoot.shirtColor = charSpec.shirtColor;
    this.onFoot.hairColor = charSpec.hairColor;
    this.onFoot.characterName = charSpec.name;

    this.map = buildCityMap();
    const sideId: 'mina' | 'nico' = characterId === 'mina' ? 'nico' : 'mina';
    const sideSpec = getPlayableCharacter(sideId);
    this.sideCompanion = {
      id: sideId,
      name: sideSpec.name,
      x: this.map.missionHub.x,
      y: this.map.missionHub.y,
      angle: Math.PI / 2,
      walkCycle: 0,
      shirtColor: sideSpec.shirtColor,
      hairColor: sideSpec.hairColor,
      following: false,
    };

    this.player = this.createPlayer(vehicleId);
    if (charSpec.startTurbo > 0) {
      const turboBonus = 1 + charSpec.startTurbo * 0.12;
      this.player.topSpeed = Math.round(this.player.topSpeed * turboBonus);
      this.player.accel = Math.round(this.player.accel * turboBonus);
    }

    this.camX = this.player.x;
    this.camY = this.player.y;
    soundEngine.resetRadio();
    this.spawnInitialTraffic();
    this.spawnInitialParkedCars();
    this.spawnInitialPedestrians();

    const firstName = charSpec.name.split(' ')[0];
    const sideFirst = sideSpec.name.split(' ')[0];
    if (mode === 'MOST_WANTED') {
      this.heatScore = 100;
      this.wantedStars = 1;
      this.maxHeatReached = 1;
      this.showBanner('MOST WANTED: EVADE & SURVIVE', 3.2);
      this.pushComms(characterId, 'All units on my tail already. Time to earn our cut.', 4.2);
    } else if (mode === 'SYNDICATE_CONTRACT') {
      this.cash = 350;
      this.showBanner(`GO TO ${sideFirst.toUpperCase()} (GREEN M) TO TEAM UP & HUNT VILLAINS`, 3.8);
      this.pushComms(
        sideId,
        `Hey ${firstName}! Come meet me at the green M—I’ll roll with you and point out Vinnie’s on-foot villains!`,
        5.5
      );
    } else {
      this.showBanner('BLITZ RACE: HIT ALL 12 CHECKPOINTS', 3.2);
      this.pushComms(
        sideId,
        `Circuit is live, ${firstName}. Nail all twelve checkpoints and stay ahead of patrol.`,
        4.5
      );
    }
  }

  private pushComms(speakerId: CharacterId, text: string, duration = 4.5): void {
    const profile = CHARACTERS[speakerId];
    this.commsMessage = {
      id: this.commsSeq++,
      speakerId,
      speakerName: `${profile.name}`,
      roleLabel: profile.roleLabel,
      text,
      portraitUrl: profile.portraitUrl,
      tone: speakerId === this.characterId ? 'player' : speakerId === 'vinnie' ? 'villain' : 'ally',
    };
    this.commsTimer = duration;
  }

  private createPlayer(vehicleId: VehicleId): CarEntity {
    const spec = VEHICLE_SPECS[vehicleId];
    return {
      id: 'player',
      x: ROAD_CENTERS[0],
      y: ROAD_CENTERS[1],
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      angularVel: 0,
      length: spec.length,
      width: spec.width,
      mass: spec.mass,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      topSpeed: spec.topSpeed,
      accel: spec.accel,
      handling: spec.handling,
      driftFactor: spec.driftFactor,
      color: spec.primaryColor,
      stripeColor: spec.stripeColor,
      role: 'player',
    };
  }

  private spawnInitialTraffic(): void {
    for (let i = 0; i < 20; i++) {
      this.spawnTrafficCar();
    }
  }

  private spawnInitialParkedCars(): void {
    const specs: VehicleId[] = ['vipera', 'brawler', 'interceptor'];
    for (let i = 0; i < 6; i++) {
      const horiz = i % 2 === 0;
      const rc = ROAD_CENTERS[(i + 1) % ROAD_CENTERS.length];
      const along = 260 + ((i * 530) % (WORLD_SIZE - 520));
      const x = horiz ? along : rc + 54;
      const y = horiz ? rc + 54 : along;
      if (this.pointInsideAnyBuilding(x, y, 26)) continue;
      if (Math.hypot(x - this.player.x, y - this.player.y) < 220) continue;

      const spec = VEHICLE_SPECS[specs[i % specs.length]];
      this.cars.push({
        id: `parked-init-${this.carIdSeq++}`,
        x,
        y,
        vx: 0,
        vy: 0,
        angle: horiz ? 0 : Math.PI / 2,
        angularVel: 0,
        length: spec.length,
        width: spec.width,
        mass: spec.mass,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        topSpeed: spec.topSpeed,
        accel: spec.accel,
        handling: spec.handling,
        driftFactor: spec.driftFactor,
        color: spec.primaryColor,
        stripeColor: spec.stripeColor,
        role: 'parked',
      });
    }
  }

  private spawnTrafficCar(): void {
    const horiz = Math.random() > 0.5;
    const rc = ROAD_CENTERS[Math.floor(Math.random() * ROAD_CENTERS.length)];
    const dir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
    const laneOffset = dir === 1 ? 36 : -36;
    const along = 180 + Math.random() * (WORLD_SIZE - 360);

    const x = horiz ? along : rc + laneOffset;
    const y = horiz ? rc + laneOffset : along;

    // Avoid spawning right on top of player
    if (Math.hypot(x - this.player.x, y - this.player.y) < 380) return;

    const isTaxi = Math.random() < 0.25;
    const color = isTaxi
      ? '#F59E0B'
      : TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];

    this.cars.push({
      id: `traf-${this.carIdSeq++}`,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: horiz ? (dir === 1 ? 0 : Math.PI) : dir === 1 ? Math.PI / 2 : -Math.PI / 2,
      angularVel: 0,
      length: 42,
      width: 20,
      mass: 1.0,
      hp: 55,
      maxHp: 55,
      topSpeed: 230 + Math.random() * 80,
      accel: 240,
      handling: 2.5,
      driftFactor: 0.85,
      color,
      role: 'traffic',
      isTaxi,
      aiLaneAxis: horiz ? 'h' : 'v',
      aiLaneDir: dir,
      aiStuckTimer: 0,
    });
  }

  private spawnPoliceCar(forceEnforcer = false): void {
    // Pick a road coordinate 750-1150px away from player
    const angle = Math.random() * Math.PI * 2;
    const dist = 780 + Math.random() * 340;
    let sx = Math.max(80, Math.min(WORLD_SIZE - 80, this.player.x + Math.cos(angle) * dist));
    let sy = Math.max(80, Math.min(WORLD_SIZE - 80, this.player.y + Math.sin(angle) * dist));

    // Snap one axis to nearest road center so cops arrive cleanly on avenues
    const snapH = Math.random() > 0.5;
    if (snapH) {
      sy = this.nearestRoadCenter(sy);
    } else {
      sx = this.nearestRoadCenter(sx);
    }

    if (this.pointInsideAnyBuilding(sx, sy, 28)) return;

    let role: CarEntity['role'] = 'cop_patrol';
    if (forceEnforcer || (this.wantedStars >= 4 && Math.random() < 0.35)) {
      role = 'cop_enforcer';
    } else if (this.wantedStars >= 3 && Math.random() < 0.45) {
      role = 'cop_interceptor';
    }

    const isEnforcer = role === 'cop_enforcer';
    const isInter = role === 'cop_interceptor';

    this.cars.push({
      id: `cop-${this.carIdSeq++}`,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      angle: Math.atan2(this.player.y - sy, this.player.x - sx),
      angularVel: 0,
      length: isEnforcer ? 54 : 46,
      width: isEnforcer ? 26 : 22,
      mass: isEnforcer ? 2.1 : 1.15,
      hp: isEnforcer ? 150 : isInter ? 90 : 75,
      maxHp: isEnforcer ? 150 : isInter ? 90 : 75,
      topSpeed: isEnforcer ? 540 : isInter ? 700 : 620,
      accel: isEnforcer ? 420 : isInter ? 610 : 530,
      handling: isEnforcer ? 2.6 : 3.3,
      driftFactor: 0.88,
      color: isEnforcer ? '#0F172A' : '#111827',
      role,
      sirenPhase: Math.random() * 2,
      aiStuckTimer: 0,
    });
  }

  private spawnNearbyVillainPed(
    minDist = 220,
    maxDist = 520,
    anchor?: { x: number; y: number }
  ): void {
    const pos = anchor ?? this.getPlayerPos();
    for (let attempt = 0; attempt < 12; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const px = Math.max(40, Math.min(WORLD_SIZE - 40, pos.x + Math.cos(ang) * dist));
      const py = Math.max(40, Math.min(WORLD_SIZE - 40, pos.y + Math.sin(ang) * dist));
      if (this.pointInsideAnyBuilding(px, py, 14)) continue;

      this.pedestrians.push({
        id: `ped-vil-${this.pedIdSeq++}`,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        angle: Math.random() * Math.PI * 2,
        walkPhase: Math.random() * 6,
        shirtColor: '#991B1B',
        hairColor: '#09090B',
        role: 'villain',
        hp: 35,
        maxHp: 35,
        state: 'walk',
        deadTimer: 0,
        turnTimer: 1.5 + Math.random() * 2.5,
        cashDrop: 200 + Math.floor(Math.random() * 90),
      });
      return;
    }
  }

  private spawnVillainBossPed(anchor?: { x: number; y: number }): void {
    const pos = anchor ?? this.getPlayerPos();
    let bx = Math.max(80, Math.min(WORLD_SIZE - 80, pos.x + 140));
    let by = Math.max(80, Math.min(WORLD_SIZE - 80, pos.y + 120));
    for (let attempt = 0; attempt < 18; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = anchor ? 120 + Math.random() * 180 : 320 + Math.random() * 180;
      const cx = Math.max(80, Math.min(WORLD_SIZE - 80, pos.x + Math.cos(ang) * dist));
      const cy = Math.max(80, Math.min(WORLD_SIZE - 80, pos.y + Math.sin(ang) * dist));
      if (!this.pointInsideAnyBuilding(cx, cy, 18)) {
        bx = cx;
        by = cy;
        break;
      }
    }

    const id = `boss-vinnie-${this.pedIdSeq++}`;
    this.bossPedId = id;
    this.pedestrians.push({
      id,
      x: bx,
      y: by,
      vx: 0,
      vy: 0,
      angle: Math.atan2(pos.y - by, pos.x - bx),
      walkPhase: 0,
      shirtColor: '#18181B',
      hairColor: '#09090B',
      role: 'villain_boss',
      hp: this.bossMaxHp,
      maxHp: this.bossMaxHp,
      name: 'Don Vinnie Bellini',
      state: 'walk',
      deadTimer: 0,
      turnTimer: 1.5,
      cashDrop: 1200,
    });
  }

  private spawnRoadblock(): void {
    const speed = Math.hypot(this.player.vx, this.player.vy);
    if (speed < 180) return;

    const dirX = Math.cos(this.player.angle);
    const dirY = Math.sin(this.player.angle);
    const aheadX = Math.max(200, Math.min(WORLD_SIZE - 200, this.player.x + dirX * 820));
    const aheadY = Math.max(200, Math.min(WORLD_SIZE - 200, this.player.y + dirY * 820));

    // Snap onto the dominant road avenue ahead
    const horizontalRun = Math.abs(dirX) >= Math.abs(dirY);
    const rx = horizontalRun ? aheadX : this.nearestRoadCenter(aheadX);
    const ry = horizontalRun ? this.nearestRoadCenter(aheadY) : aheadY;

    if (this.pointInsideAnyBuilding(rx, ry, 65)) return;

    const perpAngle = horizontalRun ? Math.PI / 2 : 0;
    const offsets = [-42, 42];
    offsets.forEach((off) => {
      const cx = horizontalRun ? rx : rx + off;
      const cy = horizontalRun ? ry + off : ry;
      this.cars.push({
        id: `cop-rb-${this.carIdSeq++}`,
        x: cx,
        y: cy,
        vx: 0,
        vy: 0,
        angle: perpAngle,
        angularVel: 0,
        length: 46,
        width: 22,
        mass: 1.25,
        hp: 75,
        maxHp: 75,
        topSpeed: 590,
        accel: 500,
        handling: 3.1,
        driftFactor: 0.88,
        color: '#111827',
        role: 'cop_patrol',
        sirenPhase: Math.random() * 2,
      });
    });

    this.map.props.push({
      id: `rb-bar-${this.carIdSeq++}`,
      x: rx,
      y: ry,
      radius: 14,
      kind: 'barrier',
      destroyed: false,
    });

    this.showBanner('ROADBLOCK AHEAD', 2.0);
    soundEngine.triggerRadioEvent('roadblock', this.wantedStars, this.elapsedSeconds);
  }

  private nearestRoadCenter(val: number): number {
    let best = ROAD_CENTERS[0];
    let bestDist = Math.abs(val - best);
    for (let i = 1; i < ROAD_CENTERS.length; i++) {
      const d = Math.abs(val - ROAD_CENTERS[i]);
      if (d < bestDist) {
        best = ROAD_CENTERS[i];
        bestDist = d;
      }
    }
    return best;
  }

  private showBanner(text: string, duration = 2.4): void {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  private addFloatingEvent(x: number, y: number, text: string, color: string): void {
    this.floatingEvents.push({
      id: this.eventIdSeq++,
      x,
      y,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  private addHeat(amount: number): void {
    this.heatScore = Math.min(1000, this.heatScore + amount);
    const thresholds = [80, 220, 420, 680, 900];
    let stars = 0;
    for (const t of thresholds) {
      if (this.heatScore >= t) stars++;
    }
    if (this.mode === 'MOST_WANTED' && stars < 1) stars = 1;

    if (stars > this.wantedStars) {
      this.wantedStars = stars;
      this.maxHeatReached = Math.max(this.maxHeatReached, stars);
      this.showBanner(`WANTED LEVEL ${stars} ★`, 2.2);
    } else {
      this.wantedStars = stars;
    }
  }

  private dropStars(count: number): void {
    const targetStars = Math.max(this.mode === 'MOST_WANTED' ? 1 : 0, this.wantedStars - count);
    const starMins = [0, 80, 220, 420, 680, 900];
    this.wantedStars = targetStars;
    this.heatScore = starMins[targetStars];
  }

  private spawnInitialPedestrians(): void {
    for (let i = 0; i < 36; i++) {
      this.spawnPedestrian();
    }
  }

  private spawnPedestrian(): void {
    const col = Math.floor(Math.random() * GRID_COUNT);
    const row = Math.floor(Math.random() * GRID_COUNT);
    const bx = ROAD_WIDTH + col * GRID_STEP;
    const by = ROAD_WIDTH + row * GRID_STEP;
    const edge = Math.floor(Math.random() * 4);
    let px = bx + 12;
    let py = by + 12;
    if (edge === 0) {
      px = bx + 20 + Math.random() * (BLOCK_SIZE - 40);
      py = by + 10;
    } else if (edge === 1) {
      px = bx + BLOCK_SIZE - 10;
      py = by + 20 + Math.random() * (BLOCK_SIZE - 40);
    } else if (edge === 2) {
      px = bx + 20 + Math.random() * (BLOCK_SIZE - 40);
      py = by + BLOCK_SIZE - 10;
    } else {
      px = bx + 10;
      py = by + 20 + Math.random() * (BLOCK_SIZE - 40);
    }

    if (this.pointInsideAnyBuilding(px, py, 10)) return;

    const isVillain = Math.random() < 0.32;
    this.pedestrians.push({
      id: `ped-${this.pedIdSeq++}`,
      x: px,
      y: py,
      vx: 0,
      vy: 0,
      angle: Math.random() * Math.PI * 2,
      walkPhase: Math.random() * 6,
      shirtColor: isVillain
        ? '#991B1B'
        : SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
      hairColor: isVillain ? '#09090B' : HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
      role: isVillain ? 'villain' : 'civilian',
      hp: isVillain ? 35 : 20,
      maxHp: isVillain ? 35 : 20,
      state: 'walk',
      deadTimer: 0,
      turnTimer: 1.5 + Math.random() * 3,
      cashDrop: isVillain ? 180 + Math.floor(Math.random() * 90) : 40 + Math.floor(Math.random() * 45),
    });
  }

  public getPlayerPos(): { x: number; y: number } {
    return this.onFoot.active
      ? { x: this.onFoot.x, y: this.onFoot.y }
      : { x: this.player.x, y: this.player.y };
  }

  public toggleVehicle(): void {
    if (this.endReason) return;

    if (!this.onFoot.active) {
      // Exit current car onto driver side
      const exitX = this.player.x - Math.sin(this.player.angle) * 28;
      const exitY = this.player.y + Math.cos(this.player.angle) * 28;
      this.onFoot.active = true;
      this.onFoot.x = this.pointInsideAnyBuilding(exitX, exitY, 10) ? this.player.x : exitX;
      this.onFoot.y = this.pointInsideAnyBuilding(exitX, exitY, 10) ? this.player.y : exitY;
      this.onFoot.vx = 0;
      this.onFoot.vy = 0;
      this.onFoot.angle = this.player.angle;

      // Leave player's vehicle parked in the world
      const parkedCar: CarEntity = {
        ...this.player,
        id: `parked-${this.carIdSeq++}`,
        vx: 0,
        vy: 0,
        role: 'parked',
        braking: false,
        isDrifting: false,
      };
      this.cars.push(parkedCar);
      if (this.sideCompanion.following) {
        const compX = this.player.x + Math.sin(this.player.angle) * 28;
        const compY = this.player.y - Math.cos(this.player.angle) * 28;
        this.sideCompanion.x = this.pointInsideAnyBuilding(compX, compY, 10) ? this.onFoot.x : compX;
        this.sideCompanion.y = this.pointInsideAnyBuilding(compX, compY, 10) ? this.onFoot.y : compY;
        this.sideCompanion.angle = this.onFoot.angle;
      }
      soundEngine.playDoorToggle();
      this.showBanner('ON FOOT · PRESS F NEAR A PARKED CAR TO DRIVE', 2.0);
    } else {
      // Find nearest unoccupied parked car within 82px (no car hijacking)
      let bestIdx = -1;
      let bestDist = 82;
      for (let i = 0; i < this.cars.length; i++) {
        const c = this.cars[i];
        if (c.wrecked || c.role !== 'parked') continue;
        const d = Math.hypot(c.x - this.onFoot.x, c.y - this.onFoot.y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }

      if (bestIdx === -1) {
        this.addFloatingEvent(this.onFoot.x, this.onFoot.y - 16, 'NO PARKED CAR NEARBY', '#94A3B8');
        return;
      }

      const parked = this.cars.splice(bestIdx, 1)[0];
      const turboBonus = 1 + this.onFoot.turboLevel * 0.12;
      this.player = {
        ...parked,
        id: 'player',
        role: 'player',
        topSpeed: Math.max(660, parked.topSpeed) * turboBonus,
        accel: Math.max(540, parked.accel) * turboBonus,
        handling: Math.max(3.1, parked.handling),
      };

      this.onFoot.active = false;
      soundEngine.playDoorToggle();
    }
  }

  public acceptMinaMission(mission: MinaMissionDef): void {
    this.activeMinaMission = {
      def: mission,
      progress: 0,
      timeRemaining: mission.timeLimitSeconds,
    };
    this.missionLowTimeWarned = false;
    this.missionTriggerCooldown = 4.0;
    this.stashesCollected = 0;
    this.sideCompanion.following = true;

    if (this.onFoot.active) {
      this.sideCompanion.x = this.onFoot.x - Math.cos(this.onFoot.angle) * 26;
      this.sideCompanion.y = this.onFoot.y - Math.sin(this.onFoot.angle) * 26;
    } else {
      this.sideCompanion.x = this.player.x;
      this.sideCompanion.y = this.player.y;
    }

    const pos = this.getPlayerPos();
    const inHarborEast = pos.x >= WORLD_SIZE * 0.48 && pos.y >= WORLD_SIZE * 0.48;
    const areaAnchor =
      mission.areaId === 'harbor_east' && !inHarborEast ? this.map.nextAreaHub : undefined;

    if (mission.kind === 'boss_ped') {
      this.missionStage = 'BOSS_TAKEDOWN';
      this.spawnVillainBossPed(areaAnchor);
      this.showBanner(
        mission.areaId === 'harbor_east'
          ? 'HARBOR EAST: DON VINNIE IS ON FOOT!'
          : 'DON VINNIE IS ON FOOT — HUNT HIM DOWN!',
        3.4
      );
      this.pushComms(
        'vinnie',
        mission.areaId === 'harbor_east'
          ? 'Welcome to Harbor East! No cars—come face me on the docks!'
          : 'No armored cars needed—I’m right here on the street! Come try me!',
        4.8
      );
    } else {
      this.missionStage = null;
      for (let i = 0; i < mission.targetCount + 2; i++) {
        this.spawnNearbyVillainPed(140, 420, areaAnchor);
      }
      this.showBanner(`${mission.areaName.toUpperCase()}: ${mission.title.toUpperCase()}`, 2.8);
      this.pushComms(this.sideCompanion.id, mission.briefing, 4.8);
    }
  }

  public dismissExternalModalCooldown(): void {
    this.shopTriggerCooldown = 4.5;
    this.missionTriggerCooldown = 4.5;
  }

  public buyShopItem(itemId: 'respray' | 'ammo' | 'vest' | 'turbo' | 'nitro'): {
    ok: boolean;
    message: string;
  } {
    const prices: Record<typeof itemId, number> = {
      respray: 250,
      ammo: 200,
      vest: 350,
      turbo: 600,
      nitro: 150,
    };
    const cost = prices[itemId];
    if (this.cash < cost) {
      return { ok: false, message: 'Not enough cash!' };
    }

    this.cash -= cost;
    soundEngine.playCashRegister();

    if (itemId === 'respray') {
      this.player.hp = this.player.maxHp;
      this.dropStars(2);
      return { ok: true, message: 'Vehicle repaired & 2 Wanted Stars cleared.' };
    }
    if (itemId === 'ammo') {
      this.onFoot.ammo += 24;
      return { ok: true, message: '+24 Pistol Rounds equipped for on-foot combat.' };
    }
    if (itemId === 'vest') {
      this.onFoot.maxHp = 150;
      this.onFoot.hp = 150;
      return { ok: true, message: 'Kevlar Vest equipped (150 HP).' };
    }
    if (itemId === 'turbo') {
      this.onFoot.turboLevel += 1;
      this.player.topSpeed = Math.round(this.player.topSpeed * 1.12);
      this.player.accel = Math.round(this.player.accel * 1.12);
      return { ok: true, message: `Turbo Level ${this.onFoot.turboLevel} installed!` };
    }

    this.nitro = 100;
    return { ok: true, message: 'Nitro tank refilled to 100%.' };
  }

  public triggerInteract(): void {
    const pos = this.getPlayerPos();
    const nearShop = this.map.shops.find(
      (s) => Math.hypot(pos.x - s.x, pos.y - s.y) < s.radius + 24
    );
    if (nearShop && this.onOpenShopCallback) {
      this.shopTriggerCooldown = 4.5;
      soundEngine.stopLoop();
      this.onOpenShopCallback(nearShop.name);
      return;
    }

    const nearNextHub =
      Math.hypot(pos.x - this.map.nextAreaHub.x, pos.y - this.map.nextAreaHub.y) <
      this.map.nextAreaHub.radius + 24;
    const canTalkToSide =
      this.sideCompanion.following ||
      nearNextHub ||
      Math.hypot(pos.x - this.map.missionHub.x, pos.y - this.map.missionHub.y) <
        this.map.missionHub.radius + 24;

    if (!this.activeMinaMission && canTalkToSide) {
      if (nearNextHub && this.nextMinaMissionIdx < 4) {
        this.nextMinaMissionIdx = 4;
      }
      const nextDef = MINA_MISSIONS[this.nextMinaMissionIdx % MINA_MISSIONS.length];
      this.missionTriggerCooldown = 4.5;
      soundEngine.stopLoop();
      this.onOpenMissionCallback?.(nextDef);
    }
  }

  private completeMinaMission(): void {
    if (!this.activeMinaMission) return;
    const { def } = this.activeMinaMission;
    this.cash += def.rewardCash;
    this.missionsCompleted += 1;
    this.nextMinaMissionIdx = (this.nextMinaMissionIdx + 1) % MINA_MISSIONS.length;
    this.activeMinaMission = null;
    this.missionStage = null;
    this.bossPedId = null;
    soundEngine.playVictory();
    const pos = this.getPlayerPos();
    this.addFloatingEvent(pos.x, pos.y - 26, `MISSION COMPLETE +$${def.rewardCash.toLocaleString()}`, '#10B981');
    const unlockedNextArea = def.id === 'mina-4';
    this.showBanner(
      unlockedNextArea
        ? 'AREA 1 CLEARED · HARBOR EAST (6 MISSIONS) UNLOCKED!'
        : `${def.title.toUpperCase()} COMPLETE · +$${def.rewardCash.toLocaleString()}`,
      3.8
    );
    const firstName = this.onFoot.characterName.split(' ')[0];
    this.pushComms(
      this.sideCompanion.id,
      unlockedNextArea
        ? `Downtown West is clear, ${firstName}! Six new Harbor East contracts are open—press [E] or roll to Harbor East!`
        : `Clean work, ${firstName}! Wired $${def.rewardCash.toLocaleString()} to your cut. Press [E] anytime while we’re together for the next villain contract!`,
      5.4
    );
  }

  private failMinaMission(): void {
    if (!this.activeMinaMission) return;
    const { def } = this.activeMinaMission;
    this.activeMinaMission = null;
    this.missionStage = null;
    this.missionLowTimeWarned = false;
    if (this.bossPedId) {
      this.pedestrians = this.pedestrians.filter((p) => p.id !== this.bossPedId);
      this.bossPedId = null;
    }
    const pos = this.getPlayerPos();
    this.addFloatingEvent(pos.x, pos.y - 26, 'TIME EXPIRED — MISSION FAILED', '#EF4444');
    this.showBanner(`${def.title.toUpperCase()} FAILED · TIME EXPIRED`, 3.4);
    const firstName = this.onFoot.characterName.split(' ')[0];
    this.pushComms(
      this.sideCompanion.id,
      `Clock ran out, ${firstName}—they slipped into the alleys! Press [E] whenever you’re ready to run it back.`,
      5.2
    );
  }

  private killPedestrian(ped: PedestrianEntity, byPlayer: boolean): void {
    if (ped.state === 'dead') return;
    ped.state = 'dead';
    ped.hp = 0;
    ped.deadTimer = 14;
    ped.vx = 0;
    ped.vy = 0;

    for (let i = 0; i < 8; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 90;
      this.particles.push({
        x: ped.x,
        y: ped.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3,
        maxSize: 6,
        life: 0.35,
        maxLife: 0.35,
        color: '#DC2626',
        alpha: 0.85,
      });
    }

    if (byPlayer) {
      this.pedsKilled += 1;
      const payout = Math.round(ped.cashDrop * this.playerCashBonus);
      this.cash += payout;

      if (ped.role === 'villain_boss') {
        this.villainsKilled += 1;
        this.addFloatingEvent(ped.x, ped.y - 20, `DON VINNIE KILLED +$${payout}`, '#F59E0B');
        if (this.activeMinaMission?.def.kind === 'boss_ped') {
          this.activeMinaMission.progress = 1;
          this.completeMinaMission();
        }
      } else if (ped.role === 'villain') {
        this.villainsKilled += 1;
        this.addFloatingEvent(ped.x, ped.y - 16, `VILLAIN KILLED +$${payout}`, '#F59E0B');
        if (this.activeMinaMission?.def.kind === 'villains') {
          this.activeMinaMission.progress += 1;
          if (this.activeMinaMission.progress >= this.activeMinaMission.def.targetCount) {
            this.completeMinaMission();
          }
        }
      } else {
        this.addFloatingEvent(ped.x, ped.y - 16, `+$${payout} · NPC DOWN`, '#EF4444');
        // Killing a civilian immediately triggers at least 1 Wanted Star
        if (this.wantedStars < 1) {
          this.heatScore = Math.max(this.heatScore, 95);
          this.addHeat(0);
        } else {
          this.addHeat(35);
        }
      }
    }
  }

  private performMeleePunch(): void {
    this.onFoot.fireCooldown = 0.28;
    this.onFoot.punchTimer = 0.2;
    soundEngine.playPunch();

    const reachX = this.onFoot.x + Math.cos(this.onFoot.angle) * 20;
    const reachY = this.onFoot.y + Math.sin(this.onFoot.angle) * 20;

    let hitAnything = false;
    for (const ped of this.pedestrians) {
      if (ped.state === 'dead') continue;
      if (
        Math.hypot(ped.x - reachX, ped.y - reachY) < 30 ||
        Math.hypot(ped.x - this.onFoot.x, ped.y - this.onFoot.y) < 34
      ) {
        const dmg = ped.role === 'villain_boss' ? Math.round(this.playerPunchDamage * 1.8) : this.playerPunchDamage;
        ped.hp -= dmg;
        soundEngine.playCollision(0.42);
        this.shakeMag = Math.max(this.shakeMag, 3.5);
        this.spawnSparks(ped.x, ped.y, 4);
        if (ped.hp <= 0) {
          this.killPedestrian(ped, true);
        } else {
          ped.state = 'flee';
          this.addFloatingEvent(ped.x, ped.y - 14, `HIT -${dmg}`, '#FCA5A5');
        }
        hitAnything = true;
        break;
      }
    }

    if (!hitAnything) {
      for (const car of this.cars) {
        if (car.wrecked) continue;
        if (Math.hypot(car.x - reachX, car.y - reachY) < car.width * 0.65 + 14) {
          const carDmg = Math.round(this.playerPunchDamage * 1.1);
          car.hp -= carDmg;
          this.spawnSparks(reachX, reachY, 5);
          soundEngine.playCollision(0.35);
          this.shakeMag = Math.max(this.shakeMag, 3);
          if (car.role.startsWith('cop')) this.addHeat(20);
          if (car.hp <= 0) this.wreckNpcCar(car, true);
          break;
        }
      }
    }

    for (const ped of this.pedestrians) {
      if (ped.state === 'dead') continue;
      if (Math.hypot(ped.x - this.onFoot.x, ped.y - this.onFoot.y) < 180) {
        ped.state = 'flee';
      }
    }
  }

  private updateOnFoot(dt: number, input: InputState): void {
    const kbX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const kbY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const rawX = kbX + input.joyX;
    const rawY = kbY + input.joyY;
    const rawMag = Math.hypot(rawX, rawY);
    const clampedMag = Math.min(1, rawMag);

    const sprinting = input.nitro && clampedMag > 0.1;
    const speed = (sprinting ? 265 : 185) * this.playerSpeedMult * clampedMag;

    if (clampedMag > 0.08) {
      const nx = rawX / rawMag;
      const ny = rawY / rawMag;
      this.onFoot.vx = nx * speed;
      this.onFoot.vy = ny * speed;
      this.onFoot.walkCycle += dt * (sprinting ? 14 : 9.5) * clampedMag;
      if (!input.attack) {
        this.onFoot.angle = Math.atan2(ny, nx);
      }
    } else {
      this.onFoot.vx = 0;
      this.onFoot.vy = 0;
    }

    // Aim toward cursor only when firing pistol with mouse
    if (input.attack && input.aimWorldX !== null && input.aimWorldY !== null) {
      this.onFoot.angle = Math.atan2(input.aimWorldY - this.onFoot.y, input.aimWorldX - this.onFoot.x);
    }

    this.onFoot.x = Math.max(24, Math.min(WORLD_SIZE - 24, this.onFoot.x + this.onFoot.vx * dt));
    this.onFoot.y = Math.max(24, Math.min(WORLD_SIZE - 24, this.onFoot.y + this.onFoot.vy * dt));

    // Resolve building collisions on foot
    const r = 11;
    for (const b of this.map.buildings) {
      if (
        this.onFoot.x + r < b.x ||
        this.onFoot.x - r > b.x + b.w ||
        this.onFoot.y + r < b.y ||
        this.onFoot.y - r > b.y + b.h
      ) {
        continue;
      }
      const closestX = Math.max(b.x, Math.min(this.onFoot.x, b.x + b.w));
      const closestY = Math.max(b.y, Math.min(this.onFoot.y, b.y + b.h));
      const dx = this.onFoot.x - closestX;
      const dy = this.onFoot.y - closestY;
      const dist = Math.hypot(dx, dy);
      if (dist < r) {
        if (dist > 0.001) {
          this.onFoot.x += (dx / dist) * (r - dist);
          this.onFoot.y += (dy / dist) * (r - dist);
        } else {
          this.onFoot.y = b.y - r;
        }
      }
    }

    this.onFoot.fireCooldown = Math.max(0, this.onFoot.fireCooldown - dt);
    this.onFoot.muzzleFlashTimer = Math.max(0, this.onFoot.muzzleFlashTimer - dt);
    this.onFoot.punchTimer = Math.max(0, this.onFoot.punchTimer - dt);

    // Dedicated melee punch button or Q key
    if (input.punch && this.onFoot.fireCooldown <= 0) {
      this.performMeleePunch();
      return;
    }

    // Fire pistol or melee swing when attack or handbrake(Space) is pressed on foot
    if ((input.attack || input.handbrake) && this.onFoot.fireCooldown <= 0) {
      if (this.onFoot.ammo > 0) {
        this.onFoot.ammo -= 1;
        this.onFoot.fireCooldown = 0.24;
        this.onFoot.muzzleFlashTimer = 0.08;
        const aimAngle =
          input.attack && input.aimWorldX !== null && input.aimWorldY !== null
            ? Math.atan2(input.aimWorldY - this.onFoot.y, input.aimWorldX - this.onFoot.x)
            : this.onFoot.angle;
        this.onFoot.angle = aimAngle;

        const muzzleX = this.onFoot.x + Math.cos(aimAngle) * 14;
        const muzzleY = this.onFoot.y + Math.sin(aimAngle) * 14;
        this.bullets.push({
          id: `bul-${this.bulletIdSeq++}`,
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(aimAngle) * 920,
          vy: Math.sin(aimAngle) * 920,
          life: 0.72,
          fromPlayer: true,
        });
        soundEngine.playGunshot();

        for (const ped of this.pedestrians) {
          if (ped.state === 'dead') continue;
          if (Math.hypot(ped.x - this.onFoot.x, ped.y - this.onFoot.y) < 260) {
            ped.state = 'flee';
          }
        }
      } else {
        this.performMeleePunch();
      }
    }
  }

  private updatePedestrians(dt: number): void {
    const aliveCount = this.pedestrians.filter((p) => p.state !== 'dead').length;
    if (aliveCount < 32 && Math.random() < 0.22) {
      this.spawnPedestrian();
    }

    const pos = this.getPlayerPos();
    const movingCars = this.onFoot.active ? this.cars : [this.player, ...this.cars];

    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const ped = this.pedestrians[i];
      if (ped.state === 'dead') {
        ped.deadTimer -= dt;
        if (ped.deadTimer <= 0) {
          this.pedestrians.splice(i, 1);
        }
        continue;
      }

      if (Math.hypot(ped.x - pos.x, ped.y - pos.y) > 2200) {
        this.pedestrians.splice(i, 1);
        continue;
      }

      ped.turnTimer -= dt;
      if (ped.state === 'flee') {
        ped.angle = Math.atan2(ped.y - pos.y, ped.x - pos.x);
      } else if (ped.turnTimer <= 0) {
        ped.angle += (Math.random() - 0.5) * 1.9;
        ped.turnTimer = 2 + Math.random() * 3.5;
      }

      const walkSpd = ped.role === 'villain_boss' ? 72 : ped.state === 'flee' ? 125 : 44;
      const nx = ped.x + Math.cos(ped.angle) * walkSpd * dt;
      const ny = ped.y + Math.sin(ped.angle) * walkSpd * dt;

      if (this.pointInsideAnyBuilding(nx, ny, 8)) {
        ped.angle = normalizeAngle(ped.angle + Math.PI * 0.75);
      } else {
        ped.x = nx;
        ped.y = ny;
      }
      ped.walkPhase += dt * (ped.state === 'flee' ? 12 : 6);

      // Check vehicle impact against pedestrian
      for (const car of movingCars) {
        if (car.wrecked || car.role === 'parked') continue;
        const cSpeed = Math.hypot(car.vx, car.vy);
        if (cSpeed < 85) continue;
        if (Math.hypot(ped.x - car.x, ped.y - car.y) < car.width * 0.62 + 8) {
          if (ped.role === 'villain_boss' && ped.hp > 90) {
            ped.hp -= 85;
            ped.x += Math.cos(car.angle) * 26;
            ped.y += Math.sin(car.angle) * 26;
            if (car.role === 'player') {
              soundEngine.playCollision(0.45);
              this.addFloatingEvent(ped.x, ped.y - 16, 'RAMMED -85', '#F59E0B');
            }
          } else {
            this.killPedestrian(ped, car.role === 'player');
            if (car.role === 'player') {
              soundEngine.playCollision(0.35);
            }
          }
          break;
        }
      }
    }
  }

  private updateSideCompanion(dt: number): void {
    const pos = this.getPlayerPos();
    if (!this.sideCompanion.following) {
      this.sideCompanion.angle = Math.atan2(pos.y - this.sideCompanion.y, pos.x - this.sideCompanion.x);
      return;
    }

    if (!this.onFoot.active) {
      // Riding inside the car with the player
      this.sideCompanion.x = this.player.x;
      this.sideCompanion.y = this.player.y;
      this.sideCompanion.angle = this.player.angle;
      return;
    }

    // Walk/run beside the player on foot
    const targetX = this.onFoot.x - Math.cos(this.onFoot.angle) * 26 - Math.sin(this.onFoot.angle) * 18;
    const targetY = this.onFoot.y - Math.sin(this.onFoot.angle) * 26 + Math.cos(this.onFoot.angle) * 18;
    const dx = targetX - this.sideCompanion.x;
    const dy = targetY - this.sideCompanion.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 140) {
      this.sideCompanion.x = targetX;
      this.sideCompanion.y = targetY;
    } else if (dist > 6) {
      const moveSpd = Math.min(285 * this.playerSpeedMult, dist * 5.5);
      const nx = this.sideCompanion.x + (dx / dist) * moveSpd * dt;
      const ny = this.sideCompanion.y + (dy / dist) * moveSpd * dt;
      if (!this.pointInsideAnyBuilding(nx, ny, 10)) {
        this.sideCompanion.x = nx;
        this.sideCompanion.y = ny;
      }
      this.sideCompanion.walkCycle += dt * 10;
      this.sideCompanion.angle = Math.atan2(dy, dx);
    } else {
      this.sideCompanion.angle = this.onFoot.angle;
    }
  }

  private updateBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || this.pointInsideAnyBuilding(b.x, b.y, 2)) {
        this.spawnSparks(b.x, b.y, 3);
        this.bullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (const ped of this.pedestrians) {
        if (ped.state === 'dead') continue;
        const hitRad = ped.role === 'villain_boss' ? 17 : 13;
        if (Math.hypot(ped.x - b.x, ped.y - b.y) < hitRad) {
          const dmg = ped.role === 'villain_boss' ? 48 : 35;
          ped.hp -= dmg;
          this.spawnSparks(b.x, b.y, 4);
          if (ped.hp <= 0) {
            this.killPedestrian(ped, b.fromPlayer);
          } else if (ped.role === 'villain_boss') {
            this.addFloatingEvent(ped.x, ped.y - 18, `-${dmg}`, '#FCA5A5');
          }
          hit = true;
          break;
        }
      }
      if (hit) {
        this.bullets.splice(i, 1);
        continue;
      }

      for (const car of this.cars) {
        if (car.wrecked) continue;
        if (Math.hypot(car.x - b.x, car.y - b.y) < car.width * 0.65) {
          car.hp -= 24;
          this.spawnSparks(b.x, b.y, 5);
          if (b.fromPlayer && car.role.startsWith('cop')) {
            this.addHeat(18);
          }
          if (car.hp <= 0) {
            this.wreckNpcCar(car, b.fromPlayer);
          }
          hit = true;
          break;
        }
      }

      if (hit) {
        this.bullets.splice(i, 1);
      }
    }
  }

  public update(dt: number, input: InputState): void {
    if (this.endReason) return;

    const clampedDt = Math.min(0.05, dt);
    this.elapsedSeconds += clampedDt;
    this.shopTriggerCooldown = Math.max(0, this.shopTriggerCooldown - clampedDt);
    this.missionTriggerCooldown = Math.max(0, this.missionTriggerCooldown - clampedDt);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= clampedDt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    if (this.commsTimer > 0) {
      this.commsTimer -= clampedDt;
      if (this.commsTimer <= 0) this.commsMessage = null;
    }

    // Update spray bay cooldowns
    for (const [key, val] of this.sprayCooldowns.entries()) {
      if (val - clampedDt <= 0) this.sprayCooldowns.delete(key);
      else this.sprayCooldowns.set(key, val - clampedDt);
    }

    // 1. Update Player (On Foot vs Driving)
    let nitroActive = false;
    let pSpeed = 0;

    if (this.onFoot.active) {
      this.updateOnFoot(clampedDt, input);
      pSpeed = Math.hypot(this.onFoot.vx, this.onFoot.vy);
      this.activeDriftPoints = 0;
      this.prevRearLeft = null;
      this.prevRearRight = null;
      this.nitro = Math.min(100, this.nitro + 8 * clampedDt);
    } else {
      const kbThrottle = input.up ? 1 : input.down ? -0.65 : 0;
      const joyThrottle =
        input.joyY < -0.15 ? Math.min(1, -input.joyY * 1.15) : input.joyY > 0.2 ? -0.65 * input.joyY : 0;
      const throttle = kbThrottle !== 0 ? kbThrottle : joyThrottle;
      const steer = Math.max(-1, Math.min(1, (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.joyX));

      nitroActive = input.nitro && this.nitro > 1 && throttle > 0.1;
      if (nitroActive) {
        this.nitro = Math.max(0, this.nitro - 32 * clampedDt);
      } else {
        this.nitro = Math.min(100, this.nitro + 6.5 * clampedDt);
      }

      this.updateCarPhysics(this.player, clampedDt, {
        throttle,
        steer,
        handbrake: input.handbrake,
        nitro: nitroActive,
      });

      pSpeed = Math.hypot(this.player.vx, this.player.vy);

      // Drift score & skidmarks
      if (this.player.isDrifting && pSpeed > 150) {
        const pts = Math.round(pSpeed * clampedDt * 0.25);
        this.activeDriftPoints += pts;
        this.nitro = Math.min(100, this.nitro + 12 * clampedDt);
        this.recordPlayerSkidmarks();
        if (Math.random() < 0.75) {
          this.spawnSmoke(this.player.x, this.player.y, 'rgba(203, 213, 225, 0.55)', 6, 16);
        }
      } else {
        if (this.activeDriftPoints >= 45) {
          const bonus = this.activeDriftPoints;
          this.driftScore += bonus;
          this.cash += Math.round(bonus * 0.5);
          this.addFloatingEvent(this.player.x, this.player.y - 24, `DRIFT +$${Math.round(bonus * 0.5)}`, '#F59E0B');
        }
        this.activeDriftPoints = 0;
        this.prevRearLeft = null;
        this.prevRearRight = null;
      }

      // Damage smoke when HP low
      if (this.player.hp < this.player.maxHp * 0.35 && Math.random() < 0.45) {
        this.spawnSmoke(
          this.player.x + Math.cos(this.player.angle) * 14,
          this.player.y + Math.sin(this.player.angle) * 14,
          this.player.hp < this.player.maxHp * 0.18 ? '#EF4444' : '#3F3F46',
          5,
          18
        );
      }

      if (pSpeed > 560) {
        this.addHeat(10 * clampedDt);
      }

      // Low armor warning from Side Character
      if (!this.lowHpWarned && this.player.hp < this.player.maxHp * 0.3) {
        this.lowHpWarned = true;
        const firstName = this.onFoot.characterName.split(' ')[0];
        this.pushComms(
          this.sideCompanion.id,
          `Your chassis is smoking, ${firstName}! Hit a Pay & Spray or stop by a Shop!`,
          4.5
        );
      } else if (this.lowHpWarned && this.player.hp > this.player.maxHp * 0.55) {
        this.lowHpWarned = false;
      }
    }

    if (this.mode === 'MOST_WANTED') {
      this.addHeat(9 * clampedDt);
    }

    const pos = this.getPlayerPos();

    // 1b. Update Pedestrians, Side Companion & Bullets
    this.updatePedestrians(clampedDt);
    this.updateSideCompanion(clampedDt);
    this.updateBullets(clampedDt);

    // 1c. Shop & Side Character Mission Hub Proximity Auto-Trigger
    if (this.shopTriggerCooldown <= 0 && this.onOpenShopCallback) {
      const nearShop = this.map.shops.find(
        (s) => Math.hypot(pos.x - s.x, pos.y - s.y) < s.radius && (this.onFoot.active || pSpeed < 220)
      );
      if (nearShop) {
        this.shopTriggerCooldown = 4.5;
        soundEngine.stopLoop();
        this.onOpenShopCallback(nearShop.name);
        return;
      }
    }

    if (
      !this.activeMinaMission &&
      this.missionTriggerCooldown <= 0 &&
      this.onOpenMissionCallback
    ) {
      const mh = this.map.missionHub;
      const nh = this.map.nextAreaHub;
      if (
        !this.sideCompanion.following &&
        Math.hypot(pos.x - mh.x, pos.y - mh.y) < mh.radius &&
        (this.onFoot.active || pSpeed < 240)
      ) {
        const nextDef = MINA_MISSIONS[this.nextMinaMissionIdx % MINA_MISSIONS.length];
        this.missionTriggerCooldown = 4.5;
        soundEngine.stopLoop();
        this.onOpenMissionCallback(nextDef);
        return;
      }
      if (
        Math.hypot(pos.x - nh.x, pos.y - nh.y) < nh.radius &&
        (this.onFoot.active || pSpeed < 240)
      ) {
        if (this.nextMinaMissionIdx < 4) {
          this.nextMinaMissionIdx = 4;
        }
        const nextDef = MINA_MISSIONS[this.nextMinaMissionIdx % MINA_MISSIONS.length];
        this.missionTriggerCooldown = 4.5;
        soundEngine.stopLoop();
        this.onOpenMissionCallback(nextDef);
        return;
      }
    }

    // 2. Mode & Side Character Mission Objectives
    if (this.mode === 'BLITZ_RACE' && this.checkpointIndex < this.map.checkpoints.length) {
      const cp = this.map.checkpoints[this.checkpointIndex];
      if (Math.hypot(pos.x - cp.x, pos.y - cp.y) < cp.radius + 14) {
        this.checkpointIndex++;
        const payout = 500 + this.wantedStars * 150;
        this.cash += payout;
        this.nitro = Math.min(100, this.nitro + 30);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 10);
        this.addHeat(65);
        soundEngine.playCheckpoint();
        this.addFloatingEvent(cp.x, cp.y, `CHECKPOINT +$${payout}`, '#F59E0B');

        if (this.checkpointIndex >= this.map.checkpoints.length) {
          this.finishGame('FINISHED');
          return;
        }
      }
    }

    if (this.activeMinaMission) {
      this.activeMinaMission.timeRemaining = Math.max(
        0,
        this.activeMinaMission.timeRemaining - clampedDt
      );

      if (this.activeMinaMission.timeRemaining <= 10 && !this.missionLowTimeWarned) {
        this.missionLowTimeWarned = true;
        this.showBanner('10 SECONDS LEFT — FINISH THE MISSION!', 2.4);
        this.pushComms(
          this.sideCompanion.id,
          'Only 10 seconds left on the clock—take them down now!',
          3.4
        );
      }

      if (this.activeMinaMission.timeRemaining <= 0) {
        this.failMinaMission();
      } else {
        const { def } = this.activeMinaMission;
        const spawnAnchor =
          def.areaId === 'harbor_east' && (pos.x < WORLD_SIZE * 0.45 || pos.y < WORLD_SIZE * 0.45)
            ? this.map.nextAreaHub
            : undefined;
        if (def.kind === 'villains') {
          const checkAnchor = spawnAnchor ?? pos;
          const nearbyVillains = this.pedestrians.filter(
            (p) =>
              p.role === 'villain' &&
              p.state !== 'dead' &&
              Math.hypot(p.x - checkAnchor.x, p.y - checkAnchor.y) < 900
          ).length;
          if (nearbyVillains < 4) {
            this.spawnNearbyVillainPed(140, 420, spawnAnchor);
          }
        } else if (def.kind === 'boss_ped') {
          const bossAlive = this.pedestrians.some(
            (p) => p.id === this.bossPedId && p.state !== 'dead'
          );
          if (!bossAlive && this.bossPedId) {
            const hasBossEntry = this.pedestrians.some((p) => p.id === this.bossPedId);
            if (!hasBossEntry) {
              this.spawnVillainBossPed(spawnAnchor);
            }
          }
        }
      }
    }

    // 3. Pickups & Spray Bays
    for (const pk of this.map.pickups) {
      if (pk.respawnTimer > 0) {
        pk.respawnTimer = Math.max(0, pk.respawnTimer - clampedDt);
        continue;
      }
      if (Math.hypot(pos.x - pk.x, pos.y - pk.y) < 32) {
        pk.respawnTimer = 18;
        soundEngine.playPickup(pk.kind);
        if (pk.kind === 'nitro') {
          this.nitro = 100;
          this.addFloatingEvent(pk.x, pk.y, 'NITRO FULL', '#38BDF8');
        } else if (pk.kind === 'repair') {
          if (this.onFoot.active) {
            this.onFoot.hp = Math.min(this.onFoot.maxHp, this.onFoot.hp + 40);
            this.addFloatingEvent(pk.x, pk.y, '+40 HEALTH', '#10B981');
          } else {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 40);
            this.addFloatingEvent(pk.x, pk.y, '+40 ARMOR', '#10B981');
          }
        } else if (pk.kind === 'bribe') {
          this.dropStars(1);
          this.addFloatingEvent(pk.x, pk.y, 'HEAT REDUCED', '#F59E0B');
        } else if (pk.kind === 'cash') {
          this.cash += 350;
          this.addFloatingEvent(pk.x, pk.y, '+$350', '#22C55E');
        }
      }
    }

    if (!this.onFoot.active) {
      this.map.sprayBays.forEach((bay, idx) => {
        const key = `bay-${idx}`;
        if (this.sprayCooldowns.has(key)) return;
        if (
          this.player.x > bay.x &&
          this.player.x < bay.x + bay.w &&
          this.player.y > bay.y &&
          this.player.y < bay.y + bay.h
        ) {
          this.sprayCooldowns.set(key, 15);
          this.player.hp = this.player.maxHp;
          this.dropStars(2);
          soundEngine.playPickup('bribe');
          this.showBanner('PAY & SPRAY: REPAIRED & HEAT DROPPED', 2.4);
          this.addFloatingEvent(this.player.x, this.player.y, 'FULL REPAIR · -2★', '#F59E0B');
        }
      });
    }

    // 4. Street Props Collision
    for (const prop of this.map.props) {
      if (prop.destroyed) continue;
      if (Math.hypot(pos.x - prop.x, pos.y - prop.y) < prop.radius + (this.onFoot.active ? 10 : 20)) {
        if (this.onFoot.active) continue;
        prop.destroyed = true;
        this.shakeMag = Math.max(this.shakeMag, 4);
        soundEngine.playCollision(0.35);
        if (prop.kind === 'hydrant') {
          for (let i = 0; i < 16; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 60 + Math.random() * 140;
            this.particles.push({
              x: prop.x,
              y: prop.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              size: 4,
              maxSize: 12,
              life: 0.65,
              maxLife: 0.65,
              color: '#38BDF8',
              alpha: 0.85,
            });
          }
          this.addHeat(25);
        } else {
          for (let i = 0; i < 10; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 70 + Math.random() * 120;
            this.particles.push({
              x: prop.x,
              y: prop.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              size: 3,
              maxSize: 7,
              life: 0.45,
              maxLife: 0.45,
              color: '#F59E0B',
              alpha: 0.9,
            });
          }
        }
      }
    }

    // 5. Manage Police Spawning (No car villains!)
    const activeCops = this.cars.filter((c) => c.role.startsWith('cop') && !c.wrecked);
    const desiredCops = [0, 2, 4, 5, 7, 9][this.wantedStars] ?? 9;

    this.copSpawnTimer -= clampedDt;
    if (activeCops.length < desiredCops && this.copSpawnTimer <= 0) {
      this.spawnPoliceCar();
      this.copSpawnTimer = 1.4;
    }

    if (this.wantedStars >= 3) {
      this.roadblockTimer -= clampedDt;
      if (this.roadblockTimer <= 0) {
        this.spawnRoadblock();
        this.roadblockTimer = 14 - this.wantedStars;
      }
    }

    // Maintain traffic population
    const activeTraffic = this.cars.filter((c) => c.role === 'traffic' && !c.wrecked);
    if (activeTraffic.length < 18 && Math.random() < 0.08) {
      this.spawnTrafficCar();
    }

    // 6. Update AI Cars (Traffic & Police only)
    let nearestCopDist = Infinity;
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const car = this.cars[i];

      if (car.wrecked) {
        car.wreckTimer = (car.wreckTimer ?? 0) - clampedDt;
        car.vx *= 0.94;
        car.vy *= 0.94;
        car.x += car.vx * clampedDt;
        car.y += car.vy * clampedDt;
        if (Math.random() < 0.3) {
          this.spawnSmoke(car.x, car.y, '#27272A', 6, 20);
        }
        if ((car.wreckTimer ?? 0) <= 0) {
          this.cars.splice(i, 1);
        }
        continue;
      }

      const distToPlayer = Math.hypot(car.x - pos.x, car.y - pos.y);
      if (car.role === 'parked') {
        car.vx *= 0.9;
        car.vy *= 0.9;
        car.x += car.vx * clampedDt;
        car.y += car.vy * clampedDt;
        if (distToPlayer > 2800) {
          this.cars.splice(i, 1);
        }
        continue;
      }

      if (distToPlayer > 2200) {
        this.cars.splice(i, 1);
        continue;
      }

      if (car.role === 'traffic') {
        this.updateTrafficAI(car, clampedDt, pos);
      } else {
        if (car.role.startsWith('cop') && distToPlayer < nearestCopDist) {
          nearestCopDist = distToPlayer;
        }
        this.updatePoliceAI(car, clampedDt, pos);
      }
    }

    // 7. Car-to-Car Collisions (exclude ghost player car if onFoot)
    const allCars = this.onFoot.active ? [...this.cars] : [this.player, ...this.cars];
    for (let i = 0; i < allCars.length; i++) {
      for (let j = i + 1; j < allCars.length; j++) {
        this.resolveCarCollision(allCars[i], allCars[j]);
      }
    }

    // Hostile car hitting player on foot
    if (this.onFoot.active) {
      for (const car of this.cars) {
        if (car.wrecked || car.role === 'parked') continue;
        const cSpeed = Math.hypot(car.vx, car.vy);
        if (cSpeed < 100) continue;
        const dx = this.onFoot.x - car.x;
        const dy = this.onFoot.y - car.y;
        const d = Math.hypot(dx, dy);
        if (d < car.width * 0.62 + 10 && d > 0.001) {
          this.onFoot.hp = Math.max(0, this.onFoot.hp - Math.min(28, cSpeed * 0.045));
          this.onFoot.x += (dx / d) * 18;
          this.onFoot.y += (dy / d) * 18;
          this.shakeMag = Math.max(this.shakeMag, 6);
          soundEngine.playCollision(0.5);
        }
      }
    }

    // 8. Busting Check
    if (this.wantedStars > 0 && pSpeed < 75 && nearestCopDist < 105) {
      this.bustProgress += clampedDt * 0.44;
      if (this.bustProgress >= 1) {
        this.finishGame('BUSTED');
        return;
      }
    } else {
      this.bustProgress = Math.max(0, this.bustProgress - clampedDt * 0.65);
    }

    // 9. Wrecked / Knocked-out Check
    if (this.onFoot.active) {
      if (this.onFoot.hp <= 0) {
        this.onFoot.hp = 0;
        this.finishGame('WRECKED');
        return;
      }
    } else if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.spawnExplosion(this.player.x, this.player.y);
      soundEngine.playExplosion();
      this.finishGame('WRECKED');
      return;
    }

    // 10. Particles & Floating Events
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= clampedDt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        pt.x += pt.vx * clampedDt;
        pt.y += pt.vy * clampedDt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
      }
    }

    for (let i = this.floatingEvents.length - 1; i >= 0; i--) {
      const ev = this.floatingEvents[i];
      ev.life -= clampedDt;
      if (ev.life <= 0) this.floatingEvents.splice(i, 1);
    }

    if (this.skidmarks.length > 700) {
      this.skidmarks.splice(0, this.skidmarks.length - 700);
    }

    // 11. GTA-1 Velocity-Lead Dynamic Camera & Zoom
    const velX = this.onFoot.active ? this.onFoot.vx : this.player.vx;
    const velY = this.onFoot.active ? this.onFoot.vy : this.player.vy;
    const leadX = pos.x + velX * 0.24;
    const leadY = pos.y + velY * 0.24;
    const camLerp = 1 - Math.exp(-7.5 * clampedDt);
    this.camX += (leadX - this.camX) * camLerp;
    this.camY += (leadY - this.camY) * camLerp;

    const baseZoom = this.onFoot.active
      ? 1.12
      : Math.max(0.76, 1.04 - (pSpeed / 820) * 0.26);
    const targetZoom = Math.max(0.45, Math.min(1.85, baseZoom * this.userZoomScale));
    this.zoom += (targetZoom - this.zoom) * (1 - Math.exp(-4 * clampedDt));
    this.shakeMag = Math.max(0, this.shakeMag - 26 * clampedDt);

    // 12. Audio telemetry
    soundEngine.updateTelemetry(
      clampedDt,
      this.onFoot.active ? 0 : Math.min(1, pSpeed / this.player.topSpeed),
      !this.onFoot.active && Boolean(this.player.isDrifting),
      nearestCopDist,
      this.wantedStars,
      this.elapsedSeconds,
      nitroActive,
      this.onFoot.active
    );
  }

  private updateCarPhysics(
    car: CarEntity,
    dt: number,
    ctrl: { throttle: number; steer: number; handbrake: boolean; nitro: boolean }
  ): void {
    const cos = Math.cos(car.angle);
    const sin = Math.sin(car.angle);

    let forwardVel = car.vx * cos + car.vy * sin;
    let lateralVel = -car.vx * sin + car.vy * cos;

    const accelMult = ctrl.nitro ? 1.38 : 1.0;
    const maxSpeed = car.topSpeed * (ctrl.nitro ? 1.24 : 1.0);

    if (ctrl.throttle !== 0) {
      forwardVel += ctrl.throttle * car.accel * accelMult * dt;
    } else {
      // Engine braking
      forwardVel *= Math.pow(0.45, dt);
    }

    car.braking = (ctrl.throttle < 0 && forwardVel > 20) || ctrl.handbrake;

    // Clamp forward/reverse top speeds
    forwardVel = Math.max(-maxSpeed * 0.36, Math.min(maxSpeed, forwardVel));

    // Steering proportional to forward movement
    const speedFactor = Math.min(1, Math.abs(forwardVel) / 150);
    const reverseSign = forwardVel >= -10 ? 1 : -1;
    const steerBoost = ctrl.handbrake ? 1.24 : 1.0;
    car.angle = normalizeAngle(
      car.angle + ctrl.steer * car.handling * steerBoost * speedFactor * reverseSign * dt
    );

    // Lateral grip vs handbrake drift
    const lateralDamping = ctrl.handbrake ? car.driftFactor : 0.72;
    lateralVel *= Math.pow(1 - lateralDamping, dt * 10);

    car.isDrifting =
      car.role === 'player' &&
      (ctrl.handbrake || Math.abs(lateralVel) > 95) &&
      Math.hypot(car.vx, car.vy) > 130;

    // Reconstruct world velocity along new angle
    const nCos = Math.cos(car.angle);
    const nSin = Math.sin(car.angle);
    car.vx = nCos * forwardVel - nSin * lateralVel;
    car.vy = nSin * forwardVel + nCos * lateralVel;

    car.x += car.vx * dt;
    car.y += car.vy * dt;

    // World bounds
    const pad = 26;
    if (car.x < pad) {
      car.x = pad;
      car.vx = Math.abs(car.vx) * 0.4;
    } else if (car.x > WORLD_SIZE - pad) {
      car.x = WORLD_SIZE - pad;
      car.vx = -Math.abs(car.vx) * 0.4;
    }
    if (car.y < pad) {
      car.y = pad;
      car.vy = Math.abs(car.vy) * 0.4;
    } else if (car.y > WORLD_SIZE - pad) {
      car.y = WORLD_SIZE - pad;
      car.vy = -Math.abs(car.vy) * 0.4;
    }

    // Building collisions
    this.resolveBuildingCollisions(car);
  }

  private resolveBuildingCollisions(car: CarEntity): void {
    const r = car.width * 0.56;
    for (const b of this.map.buildings) {
      if (
        car.x + r < b.x ||
        car.x - r > b.x + b.w ||
        car.y + r < b.y ||
        car.y - r > b.y + b.h
      ) {
        continue;
      }

      const closestX = Math.max(b.x, Math.min(car.x, b.x + b.w));
      const closestY = Math.max(b.y, Math.min(car.y, b.y + b.h));
      const dx = car.x - closestX;
      const dy = car.y - closestY;
      const dist = Math.hypot(dx, dy);

      if (dist < r) {
        let nx = 0;
        let ny = 0;
        let overlap = 0;

        if (dist > 0.0001) {
          nx = dx / dist;
          ny = dy / dist;
          overlap = r - dist;
        } else {
          const leftPen = car.x - b.x;
          const rightPen = b.x + b.w - car.x;
          const topPen = car.y - b.y;
          const botPen = b.y + b.h - car.y;
          const minPen = Math.min(leftPen, rightPen, topPen, botPen);
          if (minPen === leftPen) { nx = -1; overlap = leftPen + r; }
          else if (minPen === rightPen) { nx = 1; overlap = rightPen + r; }
          else if (minPen === topPen) { ny = -1; overlap = topPen + r; }
          else { ny = 1; overlap = botPen + r; }
        }

        car.x += nx * overlap;
        car.y += ny * overlap;

        const vn = car.vx * nx + car.vy * ny;
        if (vn < 0) {
          const impact = Math.abs(vn);
          car.vx -= 1.35 * vn * nx;
          car.vy -= 1.35 * vn * ny;
          car.vx *= 0.84;
          car.vy *= 0.84;

          if (car.role === 'player' && impact > 160) {
            const dmg = Math.min(18, (impact - 160) * 0.032);
            car.hp = Math.max(0, car.hp - dmg);
            this.shakeMag = Math.max(this.shakeMag, Math.min(10, impact * 0.015));
            soundEngine.playCollision(impact / 500);
            this.spawnSparks(closestX, closestY, 6);
          }
        }
      }
    }
  }

  private resolveCarCollision(a: CarEntity, b: CarEntity): void {
    const minDist = (a.width + b.width) * 0.62;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist === 0 || dist >= minDist) return;

    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = minDist - dist;

    const totalMass = a.mass + b.mass;
    a.x -= nx * overlap * (b.mass / totalMass);
    a.y -= ny * overlap * (b.mass / totalMass);
    b.x += nx * overlap * (a.mass / totalMass);
    b.y += ny * overlap * (a.mass / totalMass);

    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const velAlongNormal = rvx * nx + rvy * ny;

    if (velAlongNormal > 0) return;

    const restitution = 0.45;
    const j = (-(1 + restitution) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
    const ix = j * nx;
    const iy = j * ny;

    a.vx -= ix / a.mass;
    a.vy -= iy / a.mass;
    b.vx += ix / b.mass;
    b.vy += iy / b.mass;

    const impactSpeed = Math.abs(velAlongNormal);
    if (impactSpeed > 130) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      this.spawnSparks(mx, my, 8);

      const involvesPlayer = a.role === 'player' || b.role === 'player';
      if (involvesPlayer) {
        soundEngine.playCollision(Math.min(1, impactSpeed / 520));
        this.shakeMag = Math.max(this.shakeMag, Math.min(12, impactSpeed * 0.02));
      }

      const dmgA = (impactSpeed * 0.042) * (b.mass / a.mass);
      const dmgB = (impactSpeed * 0.042) * (a.mass / b.mass);

      if (a.role === 'player') {
        a.hp = Math.max(0, a.hp - dmgA * 0.45);
        this.addHeat(b.role.startsWith('cop') ? 45 : 22);
      } else if (!a.wrecked) {
        a.hp -= dmgA;
        if (a.hp <= 0) this.wreckNpcCar(a, involvesPlayer);
      }

      if (b.role === 'player') {
        b.hp = Math.max(0, b.hp - dmgB * 0.45);
        this.addHeat(a.role.startsWith('cop') ? 45 : 22);
      } else if (!b.wrecked) {
        b.hp -= dmgB;
        if (b.hp <= 0) this.wreckNpcCar(b, involvesPlayer);
      }
    }
  }

  private wreckNpcCar(car: CarEntity, byPlayer: boolean): void {
    car.wrecked = true;
    car.wreckTimer = 6.0;
    this.spawnExplosion(car.x, car.y);
    soundEngine.playExplosion();
    if (byPlayer) {
      if (car.role.startsWith('cop')) {
        this.copsWrecked++;
        this.cash += Math.round(400 * this.playerCashBonus);
        this.addHeat(90);
        this.addFloatingEvent(car.x, car.y, 'COP WRECKED +$400', '#EF4444');
        soundEngine.triggerRadioEvent('cop_wrecked', this.wantedStars, this.elapsedSeconds);
      } else {
        this.cash += Math.round(100 * this.playerCashBonus);
        this.addHeat(40);
        this.addFloatingEvent(car.x, car.y, '+$100', '#F59E0B');
      }
    }
  }

  private updateTrafficAI(car: CarEntity, dt: number, playerPos: { x: number; y: number }): void {
    const speed = Math.hypot(car.vx, car.vy);
    const lookX = car.x + Math.cos(car.angle) * 65;
    const lookY = car.y + Math.sin(car.angle) * 65;
    const blocked =
      this.pointInsideAnyBuilding(lookX, lookY, 18) ||
      Math.hypot(lookX - playerPos.x, lookY - playerPos.y) < 62;

    if (speed < 25) {
      car.aiStuckTimer = (car.aiStuckTimer ?? 0) + dt;
    } else {
      car.aiStuckTimer = 0;
    }

    if ((car.aiStuckTimer ?? 0) > 1.2) {
      car.angle = normalizeAngle(car.angle + Math.PI / 2);
      car.aiStuckTimer = 0;
    }

    this.updateCarPhysics(car, dt, {
      throttle: blocked ? -0.2 : 0.72,
      steer: 0,
      handbrake: false,
      nitro: false,
    });
  }

  private updatePoliceAI(car: CarEntity, dt: number, playerPos: { x: number; y: number }): void {
    const dist = Math.hypot(playerPos.x - car.x, playerPos.y - car.y);
    const leadT = this.onFoot.active ? 0.1 : Math.min(0.65, dist / 900);
    const pvx = this.onFoot.active ? this.onFoot.vx : this.player.vx;
    const pvy = this.onFoot.active ? this.onFoot.vy : this.player.vy;
    const tx = playerPos.x + pvx * leadT;
    const ty = playerPos.y + pvy * leadT;

    let desiredAngle = Math.atan2(ty - car.y, tx - car.x);

    const feelDist = 88;
    const frontHit = this.pointInsideAnyBuilding(
      car.x + Math.cos(car.angle) * feelDist,
      car.y + Math.sin(car.angle) * feelDist,
      16
    );
    if (frontHit) {
      const leftClear = !this.pointInsideAnyBuilding(
        car.x + Math.cos(car.angle - 0.7) * feelDist,
        car.y + Math.sin(car.angle - 0.7) * feelDist,
        16
      );
      const rightClear = !this.pointInsideAnyBuilding(
        car.x + Math.cos(car.angle + 0.7) * feelDist,
        car.y + Math.sin(car.angle + 0.7) * feelDist,
        16
      );
      if (leftClear && !rightClear) desiredAngle = car.angle - 1.05;
      else if (rightClear && !leftClear) desiredAngle = car.angle + 1.05;
      else desiredAngle = car.angle + 1.3;
    }

    const diff = normalizeAngle(desiredAngle - car.angle);
    const steer = Math.max(-1, Math.min(1, diff * 2.4));

    const speed = Math.hypot(car.vx, car.vy);
    if (speed < 25) {
      car.aiStuckTimer = (car.aiStuckTimer ?? 0) + dt;
    } else {
      car.aiStuckTimer = 0;
    }

    const backingOut = (car.aiStuckTimer ?? 0) > 0.85;
    if ((car.aiStuckTimer ?? 0) > 1.6) {
      car.aiStuckTimer = 0;
    }

    this.updateCarPhysics(car, dt, {
      throttle: backingOut ? -0.8 : 1,
      steer: backingOut ? -steer : steer,
      handbrake: Math.abs(diff) > 1.15 && speed > 280,
      nitro: false,
    });
  }

  private pointInsideAnyBuilding(px: number, py: number, pad: number): boolean {
    if (px < 20 || px > WORLD_SIZE - 20 || py < 20 || py > WORLD_SIZE - 20) return true;
    for (const b of this.map.buildings) {
      if (
        px > b.x - pad &&
        px < b.x + b.w + pad &&
        py > b.y - pad &&
        py < b.y + b.h + pad
      ) {
        return true;
      }
    }
    return false;
  }

  private recordPlayerSkidmarks(): void {
    const cos = Math.cos(this.player.angle);
    const sin = Math.sin(this.player.angle);
    const rearOffset = -this.player.length * 0.34;
    const halfTrack = this.player.width * 0.36;

    const lx = this.player.x + cos * rearOffset - sin * halfTrack;
    const ly = this.player.y + sin * rearOffset + cos * halfTrack;
    const rx = this.player.x + cos * rearOffset + sin * halfTrack;
    const ry = this.player.y + sin * rearOffset - cos * halfTrack;

    if (this.prevRearLeft && this.prevRearRight) {
      this.skidmarks.push({
        x1: this.prevRearLeft.x,
        y1: this.prevRearLeft.y,
        x2: lx,
        y2: ly,
        alpha: 0.48,
      });
      this.skidmarks.push({
        x1: this.prevRearRight.x,
        y1: this.prevRearRight.y,
        x2: rx,
        y2: ry,
        alpha: 0.48,
      });
    }

    this.prevRearLeft = { x: lx, y: ly };
    this.prevRearRight = { x: rx, y: ry };
  }

  private spawnSmoke(x: number, y: number, color: string, size: number, maxSize: number): void {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 35,
      vy: (Math.random() - 0.5) * 35,
      size,
      maxSize,
      life: 0.5,
      maxLife: 0.5,
      color,
      alpha: 0.65,
    });
  }

  private spawnSparks(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5,
        maxSize: 1,
        life: 0.25,
        maxLife: 0.25,
        color: '#FDE047',
        alpha: 1,
      });
    }
  }

  private spawnExplosion(x: number, y: number): void {
    this.shakeMag = Math.max(this.shakeMag, 16);
    for (let i = 0; i < 26; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 210;
      const isCore = i < 12;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: isCore ? 10 : 14,
        maxSize: isCore ? 24 : 34,
        life: 0.6 + Math.random() * 0.35,
        maxLife: 0.9,
        color: isCore ? '#F59E0B' : i % 2 === 0 ? '#EF4444' : '#27272A',
        alpha: 0.92,
      });
    }
  }

  private finishGame(reason: 'WRECKED' | 'BUSTED' | 'FINISHED'): void {
    this.endReason = reason;
    soundEngine.stopLoop();
    if (reason === 'FINISHED') {
      soundEngine.playVictory();
    }
    this.onFinishCallback?.(reason, this.getHudSnapshot());
  }

  private getActiveMissionTarget(): {
    x: number;
    y: number;
    radius: number;
    kind: 'villain' | 'boss' | 'stash' | 'extraction';
  } | null {
    if (this.activeMinaMission) {
      const { kind } = this.activeMinaMission.def;
      if (kind === 'boss_ped') {
        const boss = this.pedestrians.find((p) => p.id === this.bossPedId && p.state !== 'dead');
        if (boss) return { x: boss.x, y: boss.y, radius: 24, kind: 'boss' };
      }
      if (kind === 'villains') {
        const pos = this.getPlayerPos();
        let nearest: PedestrianEntity | null = null;
        let bestDist = Infinity;
        for (const p of this.pedestrians) {
          if (p.role !== 'villain' || p.state === 'dead') continue;
          const d = Math.hypot(p.x - pos.x, p.y - pos.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = p;
          }
        }
        if (nearest) return { x: nearest.x, y: nearest.y, radius: 20, kind: 'villain' };
      }
      return null;
    }
    return null;
  }

  public adjustZoom(delta: number): void {
    this.userZoomScale = Math.max(0.55, Math.min(1.65, this.userZoomScale + delta));
  }

  public render(ctx: CanvasRenderingContext2D, width: number, height: number, nitroActive: boolean): void {
    const shakeX = (Math.random() - 0.5) * 2 * this.shakeMag;
    const shakeY = (Math.random() - 0.5) * 2 * this.shakeMag;

    const activeCheckpoint =
      this.mode === 'BLITZ_RACE' && this.checkpointIndex < this.map.checkpoints.length
        ? this.map.checkpoints[this.checkpointIndex]
        : null;

    renderGame(ctx, width, height, {
      camX: this.camX,
      camY: this.camY,
      zoom: this.zoom,
      shakeX,
      shakeY,
      time: this.elapsedSeconds,
      mode: this.mode,
      map: this.map,
      player: this.player,
      onFoot: this.onFoot,
      sideCompanion: this.sideCompanion,
      pedestrians: this.pedestrians,
      bullets: this.bullets,
      cars: this.cars,
      skidmarks: this.skidmarks,
      particles: this.particles,
      floatingEvents: this.floatingEvents,
      activeCheckpoint,
      missionTarget: this.getActiveMissionTarget(),
      showMissionHub: !this.activeMinaMission,
      bustProgress: this.bustProgress,
      nitroActive: !this.onFoot.active && nitroActive,
    });
  }

  public getHudSnapshot(): HudSnapshot {
    const pos = this.getPlayerPos();
    const pSpeed = this.onFoot.active
      ? Math.hypot(this.onFoot.vx, this.onFoot.vy)
      : Math.hypot(this.player.vx, this.player.vy);
    const speedMph = Math.round(pSpeed * 0.21);
    const thresholds = [0, 80, 220, 420, 680, 900, 1000];
    const currMin = thresholds[this.wantedStars] ?? 0;
    const nextMax = thresholds[this.wantedStars + 1] ?? 1000;
    const heatProgress =
      this.wantedStars >= 5
        ? 1
        : Math.max(0, Math.min(1, (this.heatScore - currMin) / Math.max(1, nextMax - currMin)));

    const nearSprayShop = this.map.sprayBays.some(
      (bay) => Math.hypot(pos.x - (bay.x + bay.w / 2), pos.y - (bay.y + bay.h / 2)) < 260
    );
    const nearShop = this.map.shops.find(
      (s) => Math.hypot(pos.x - s.x, pos.y - s.y) < s.radius + 24
    );
    const nearNextAreaHub =
      Math.hypot(pos.x - this.map.nextAreaHub.x, pos.y - this.map.nextAreaHub.y) <
      this.map.nextAreaHub.radius + 24;
    const nearMissionHub =
      !this.activeMinaMission &&
      (this.sideCompanion.following ||
        nearNextAreaHub ||
        Math.hypot(pos.x - this.map.missionHub.x, pos.y - this.map.missionHub.y) <
          this.map.missionHub.radius + 24);
    const currentAreaName =
      pos.x >= WORLD_SIZE * 0.48 && pos.y >= WORLD_SIZE * 0.48
        ? 'Harbor East (Next Area)'
        : 'Downtown West';

    const nearVehiclePrompt =
      this.onFoot.active &&
      this.cars.some(
        (c) =>
          !c.wrecked &&
          c.role === 'parked' &&
          Math.hypot(c.x - this.onFoot.x, c.y - this.onFoot.y) < 82
      );

    const bossPed = this.pedestrians.find((p) => p.id === this.bossPedId && p.state !== 'dead');
    let missionObjective: string | null = null;
    if (this.activeMinaMission) {
      missionObjective = `${this.activeMinaMission.def.title} (${this.activeMinaMission.progress}/${this.activeMinaMission.def.targetCount})`;
    } else if (this.mode === 'SYNDICATE_CONTRACT') {
      const sideFirst = this.sideCompanion.name.split(' ')[0];
      missionObjective = this.sideCompanion.following
        ? `Talk to ${sideFirst} [E]`
        : `Visit ${sideFirst} (Green M)`;
    }

    return {
      speedMph,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      nitro: Math.round(this.nitro),
      cash: this.cash,
      wantedStars: this.wantedStars,
      heatProgress,
      bustProgress: this.bustProgress,
      checkpointIndex: this.checkpointIndex,
      totalCheckpoints: this.map.checkpoints.length,
      elapsedSeconds: this.elapsedSeconds,
      copsWrecked: this.copsWrecked,
      pedsKilled: this.pedsKilled,
      villainsKilled: this.villainsKilled,
      characterId: this.characterId,
      characterName: this.onFoot.characterName,
      sideCharacterId: this.sideCompanion.id,
      sideCharacterName: this.sideCompanion.name,
      sideFollowing: this.sideCompanion.following,
      driftScore: this.driftScore,
      activeDriftPoints: this.activeDriftPoints,
      bannerText: this.bannerText,
      endReason: this.endReason,
      maxHeatReached: this.maxHeatReached,
      nearSprayShop,
      onFoot: this.onFoot.active,
      playerHp: Math.ceil(this.onFoot.hp),
      playerMaxHp: this.onFoot.maxHp,
      ammo: this.onFoot.ammo,
      turboLevel: this.onFoot.turboLevel,
      nearVehiclePrompt,
      nearShopName: nearShop ? nearShop.name : null,
      nearMissionHub,
      activeMinaMission: this.activeMinaMission
        ? {
            title: this.activeMinaMission.def.title,
            areaName: this.activeMinaMission.def.areaName,
            objectiveLabel: this.activeMinaMission.def.objectiveLabel,
            progress: this.activeMinaMission.progress,
            targetCount: this.activeMinaMission.def.targetCount,
            rewardCash: this.activeMinaMission.def.rewardCash,
            timeRemainingSeconds: this.activeMinaMission.timeRemaining,
            timeLimitSeconds: this.activeMinaMission.def.timeLimitSeconds,
          }
        : null,
      currentAreaName,
      missionsCompleted: this.missionsCompleted,
      radioTransmission: policeRadio.getActiveTransmission(this.elapsedSeconds),
      missionStage: this.missionStage,
      missionObjective,
      stashesCollected: this.stashesCollected,
      totalStashes: this.map.syndicateStashes.length,
      bossHp: bossPed ? Math.max(0, Math.ceil(bossPed.hp)) : 0,
      bossMaxHp: this.bossMaxHp,
      commsMessage: this.commsMessage,
    };
  }

  public getMinimapData(): MinimapData {
    const pos = this.getPlayerPos();
    const activeCp =
      this.mode === 'BLITZ_RACE' && this.checkpointIndex < this.map.checkpoints.length
        ? this.map.checkpoints[this.checkpointIndex]
        : null;
    const missionTarget = this.getActiveMissionTarget();
    const bossPed = this.pedestrians.find((p) => p.id === this.bossPedId && p.state !== 'dead');

    return {
      worldSize: WORLD_SIZE,
      playerX: pos.x,
      playerY: pos.y,
      playerAngle: this.onFoot.active ? this.onFoot.angle : this.player.angle,
      checkpoint: activeCp
        ? { x: activeCp.x, y: activeCp.y }
        : missionTarget && missionTarget.kind !== 'boss'
          ? { x: missionTarget.x, y: missionTarget.y }
          : null,
      bossTarget: bossPed ? { x: bossPed.x, y: bossPed.y } : null,
      missionMarker:
        !this.activeMinaMission && !this.sideCompanion.following
          ? { x: this.map.missionHub.x, y: this.map.missionHub.y }
          : null,
      nextAreaMarker: !this.activeMinaMission
        ? { x: this.map.nextAreaHub.x, y: this.map.nextAreaHub.y }
        : null,
      shops: this.map.shops.map((s) => ({ x: s.x, y: s.y })),
      cops: this.cars
        .filter((c) => c.role.startsWith('cop') && !c.wrecked)
        .map((c) => ({ x: c.x, y: c.y, role: c.role })),
      villains: this.pedestrians
        .filter((p) => p.role === 'villain' && p.state !== 'dead')
        .map((p) => ({ x: p.x, y: p.y })),
      pickups: this.map.pickups
        .filter((p) => p.respawnTimer <= 0 && (p.kind === 'bribe' || p.kind === 'repair'))
        .map((p) => ({ x: p.x, y: p.y, kind: p.kind })),
      buildings: this.map.buildings.map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h })),
    };
  }
}

export function getAmbientDemoCamera(t: number): { x: number; y: number } {
  const cx = WORLD_SIZE / 2 + Math.cos(t * 0.14) * 720;
  const cy = WORLD_SIZE / 2 + Math.sin(t * 0.11) * 720;
  return { x: cx, y: cy };
}
