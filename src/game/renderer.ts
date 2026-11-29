import {
  BLOCK_SIZE,
  CityMapData,
  GRID_COUNT,
  GRID_STEP,
  ROAD_CENTERS,
  ROAD_WIDTH,
  WORLD_SIZE,
} from './cityMap';
import {
  Building,
  BulletEntity,
  CarEntity,
  Checkpoint,
  FloatingEvent,
  GameMode,
  Particle,
  PedestrianEntity,
  Pickup,
  PlayerOnFootState,
  SideCompanionState,
  Skidmark,
} from './types';

export interface RenderState {
  camX: number;
  camY: number;
  zoom: number;
  shakeX: number;
  shakeY: number;
  time: number;
  mode: GameMode;
  map: CityMapData;
  player: CarEntity;
  onFoot: PlayerOnFootState;
  sideCompanion: SideCompanionState;
  pedestrians: PedestrianEntity[];
  bullets: BulletEntity[];
  cars: CarEntity[];
  skidmarks: Skidmark[];
  particles: Particle[];
  floatingEvents: FloatingEvent[];
  activeCheckpoint: Checkpoint | null;
  missionTarget: { x: number; y: number; radius: number; kind: 'villain' | 'boss' | 'stash' | 'extraction' } | null;
  showMissionHub: boolean;
  bustProgress: number;
  nitroActive: boolean;
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
): void {
  const { camX, camY, zoom, shakeX, shakeY, time, map, player, cars } = state;

  ctx.save();
  // Outer city border water/dark void
  ctx.fillStyle = '#0B121C';
  ctx.fillRect(0, 0, width, height);

  // Camera transform
  ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  const halfW = width / (2 * zoom) + 260;
  const halfH = height / (2 * zoom) + 260;
  const viewMinX = camX - halfW;
  const viewMaxX = camX + halfW;
  const viewMinY = camY - halfH;
  const viewMaxY = camY + halfH;

  // 1. Base asphalt surface
  ctx.fillStyle = '#171A21';
  ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  // Subtle asphalt perimeter curb
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  // 2. Road markings (culled to visible avenues)
  ctx.save();
  for (let i = 0; i < ROAD_CENTERS.length; i++) {
    const rc = ROAD_CENTERS[i];

    // Vertical avenue centerlines & lane dividers
    if (rc >= viewMinX - 80 && rc <= viewMaxX + 80) {
      ctx.strokeStyle = '#B88924';
      ctx.lineWidth = 3;
      ctx.setLineDash([28, 24]);
      ctx.beginPath();
      for (let seg = 0; seg < GRID_COUNT; seg++) {
        const yStart = ROAD_WIDTH + seg * GRID_STEP + 10;
        const yEnd = yStart + BLOCK_SIZE - 20;
        if (yEnd < viewMinY || yStart > viewMaxY) continue;
        ctx.moveTo(rc, yStart);
        ctx.lineTo(rc, yEnd);
      }
      ctx.stroke();

      // Faint lane markers
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([16, 28]);
      ctx.beginPath();
      for (let seg = 0; seg < GRID_COUNT; seg++) {
        const yStart = ROAD_WIDTH + seg * GRID_STEP + 10;
        const yEnd = yStart + BLOCK_SIZE - 20;
        if (yEnd < viewMinY || yStart > viewMaxY) continue;
        ctx.moveTo(rc - 40, yStart);
        ctx.lineTo(rc - 40, yEnd);
        ctx.moveTo(rc + 40, yStart);
        ctx.lineTo(rc + 40, yEnd);
      }
      ctx.stroke();
    }

    // Horizontal avenue centerlines & lane dividers
    if (rc >= viewMinY - 80 && rc <= viewMaxY + 80) {
      ctx.strokeStyle = '#B88924';
      ctx.lineWidth = 3;
      ctx.setLineDash([28, 24]);
      ctx.beginPath();
      for (let seg = 0; seg < GRID_COUNT; seg++) {
        const xStart = ROAD_WIDTH + seg * GRID_STEP + 10;
        const xEnd = xStart + BLOCK_SIZE - 20;
        if (xEnd < viewMinX || xStart > viewMaxX) continue;
        ctx.moveTo(xStart, rc);
        ctx.lineTo(xEnd, rc);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(203, 213, 225, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([16, 28]);
      ctx.beginPath();
      for (let seg = 0; seg < GRID_COUNT; seg++) {
        const xStart = ROAD_WIDTH + seg * GRID_STEP + 10;
        const xEnd = xStart + BLOCK_SIZE - 20;
        if (xEnd < viewMinX || xStart > viewMaxX) continue;
        ctx.moveTo(xStart, rc - 40);
        ctx.lineTo(xEnd, rc - 40);
        ctx.moveTo(xStart, rc + 40);
        ctx.lineTo(xEnd, rc + 40);
      }
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.restore();

  // 3. City blocks (sidewalks, parks, plazas)
  for (const block of map.blocks) {
    if (
      block.x + block.w < viewMinX ||
      block.x > viewMaxX ||
      block.y + block.h < viewMinY ||
      block.y > viewMaxY
    ) {
      continue;
    }

    if (block.kind === 'park') {
      // Concrete sidewalk border + lush dark emerald park turf
      ctx.fillStyle = '#292D36';
      ctx.fillRect(block.x, block.y, block.w, block.h);
      ctx.fillStyle = '#1D3326';
      ctx.fillRect(block.x + 14, block.y + 14, block.w - 28, block.h - 28);

      // Cross paths
      ctx.fillStyle = '#333944';
      ctx.fillRect(block.x + block.w / 2 - 22, block.y + 14, 44, block.h - 28);
      ctx.fillRect(block.x + 14, block.y + block.h / 2 - 22, block.w - 28, 44);
    } else if (block.kind === 'plaza') {
      ctx.fillStyle = '#2A2E38';
      ctx.fillRect(block.x, block.y, block.w, block.h);
      ctx.fillStyle = '#21252E';
      ctx.fillRect(block.x + 16, block.y + 16, block.w - 32, block.h - 32);
    } else {
      // Urban block sidewalk + inner alley asphalt
      ctx.fillStyle = '#2B303A';
      ctx.fillRect(block.x, block.y, block.w, block.h);
      // Inner alley cross
      ctx.fillStyle = '#1B1F27';
      ctx.fillRect(block.x + 24, block.y + block.h / 2 - 24, block.w - 48, 48);
      ctx.fillRect(block.x + block.w / 2 - 24, block.y + 24, 48, block.h - 48);
    }

    // Crisp curb highlight
    ctx.strokeStyle = '#3D4452';
    ctx.lineWidth = 2;
    ctx.strokeRect(block.x, block.y, block.w, block.h);

    // Crosswalk zebra stripes near block corners
    ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(block.x + 20 + s * 16, block.y - 16, 9, 12);
      ctx.fillRect(block.x + block.w - 94 + s * 16, block.y + block.h + 4, 9, 12);
      ctx.fillRect(block.x - 16, block.y + 20 + s * 16, 12, 9);
      ctx.fillRect(block.x + block.w + 4, block.y + block.h - 94 + s * 16, 12, 9);
    }
  }

  // 4. Spray Bays ("PAY & SPRAY" / Heat Drop Zones)
  for (const bay of map.sprayBays) {
    if (
      bay.x + bay.w < viewMinX ||
      bay.x > viewMaxX ||
      bay.y + bay.h < viewMinY ||
      bay.y > viewMaxY
    ) {
      continue;
    }
    ctx.fillStyle = '#14171E';
    ctx.fillRect(bay.x, bay.y, bay.w, bay.h);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(bay.x, bay.y, bay.w, bay.h);
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAY & SPRAY', bay.x + bay.w / 2, bay.y + 18);
  }

  // 4b. Street Shops (Drive or Walk in to buy gear & upgrades)
  for (const shop of map.shops) {
    if (
      shop.x + shop.radius < viewMinX ||
      shop.x - shop.radius > viewMaxX ||
      shop.y + shop.radius < viewMinY ||
      shop.y - shop.radius > viewMaxY
    ) {
      continue;
    }
    ctx.save();
    ctx.translate(shop.x, shop.y);
    ctx.fillStyle = 'rgba(14, 116, 144, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, shop.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, shop.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#0C141D';
    ctx.fillRect(-30, -13, 60, 26);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-30, -13, 60, 26);
    ctx.fillStyle = '#38BDF8';
    ctx.font = '800 14px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SHOP', 0, 1);
    ctx.restore();
  }

  // 4c. Side Character Mission Contact Hub (when waiting at hub)
  if (state.showMissionHub && !state.sideCompanion.following) {
    const mh = map.missionHub;
    if (
      mh.x + mh.radius >= viewMinX &&
      mh.x - mh.radius <= viewMaxX &&
      mh.y + mh.radius >= viewMinY &&
      mh.y - mh.radius <= viewMaxY
    ) {
      const pulse = 0.9 + Math.sin(time * 5) * 0.1;
      ctx.save();
      ctx.translate(mh.x, mh.y);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 0, mh.radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, mh.radius * pulse, 0, Math.PI * 2);
      ctx.stroke();

      drawCharacterSprite(
        ctx,
        0,
        0,
        state.sideCompanion.angle,
        state.sideCompanion.shirtColor,
        state.sideCompanion.hairColor,
        0,
        false,
        false
      );

      ctx.fillStyle = '#A7F3D0';
      ctx.font = '800 12px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${state.sideCompanion.name.split(' ')[0].toUpperCase()} · MISSION`, 0, -24);
      ctx.restore();
    }
  }

  // 4d. Next Area Hub (Harbor East — 6 Missions)
  if (state.showMissionHub) {
    const nh = map.nextAreaHub;
    if (
      nh.x + nh.radius >= viewMinX &&
      nh.x - nh.radius <= viewMaxX &&
      nh.y + nh.radius >= viewMinY &&
      nh.y - nh.radius <= viewMaxY
    ) {
      const pulse = 0.9 + Math.sin(time * 4.5) * 0.1;
      ctx.save();
      ctx.translate(nh.x, nh.y);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, nh.radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, nh.radius * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#0C141D';
      ctx.fillRect(-52, -13, 104, 26);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-52, -13, 104, 26);

      ctx.fillStyle = '#BAE6FD';
      ctx.font = '800 12px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NEXT AREA · 6 MISSIONS', 0, 1);
      ctx.restore();
    }
  }

  // 5. Persistent Skidmarks
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const s of state.skidmarks) {
    if (s.x1 < viewMinX || s.x1 > viewMaxX || s.y1 < viewMinY || s.y1 > viewMaxY) continue;
    ctx.strokeStyle = `rgba(8, 10, 14, ${s.alpha})`;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  }

  // 6. Active Race Checkpoint or Extraction Beacon
  if (state.mode === 'BLITZ_RACE' && state.activeCheckpoint) {
    drawCheckpoint(ctx, state.activeCheckpoint, time, '#F59E0B', '#FDE68A');
  } else if (
    state.mode === 'SYNDICATE_CONTRACT' &&
    state.missionTarget &&
    (state.missionTarget.kind === 'stash' || state.missionTarget.kind === 'extraction')
  ) {
    const isExt = state.missionTarget.kind === 'extraction';
    drawCheckpoint(
      ctx,
      { index: 0, x: state.missionTarget.x, y: state.missionTarget.y, radius: state.missionTarget.radius },
      time,
      isExt ? '#10B981' : '#EF4444',
      isExt ? '#A7F3D0' : '#FCA5A5'
    );
  }

  // 7. Pickups
  for (const pk of map.pickups) {
    if (pk.respawnTimer > 0) continue;
    if (pk.x < viewMinX || pk.x > viewMaxX || pk.y < viewMinY || pk.y > viewMaxY) continue;
    drawPickup(ctx, pk, time);
  }

  // 8. Street Props
  for (const prop of map.props) {
    if (prop.destroyed) continue;
    if (prop.x < viewMinX || prop.x > viewMaxX || prop.y < viewMinY || prop.y > viewMaxY) continue;

    if (prop.kind === 'hydrant') {
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(prop.x, prop.y, prop.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath();
      ctx.arc(prop.x, prop.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'crate') {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(prop.x - 10, prop.y - 10, 20, 20);
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(prop.x - 10, prop.y - 10, 20, 20);
    } else if (prop.kind === 'barrier') {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(prop.x - 16, prop.y - 6, 32, 12);
      ctx.fillStyle = '#111827';
      ctx.fillRect(prop.x - 8, prop.y - 6, 7, 12);
      ctx.fillRect(prop.x + 5, prop.y - 6, 7, 12);
    }
  }

  // 9. Park Trees (ground foliage layer)
  for (const tree of map.trees) {
    if (tree.x < viewMinX || tree.x > viewMaxX || tree.y < viewMinY || tree.y > viewMaxY) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(tree.x + 5, tree.y + 6, tree.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.arc(tree.x, tree.y, tree.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#22C55E';
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(tree.x - 4, tree.y - 4, tree.radius * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 9b. Walking & Dead Pedestrian NPCs (Civilians + On-Foot Villains + Don Vinnie Boss)
  for (const ped of state.pedestrians) {
    if (ped.x < viewMinX || ped.x > viewMaxX || ped.y < viewMinY || ped.y > viewMaxY) continue;
    if (ped.state === 'dead') {
      ctx.save();
      ctx.translate(ped.x, ped.y);
      ctx.rotate(ped.angle);
      ctx.fillStyle = 'rgba(153, 27, 27, 0.65)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ped.shirtColor;
      ctx.fillRect(-7, -4, 14, 8);
      ctx.fillStyle = '#D6B49A';
      ctx.beginPath();
      ctx.arc(8, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (ped.role === 'villain_boss') {
      const pulse = 1 + Math.sin(time * 6) * 0.12;
      ctx.save();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ped.x, ped.y, 19 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ped.x, ped.y, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(ped.x, ped.y);
      ctx.scale(1.25, 1.25);
      drawCharacterSprite(
        ctx,
        0,
        0,
        ped.angle,
        ped.shirtColor,
        ped.hairColor,
        ped.walkPhase,
        true,
        false
      );
      ctx.restore();

      // World-space floating HP bar above Don Vinnie (on-foot boss character)
      const bw = 56;
      const pct = Math.max(0, Math.min(1, ped.hp / Math.max(1, ped.maxHp)));
      ctx.save();
      ctx.translate(ped.x, ped.y - 28);
      ctx.fillStyle = 'rgba(10, 12, 16, 0.9)';
      ctx.fillRect(-bw / 2 - 2, -6, bw + 4, 9);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-bw / 2, -4, bw * pct, 5);
      ctx.fillStyle = '#FDE68A';
      ctx.font = '800 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DON VINNIE · VILLAIN', 0, -10);
      ctx.restore();
    } else {
      if (ped.role === 'villain') {
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ped.x, ped.y, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FCA5A5';
        ctx.font = '800 10px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('VILLAIN', ped.x, ped.y - 17);
        ctx.restore();
      }
      drawCharacterSprite(
        ctx,
        ped.x,
        ped.y,
        ped.angle,
        ped.shirtColor,
        ped.hairColor,
        ped.walkPhase,
        ped.role === 'villain',
        false
      );
    }
  }

  // 10. Vehicles (NPCs + Police + Player Car) & On-Foot Characters (Player + Accompanying Side Character)
  for (const car of cars) {
    if (car.x < viewMinX || car.x > viewMaxX || car.y < viewMinY || car.y > viewMaxY) continue;
    drawCar(ctx, car, time, false);
  }
  if (!state.onFoot.active) {
    drawCar(ctx, player, time, state.nitroActive);
  } else {
    if (state.sideCompanion.following) {
      ctx.save();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.sideCompanion.x, state.sideCompanion.y, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#A7F3D0';
      ctx.font = '800 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${state.sideCompanion.name.split(' ')[0].toUpperCase()} · ALLY`,
        state.sideCompanion.x,
        state.sideCompanion.y - 17
      );
      ctx.restore();
      drawCharacterSprite(
        ctx,
        state.sideCompanion.x,
        state.sideCompanion.y,
        state.sideCompanion.angle,
        state.sideCompanion.shirtColor,
        state.sideCompanion.hairColor,
        state.sideCompanion.walkCycle,
        false,
        false
      );
    }

    drawCharacterSprite(
      ctx,
      state.onFoot.x,
      state.onFoot.y,
      state.onFoot.angle,
      state.onFoot.shirtColor,
      state.onFoot.hairColor,
      state.onFoot.walkCycle,
      state.onFoot.ammo > 0,
      state.onFoot.muzzleFlashTimer > 0,
      state.onFoot.punchTimer > 0 ? Math.min(1, state.onFoot.punchTimer / 0.2) : 0
    );
  }

  // 10b. Bullets
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 2.5;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
    ctx.stroke();
  }

  // 11. Particles (tire smoke, sparks, flames, water spray)
  for (const pt of state.particles) {
    if (pt.x < viewMinX || pt.x > viewMaxX || pt.y < viewMinY || pt.y > viewMaxY) continue;
    const progress = 1 - pt.life / pt.maxLife;
    const radius = pt.size + (pt.maxSize - pt.size) * progress;
    ctx.globalAlpha = Math.max(0, pt.alpha * (1 - progress));
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 12. GTA-1 Signature 2.5D Extruded Buildings (sorted by distance from camera so closer tops overlap nicely)
  const visibleBuildings: Building[] = [];
  for (const b of map.buildings) {
    if (
      b.x + b.w < viewMinX ||
      b.x > viewMaxX ||
      b.y + b.h < viewMinY ||
      b.y > viewMaxY
    ) {
      continue;
    }
    visibleBuildings.push(b);
  }
  visibleBuildings.sort((a, b) => {
    const da = Math.hypot(a.x + a.w / 2 - camX, a.y + a.h / 2 - camY);
    const db = Math.hypot(b.x + b.w / 2 - camX, b.y + b.h / 2 - camY);
    return db - da;
  });

  for (const b of visibleBuildings) {
    drawBuilding25D(ctx, b, camX, camY);
  }

  // 13. Player HUD World-Space Indicators (Objective Compass & Busting Ring)
  const px = state.onFoot.active ? state.onFoot.x : player.x;
  const py = state.onFoot.active ? state.onFoot.y : player.y;

  const compassTarget =
    state.mode === 'BLITZ_RACE' && state.activeCheckpoint
      ? { x: state.activeCheckpoint.x, y: state.activeCheckpoint.y, color: '#F59E0B' }
      : state.missionTarget
        ? {
            x: state.missionTarget.x,
            y: state.missionTarget.y,
            color:
              state.missionTarget.kind === 'extraction'
                ? '#10B981'
                : state.missionTarget.kind === 'boss' || state.missionTarget.kind === 'villain'
                  ? '#EF4444'
                  : '#F59E0B',
          }
        : state.showMissionHub && !state.sideCompanion.following
          ? { x: map.missionHub.x, y: map.missionHub.y, color: '#10B981' }
          : null;

  if (compassTarget) {
    const dx = compassTarget.x - px;
    const dy = compassTarget.y - py;
    const dist = Math.hypot(dx, dy);
    if (dist > 95) {
      const ang = Math.atan2(dy, dx);
      const orbit = state.onFoot.active ? 34 : 52;
      const ax = px + Math.cos(ang) * orbit;
      const ay = py + Math.sin(ang) * orbit;

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = compassTarget.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-7, -7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  if (state.bustProgress > 0.05) {
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(
      px,
      py,
      44,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.min(1, state.bustProgress)
    );
    ctx.stroke();
    ctx.restore();
  }

  // 14. Floating World Events ($+250, NITRO, HEAT CLEARED, etc.)
  for (const ev of state.floatingEvents) {
    const t = 1 - ev.life / ev.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.font = '800 18px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#090B0E';
    ctx.strokeText(ev.text, ev.x, ev.y - t * 34);
    ctx.fillStyle = ev.color;
    ctx.fillText(ev.text, ev.x, ev.y - t * 34);
    ctx.restore();
  }

  ctx.restore();
}

function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  cp: Checkpoint,
  time: number,
  primaryHex = '#F59E0B',
  innerHex = '#FDE68A'
): void {
  const pulse = 0.88 + Math.sin(time * 6) * 0.12;
  ctx.save();
  ctx.translate(cp.x, cp.y);

  // Outer glow ring
  const grad = ctx.createRadialGradient(0, 0, cp.radius * 0.25, 0, 0, cp.radius * 1.15);
  grad.addColorStop(0, `${primaryHex}55`);
  grad.addColorStop(0.7, `${primaryHex}22`);
  grad.addColorStop(1, `${primaryHex}00`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, cp.radius * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Rotating dashed outer boundary
  ctx.rotate(time * 1.4);
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, cp.radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner solid ring
  ctx.strokeStyle = innerHex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, cp.radius * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPickup(ctx: CanvasRenderingContext2D, pk: Pickup, time: number): void {
  const bob = Math.sin(time * 4 + pk.x) * 2.5;
  ctx.save();
  ctx.translate(pk.x, pk.y + bob);

  const colorMap: Record<Pickup['kind'], string> = {
    nitro: '#38BDF8',
    repair: '#10B981',
    bribe: '#F59E0B',
    cash: '#22C55E',
  };
  const labelMap: Record<Pickup['kind'], string> = {
    nitro: 'N2O',
    repair: 'FIX',
    bribe: '-★',
    cash: '$',
  };

  const c = colorMap[pk.kind];

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = c;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = c;
  ctx.font = '800 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelMap[pk.kind], 0, 1);

  ctx.restore();
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  car: CarEntity,
  time: number,
  nitroActive: boolean
): void {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  const hl = car.length / 2;
  const hw = car.width / 2;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRect(ctx, -hl + 3, -hw + 4, car.length, car.width, 5);
  ctx.fill();

  // Headlight beams when moving or player
  if (!car.wrecked && (car.role === 'player' || car.role.startsWith('cop'))) {
    const beamGrad = ctx.createLinearGradient(hl, 0, hl + 95, 0);
    beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
    beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(hl - 2, -hw + 2);
    ctx.lineTo(hl + 95, -hw - 20);
    ctx.lineTo(hl + 95, hw + 20);
    ctx.lineTo(hl - 2, hw - 2);
    ctx.closePath();
    ctx.fill();
  }

  // Nitro exhaust flame
  if (nitroActive && !car.wrecked) {
    const flameLen = 14 + Math.random() * 14;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(-hl, -5);
    ctx.lineTo(-hl - flameLen, 0);
    ctx.lineTo(-hl, 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(-hl, -2.5);
    ctx.lineTo(-hl - flameLen * 0.55, 0);
    ctx.lineTo(-hl, 2.5);
    ctx.closePath();
    ctx.fill();
  }

  // Tires (subtle corner nubs)
  ctx.fillStyle = '#090B0E';
  ctx.fillRect(hl - 13, -hw - 2, 10, 3);
  ctx.fillRect(hl - 13, hw - 1, 10, 3);
  ctx.fillRect(-hl + 4, -hw - 2, 10, 3);
  ctx.fillRect(-hl + 4, hw - 1, 10, 3);

  // Main chassis
  ctx.fillStyle = car.wrecked ? '#27272A' : car.color;
  roundRect(ctx, -hl, -hw, car.length, car.width, 5);
  ctx.fill();

  // Police two-tone white doors/roof
  if (!car.wrecked && (car.role === 'cop_patrol' || car.role === 'cop_interceptor')) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-hl * 0.35, -hw + 1.5, car.length * 0.42, car.width - 3);
  } else if (!car.wrecked && car.role === 'cop_enforcer') {
    // Armored SWAT van roof plating
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-hl + 6, -hw + 3, car.length - 16, car.width - 6);
  }

  // Racing stripe
  if (!car.wrecked && car.stripeColor) {
    ctx.fillStyle = car.stripeColor;
    ctx.fillRect(-hl + 3, -2.5, car.length - 6, 5);
  }

  // Windshield & rear window
  ctx.fillStyle = car.wrecked ? '#18181B' : '#0F172A';
  roundRect(ctx, hl * 0.14, -hw + 3, car.length * 0.2, car.width - 6, 2);
  ctx.fill();
  roundRect(ctx, -hl * 0.52, -hw + 3.5, car.length * 0.15, car.width - 7, 2);
  ctx.fill();

  // Taxi sign
  if (car.isTaxi && !car.wrecked) {
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-4, -5, 8, 10);
  }

  // Police flashing siren lightbar
  if (!car.wrecked && car.role.startsWith('cop')) {
    const phase = Math.floor((time * 10 + (car.sirenPhase ?? 0)) % 2);
    const leftColor = phase === 0 ? '#EF4444' : '#3B82F6';
    const rightColor = phase === 0 ? '#3B82F6' : '#EF4444';

    ctx.fillStyle = leftColor;
    ctx.fillRect(-3, -hw + 2, 6, hw - 2);
    ctx.fillStyle = rightColor;
    ctx.fillRect(-3, 0, 6, hw - 2);

    // Subtle ground siren glow
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = phase === 0 ? '#EF4444' : '#3B82F6';
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Brake lights
  if (!car.wrecked && car.braking) {
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-hl - 1, -hw + 2, 3, 5);
    ctx.fillRect(-hl - 1, hw - 7, 3, 5);
  }

  // Chassis crisp outline
  ctx.strokeStyle =
    car.role === 'player'
      ? 'rgba(255,255,255,0.45)'
      : 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, -hl, -hw, car.length, car.width, 5);
  ctx.stroke();

  ctx.restore();
}

function drawBuilding25D(
  ctx: CanvasRenderingContext2D,
  b: Building,
  camX: number,
  camY: number
): void {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;

  const dx = cx - camX;
  const dy = cy - camY;

  // Clamp offset so edge buildings never stretch awkwardly
  const ox = Math.max(-68, Math.min(68, dx * b.height));
  const oy = Math.max(-68, Math.min(68, dy * b.height));

  const rx = b.x + ox;
  const ry = b.y + oy;

  // Base footprint shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(b.x + 8, b.y + 8, b.w, b.h);

  // Extruded walls (draw only faces facing the camera for clean 2.5D depth)
  ctx.fillStyle = b.wallColor;
  ctx.strokeStyle = '#0F1218';
  ctx.lineWidth = 1;

  // Top face if roof shifted down (oy > 0)
  if (oy > 0) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x + b.w, b.y);
    ctx.lineTo(rx + b.w, ry);
    ctx.lineTo(rx, ry);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Bottom face if roof shifted up (oy < 0)
  if (oy < 0) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + b.h);
    ctx.lineTo(b.x + b.w, b.y + b.h);
    ctx.lineTo(rx + b.w, ry + b.h);
    ctx.lineTo(rx, ry + b.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Left face if roof shifted right (ox > 0)
  if (ox > 0) {
    ctx.fillStyle = shadeColor(b.wallColor, -12);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x, b.y + b.h);
    ctx.lineTo(rx, ry + b.h);
    ctx.lineTo(rx, ry);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Right face if roof shifted left (ox < 0)
  if (ox < 0) {
    ctx.fillStyle = shadeColor(b.wallColor, -12);
    ctx.beginPath();
    ctx.moveTo(b.x + b.w, b.y);
    ctx.lineTo(b.x + b.w, b.y + b.h);
    ctx.lineTo(rx + b.w, ry + b.h);
    ctx.lineTo(rx + b.w, ry);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Rooftop slab
  ctx.fillStyle = b.roofColor;
  ctx.fillRect(rx, ry, b.w, b.h);

  // Parapet border
  ctx.strokeStyle = b.trimColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(rx + 1.5, ry + 1.5, b.w - 3, b.h - 3);

  // Rooftop details
  if (b.roofType === 'ac') {
    ctx.fillStyle = '#1E232B';
    ctx.fillRect(rx + 16, ry + 16, 28, 22);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx + 16, ry + 16, 28, 22);
  } else if (b.roofType === 'helipad') {
    const hcx = rx + b.w / 2;
    const hcy = ry + b.h / 2;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(hcx, hcy, Math.min(b.w, b.h) * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
    ctx.font = '800 18px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', hcx, hcy + 1);
  } else if (b.roofType === 'skylight') {
    ctx.fillStyle = '#1E3A5F';
    ctx.fillRect(rx + b.w * 0.25, ry + b.h * 0.25, b.w * 0.5, b.h * 0.5);
    ctx.strokeStyle = '#38BDF8';
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx + b.w * 0.25, ry + b.h * 0.25, b.w * 0.5, b.h * 0.5);
    ctx.globalAlpha = 1;
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shadeColor(hex: string, delta: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + delta));
  const b = Math.max(0, Math.min(255, (num & 0x0000ff) + delta));
  return `rgb(${r}, ${g}, ${b})`;
}

function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  shirtColor: string,
  hairColor: string,
  walkPhase: number,
  hasGun: boolean,
  muzzleFlash: boolean,
  punchProgress = 0
): void {
  const stride = Math.sin(walkPhase) * 4.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 9, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated feet
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(stride, -4.5, 3.2, 0, Math.PI * 2);
  ctx.arc(-stride, 4.5, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Arms / shoulders
  ctx.fillStyle = shirtColor;
  roundRect(ctx, -5, -8, 10, 16, 4);
  ctx.fill();

  // Punching fist thrust & strike arc
  if (punchProgress > 0) {
    const reach = Math.sin(punchProgress * Math.PI) * 12;
    ctx.fillStyle = '#E0B99B';
    ctx.fillRect(3, -5.5, 7 + reach, 3.4);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(11 + reach, -3.8, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(4, 0, 15 + reach * 0.4, -0.7, 0.45);
    ctx.stroke();
  } else if (hasGun) {
    // Extended arm & pistol when armed
    ctx.fillStyle = '#D6B49A';
    ctx.fillRect(3, 2, 7, 3);
    ctx.fillStyle = '#334155';
    ctx.fillRect(8, 2, 6, 2.5);
    if (muzzleFlash) {
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(16, 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Head & hair
  ctx.fillStyle = '#E0B99B';
  ctx.beginPath();
  ctx.arc(1, 0, 5.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.arc(-0.5, 0, 5.0, Math.PI * 0.45, Math.PI * 1.55);
  ctx.fill();

  ctx.restore();
}
