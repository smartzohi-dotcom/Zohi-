import { Maximize2, Minimize2, Pause, Radio, Star, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react';
import { GameMode, HudSnapshot, InputState, MinimapData } from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';
import { Minimap } from './Minimap';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHudProps {
  hud: HudSnapshot;
  mode: GameMode;
  minimap: MinimapData | null;
  muted: boolean;
  isFullscreen: boolean;
  showTouchControls: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onPause: () => void;
  onToggleTouch: () => void;
  onToggleVehicle: () => void;
  onInteract: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onTouchInput: (key: keyof InputState, active: boolean) => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${ms}`;
}

function formatCountdown(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GameHud({
  hud,
  mode,
  minimap,
  muted,
  isFullscreen,
  showTouchControls,
  onToggleMute,
  onToggleFullscreen,
  onZoomIn,
  onZoomOut,
  onPause,
  onToggleTouch,
  onToggleVehicle,
  onInteract,
  onJoystickMove,
  onTouchInput,
}: GameHudProps) {
  const activeHp = hud.onFoot ? hud.playerHp : hud.hp;
  const activeMaxHp = hud.onFoot ? hud.playerMaxHp : hud.maxHp;
  const hpPct = Math.max(0, Math.min(100, Math.round((activeHp / Math.max(1, activeMaxHp)) * 100)));
  const hpCritical = hpPct <= 30;
  const sideFirst = hud.sideCharacterName.split(' ')[0];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 lg:p-5">
      {/* TOP ZONE: 3-Column Grid (Left Telemetry | Dead-Center Heat & Radio | Right Controls) */}
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-[1fr_auto_1fr] lg:items-start">
        {/* Top Row on Mobile combines Left + Right; on lg+ sits in Left Column */}
        <div className="flex items-start justify-between gap-2 lg:contents">
          {/* Top-Left Area: Cash, Objective, Time */}
          <div className="pointer-events-auto inline-flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-md border border-white/12 bg-[#0C0E13]/90 px-3.5 py-2 shadow-lg backdrop-blur-[2px] lg:justify-self-start">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Cash</div>
              <div className="font-mono text-lg sm:text-xl font-bold leading-tight text-emerald-400 tabular-nums">
                ${hud.cash.toLocaleString()}
              </div>
            </div>

            <div className="h-6 w-px bg-white/10" aria-hidden="true" />

            {hud.activeMinaMission ? (
              (() => {
                const rem = hud.activeMinaMission.timeRemainingSeconds;
                const limit = Math.max(1, hud.activeMinaMission.timeLimitSeconds);
                const pct = Math.max(0, Math.min(100, Math.round((rem / limit) * 100)));
                const critical = rem <= 10;
                const warning = rem <= 25 && !critical;
                return (
                  <div className="min-w-[185px]">
                    <div className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-wider">
                      <span className="text-emerald-400">
                        {sideFirst} · {hud.activeMinaMission.areaName.split(' ')[0]} · +$
                        {hud.activeMinaMission.rewardCash.toLocaleString()}
                      </span>
                      <span
                        className={`font-mono text-xs font-extrabold tabular-nums ${
                          critical
                            ? 'text-red-400 animate-pulse'
                            : warning
                              ? 'text-amber-300'
                              : 'text-sky-300'
                        }`}
                      >
                        {formatCountdown(rem)}
                      </span>
                    </div>
                    <div className="font-mono text-xs sm:text-sm font-bold leading-tight text-amber-400 tabular-nums">
                      {hud.activeMinaMission.objectiveLabel} ({hud.activeMinaMission.progress}/
                      {hud.activeMinaMission.targetCount})
                    </div>
                    <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full transition-[width] duration-150 ${
                          critical ? 'bg-red-500' : warning ? 'bg-amber-400' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })()
            ) : mode === 'BLITZ_RACE' ? (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Checkpoints
                </div>
                <div className="font-mono text-lg sm:text-xl font-bold leading-tight text-amber-400 tabular-nums">
                  {hud.checkpointIndex}/{hud.totalCheckpoints}
                </div>
              </div>
            ) : mode === 'SYNDICATE_CONTRACT' ? (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {hud.currentAreaName}
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold leading-tight text-emerald-400">
                  {hud.sideFollowing ? `Talk to ${sideFirst} [E]` : `Meet ${sideFirst} (M) / Harbor (◆)`}
                </div>
              </div>
            ) : (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Cops Wrecked
                </div>
                <div className="font-mono text-lg sm:text-xl font-bold leading-tight text-amber-400 tabular-nums">
                  {hud.copsWrecked}
                </div>
              </div>
            )}

            <div className="h-6 w-px bg-white/10" aria-hidden="true" />

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Time</div>
              <div className="font-mono text-lg sm:text-xl font-bold leading-tight text-slate-100 tabular-nums">
                {formatTime(hud.elapsedSeconds)}
              </div>
            </div>
          </div>

          {/* Top-Right Area: Uniform Toolbar */}
          <div className="pointer-events-auto inline-flex items-center gap-1 rounded-md border border-white/12 bg-[#0C0E13]/90 p-1 shadow-lg backdrop-blur-[2px] lg:order-3 lg:justify-self-end">
            <button
              type="button"
              onClick={onToggleTouch}
              className="hidden sm:inline-flex h-8 items-center justify-center rounded px-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {showTouchControls ? 'Hide Stick' : 'Show Stick'}
            </button>
            <div className="hidden sm:block h-5 w-px bg-white/10" aria-hidden="true" />
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom out"
              title="Zoom Out (-)"
              className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-200 hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom in"
              title="Zoom In (+)"
              className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-200 hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-200 hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute' : 'Mute'}
              className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-200 hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <div className="h-5 w-px bg-white/10" aria-hidden="true" />
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="inline-flex h-8 items-center gap-1.5 rounded bg-slate-800/80 px-3 text-xs font-semibold text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>Pause</span>
            </button>
          </div>
        </div>

        {/* Top-Center Area: Wanted Stars + Boss Health + Police Radio + High Alerts */}
        <div className="flex flex-col items-center gap-1.5 lg:order-2 lg:justify-self-center">
          <div className="flex flex-col items-center gap-1 rounded-md border border-white/12 bg-[#0C0E13]/90 px-4 py-1.5 shadow-lg backdrop-blur-[2px]">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-slate-300">
                HEAT {hud.wantedStars}/5
              </span>
              <div className="flex items-center gap-1" aria-label={`Wanted level ${hud.wantedStars} of 5`}>
                {[1, 2, 3, 4, 5].map((starIdx) => {
                  const active = starIdx <= hud.wantedStars;
                  return (
                    <Star
                      key={starIdx}
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        active
                          ? 'fill-amber-400 text-amber-400 scale-110'
                          : 'fill-transparent text-slate-600'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
            <div className="h-1 w-32 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-amber-400 transition-[width] duration-150"
                style={{ width: `${Math.round(hud.heatProgress * 100)}%` }}
              />
            </div>
          </div>

          {hud.activeMinaMission && hud.bossHp > 0 && (
            <div className="w-64 rounded-md border border-red-500/45 bg-[#120B0E]/92 px-3.5 py-1.5 shadow-lg">
              <div className="flex items-center justify-between text-[11px] font-semibold text-red-300">
                <span>DON VINNIE · ON FOOT</span>
                <span className="font-mono tabular-nums">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-slate-900">
                <div
                  className="h-full bg-red-500 transition-[width] duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.radioTransmission && (
            <div
              className={`flex max-w-md items-center gap-2 rounded-md border px-3 py-1.5 shadow-lg transition-opacity duration-200 ${
                hud.radioTransmission.urgent
                  ? 'border-red-500/45 bg-[#120D11]/92 text-slate-100'
                  : 'border-white/12 bg-[#0C0E13]/92 text-slate-200'
              }`}
            >
              <Radio
                className={`h-3.5 w-3.5 shrink-0 ${
                  hud.radioTransmission.urgent ? 'text-red-400' : 'text-sky-400'
                }`}
              />
              <div className="text-xs leading-snug">
                <span className="font-mono font-bold text-amber-400">
                  {hud.radioTransmission.callsign}
                </span>
                <span className="mx-1.5 text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span>{hud.radioTransmission.text}</span>
              </div>
            </div>
          )}

          {hud.bustProgress > 0.05 && (
            <div className="rounded-md border border-red-500/60 bg-red-950/90 px-4 py-1.5 text-center shadow-xl">
              <div className="font-display text-sm sm:text-base font-extrabold tracking-wider text-red-200">
                BUSTING — ACCELERATE TO ESCAPE
              </div>
              <div className="mt-1 h-1.5 w-44 mx-auto overflow-hidden rounded-full bg-red-950">
                <div
                  className="h-full bg-red-400"
                  style={{ width: `${Math.round(hud.bustProgress * 100)}%` }}
                />
              </div>
            </div>
          )}

          {hud.bannerText && (
            <div className="rounded-md border border-amber-400/40 bg-[#0C0E13]/90 px-4 py-1 text-center shadow-lg">
              <span className="font-display text-base sm:text-lg font-bold tracking-wider text-amber-400">
                {hud.bannerText}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* CENTER PLAYFIELD LEFT UNOBSTRUCTED; BOTTOM ZONE HOLDS LOWER PROMPTS + CORNERS */}
      <div className="flex flex-col gap-2.5">
        {/* Lower-Center Contextual Action Prompts & Drift Score (above bottom panels) */}
        <div className="flex flex-col items-center gap-1.5">
          {hud.activeDriftPoints > 30 && (
            <div className="font-display text-base font-bold tracking-wide text-amber-300 drop-shadow">
              DRIFTING +{hud.activeDriftPoints}
            </div>
          )}

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            {hud.nearShopName && (
              <button
                type="button"
                onClick={onInteract}
                className="rounded-md border border-sky-400/60 bg-[#0C1726]/95 px-4 py-1.5 text-xs font-bold text-sky-200 shadow-lg hover:bg-sky-900/90 transition-colors"
              >
                [E] Enter {hud.nearShopName}
              </button>
            )}
            {hud.nearMissionHub && (
              <button
                type="button"
                onClick={onInteract}
                className="rounded-md border border-emerald-400/60 bg-[#0A1F18]/95 px-4 py-1.5 text-xs font-bold text-emerald-200 shadow-lg hover:bg-emerald-900/90 transition-colors"
              >
                [E] Talk to {sideFirst} (Mission)
              </button>
            )}
            {hud.onFoot && hud.nearVehiclePrompt && (
              <button
                type="button"
                onClick={onToggleVehicle}
                className="rounded-md border border-amber-400/60 bg-[#1B1508]/95 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-lg hover:bg-amber-900/90 transition-colors"
              >
                [F] Enter Car
              </button>
            )}
          </div>
        </div>

        {/* Bottom Corner Anchors: Left (Comms + Minimap), Center (Touch Controls), Right (Telemetry) */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          {/* Bottom-Left Area: Character Comms + Minimap */}
          <div className="flex flex-col items-start gap-2">
            {hud.commsMessage && (
              <div
                className={`flex max-w-[270px] items-center gap-2.5 rounded-md border p-2 shadow-xl backdrop-blur-[2px] ${
                  hud.commsMessage.tone === 'villain'
                    ? 'border-red-500/45 bg-[#130C0F]/95'
                    : hud.commsMessage.tone === 'player'
                      ? 'border-amber-400/40 bg-[#0C0E13]/95'
                      : 'border-emerald-500/35 bg-[#0C0E13]/95'
                }`}
              >
                <CharacterAvatar
                  src={hud.commsMessage.portraitUrl}
                  alt={hud.commsMessage.speakerName}
                  initials={hud.commsMessage.speakerName.slice(0, 2).toUpperCase()}
                  sizeClass="h-11 w-11"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span
                      className={
                        hud.commsMessage.tone === 'villain'
                          ? 'text-red-400'
                          : hud.commsMessage.tone === 'player'
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                      }
                    >
                      {hud.commsMessage.speakerName}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400 truncate">{hud.commsMessage.roleLabel}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-100">
                    {hud.commsMessage.text}
                  </p>
                </div>
              </div>
            )}

            <Minimap data={minimap} />
          </div>

          {/* Bottom-Center Area: Joystick & Action Buttons */}
          {showTouchControls && (
            <div className="pointer-events-auto flex items-end gap-3 sm:gap-5">
              <VirtualJoystick
                onChange={onJoystickMove}
                label={hud.onFoot ? 'Move' : 'Steer'}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleVehicle}
                  className="flex h-12 px-3 items-center justify-center rounded-md border border-white/20 bg-[#0C0E13]/88 text-xs font-bold text-slate-100 active:bg-slate-700"
                >
                  {hud.onFoot ? 'CAR' : 'EXIT'}
                </button>

                {hud.onFoot ? (
                  <>
                    <button
                      type="button"
                      onPointerDown={() => onTouchInput('nitro', true)}
                      onPointerUp={() => onTouchInput('nitro', false)}
                      onPointerLeave={() => onTouchInput('nitro', false)}
                      onPointerCancel={() => onTouchInput('nitro', false)}
                      className="flex h-12 px-3 items-center justify-center rounded-md border border-sky-400/40 bg-[#0C0E13]/88 text-xs font-bold text-sky-300 active:bg-sky-500 active:text-slate-950"
                    >
                      SPRINT
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => onTouchInput('attack', true)}
                      onPointerUp={() => onTouchInput('attack', false)}
                      onPointerLeave={() => onTouchInput('attack', false)}
                      onPointerCancel={() => onTouchInput('attack', false)}
                      className="flex h-12 px-3.5 items-center justify-center rounded-md border border-amber-400/50 bg-[#0C0E13]/88 text-xs font-bold text-amber-300 active:bg-amber-500 active:text-slate-950"
                    >
                      FIRE
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => onTouchInput('punch', true)}
                      onPointerUp={() => onTouchInput('punch', false)}
                      onPointerLeave={() => onTouchInput('punch', false)}
                      onPointerCancel={() => onTouchInput('punch', false)}
                      className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-red-400/80 bg-red-600/85 text-xs font-extrabold tracking-wide text-white shadow-lg active:scale-95 active:bg-red-500"
                    >
                      PUNCH
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onPointerDown={() => onTouchInput('handbrake', true)}
                      onPointerUp={() => onTouchInput('handbrake', false)}
                      onPointerLeave={() => onTouchInput('handbrake', false)}
                      onPointerCancel={() => onTouchInput('handbrake', false)}
                      className="flex h-12 px-3 items-center justify-center rounded-md border border-white/20 bg-[#0C0E13]/88 text-xs font-bold text-amber-400 active:bg-amber-500 active:text-slate-950"
                    >
                      DRIFT
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => onTouchInput('nitro', true)}
                      onPointerUp={() => onTouchInput('nitro', false)}
                      onPointerLeave={() => onTouchInput('nitro', false)}
                      onPointerCancel={() => onTouchInput('nitro', false)}
                      className="flex h-12 px-3 items-center justify-center rounded-md border border-sky-400/40 bg-[#0C0E13]/88 text-xs font-bold text-sky-300 active:bg-sky-500 active:text-slate-950"
                    >
                      N2O
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Bottom-Right Area: On-Foot / Driving Telemetry */}
          <div className="pointer-events-auto w-56 sm:w-60 rounded-md border border-white/12 bg-[#0C0E13]/90 p-3 shadow-lg backdrop-blur-[2px]">
            <div className="flex items-center justify-between gap-2">
              {hud.onFoot ? (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                    On Foot
                  </div>
                  <div className="font-mono text-2xl font-bold leading-tight text-white tabular-nums">
                    {hud.ammo} <span className="text-xs font-normal text-slate-400">RDS</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-bold leading-none text-white tabular-nums">
                    {hud.speedMph}
                  </span>
                  <span className="text-xs font-semibold tracking-wider text-slate-400">MPH</span>
                </div>
              )}

              <button
                type="button"
                onClick={onToggleVehicle}
                className="rounded border border-white/15 bg-slate-800/90 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 transition-colors"
              >
                {hud.onFoot ? '[F] Enter Car' : '[F] Exit Car'}
              </button>
            </div>

            <div className="mt-2.5 space-y-2">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-300">
                  <span>
                    {hud.onFoot ? `${hud.characterName.split(' ')[0]} HP` : 'Car Armor'}{' '}
                    {hpCritical ? '· LOW' : ''}
                  </span>
                  <span className="font-mono tabular-nums">
                    {activeHp}/{activeMaxHp}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-800">
                  <div
                    className={`h-full transition-[width] duration-150 ${
                      hpCritical ? 'bg-red-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>

              {!hud.onFoot && (
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-300">
                    <span>Nitro Boost {hud.turboLevel > 0 ? `· Lv.${hud.turboLevel}` : ''}</span>
                    <span className="font-mono tabular-nums">{hud.nitro}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-800">
                    <div
                      className="h-full bg-sky-400 transition-[width] duration-100"
                      style={{ width: `${hud.nitro}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-2 hidden sm:flex items-center justify-between text-[10px] text-slate-400">
              {hud.onFoot ? (
                <>
                  <span>WASD · Shift Sprint</span>
                  <span>Q Punch · Click Fire</span>
                </>
              ) : (
                <>
                  <span>WASD · F Exit Car</span>
                  <span>Space Drift · Shift N2O</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
