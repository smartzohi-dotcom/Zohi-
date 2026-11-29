import { Maximize2, Minimize2 } from 'lucide-react';
import {
  CHARACTERS,
  PLAYABLE_CHARACTERS,
  PlayableCharacterId,
} from '../game/characters';
import { GameMode, GameState, HudSnapshot, VEHICLE_SPECS, VehicleId } from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';

interface MenuOverlaysProps {
  gameState: GameState;
  mode: GameMode;
  vehicleId: VehicleId;
  characterId: PlayableCharacterId;
  bestCash: number;
  bestBlitzTime: number | null;
  lastHud: HudSnapshot | null;
  isFullscreen: boolean;
  onSelectMode: (mode: GameMode) => void;
  onSelectVehicle: (id: VehicleId) => void;
  onSelectCharacter: (id: PlayableCharacterId) => void;
  onToggleFullscreen: () => void;
  onStartGame: () => void;
  onResumeGame: () => void;
  onRestartGame: () => void;
  onReturnToMenu: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${ms}`;
}

export function MenuOverlays({
  gameState,
  mode,
  vehicleId,
  characterId,
  bestCash,
  bestBlitzTime,
  lastHud,
  isFullscreen,
  onSelectMode,
  onSelectVehicle,
  onSelectCharacter,
  onToggleFullscreen,
  onStartGame,
  onResumeGame,
  onRestartGame,
  onReturnToMenu,
}: MenuOverlaysProps) {
  if (gameState === 'PLAYING') return null;

  if (gameState === 'TITLE_MENU') {
    const vehicles = Object.values(VEHICLE_SPECS);
    const vinnie = CHARACTERS.vinnie;

    return (
      <div className="fixed inset-0 z-30 flex items-start sm:items-center justify-center bg-[#090B0F]/80 p-3 sm:p-6 backdrop-blur-[2px] overflow-y-auto">
        <div className="w-full max-w-5xl rounded-lg border border-white/15 bg-[#10131A]/95 p-5 sm:p-7 shadow-2xl my-auto">
          {/* Header */}
          <div className="flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-4">
              <img
                src="/assets/aistudio/file_000000001bb482118c632c0da72a68c0_6b4b44dd.png"
                alt="Neon Runner 1 Logo"
                className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl object-cover shadow-lg ring-1 ring-cyan-400/40"
              />
              <div>
                <div className="text-xs font-semibold tracking-widest text-amber-400">
                  TOP-DOWN STREET PURSUIT
                </div>
                <h1 className="mt-1 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
                  Neon Runner 1
                </h1>
                <p className="mt-1 max-w-xl text-sm text-slate-300">
                  Pick your runner, outrun city patrol cruisers, and wipe out Vinnie’s syndicate crew on foot or behind the wheel.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              {(bestCash > 0 || bestBlitzTime !== null) && (
                <div className="flex items-center gap-4 text-xs text-slate-300">
                  {bestCash > 0 && (
                    <div>
                      <div className="text-slate-400">Best Cash</div>
                      <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                        ${bestCash.toLocaleString()}
                      </div>
                    </div>
                  )}
                  {bestBlitzTime !== null && (
                    <div>
                      <div className="text-slate-400">Best Blitz</div>
                      <div className="font-mono text-base font-bold text-amber-400 tabular-nums">
                        {formatTime(bestBlitzTime)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-white/15 bg-[#151922] px-3.5 text-xs font-semibold text-slate-200 hover:border-amber-400/60 hover:text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
              </button>
            </div>
          </div>

          {/* Choose Character (5 Runners) */}
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold tracking-wider text-slate-400">
                Choose Character (5 Runners)
              </div>
              <div className="text-[11px] font-medium text-red-400">
                Target: {vinnie.name} — Villains cannot kill you, you can kill them
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {PLAYABLE_CHARACTERS.map((char) => {
                const selected = characterId === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onSelectCharacter(char.id)}
                    className={`flex flex-col justify-between rounded-md border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      selected
                        ? 'border-amber-400 bg-amber-500/12 text-white shadow-md'
                        : 'border-white/10 bg-[#141821] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <CharacterAvatar
                          src={char.portraitUrl}
                          alt={char.name}
                          initials={char.name.slice(0, 2).toUpperCase()}
                          sizeClass="h-12 w-12"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-base font-bold leading-tight text-white truncate">
                            {char.name}
                          </div>
                          <div className="text-[11px] font-medium text-amber-400 truncate">
                            {char.title}
                          </div>
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] leading-snug text-slate-300">{char.perk}</p>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[10px] text-slate-400 tabular-nums">
                      <span>HP {char.maxHp}</span>
                      <span>RDS {char.startAmmo}</span>
                      <span>SPD {Math.round(char.speedMult * 100)}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode Selection */}
          <div className="mt-4">
            <div className="text-xs font-semibold tracking-wider text-slate-400">Select Mode</div>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => onSelectMode('SYNDICATE_CONTRACT')}
                className={`rounded-md border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  mode === 'SYNDICATE_CONTRACT'
                    ? 'border-amber-400 bg-amber-500/12 text-white'
                    : 'border-white/10 bg-[#151922] text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold tracking-wide">Syndicate Contract</span>
                  <span className="font-mono text-[11px] text-red-400">BOSS MISSION</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Team up with your side character, hunt down on-foot villains, and take out Don Vinnie.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onSelectMode('BLITZ_RACE')}
                className={`rounded-md border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  mode === 'BLITZ_RACE'
                    ? 'border-amber-400 bg-amber-500/12 text-white'
                    : 'border-white/10 bg-[#151922] text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold tracking-wide">Blitz Race</span>
                  <span className="font-mono text-[11px] text-amber-400">12 CHECKPOINTS</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Hit every street checkpoint across the city grid while police heat escalates up to 5 Stars.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onSelectMode('MOST_WANTED')}
                className={`rounded-md border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  mode === 'MOST_WANTED'
                    ? 'border-amber-400 bg-amber-500/12 text-white'
                    : 'border-white/10 bg-[#151922] text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold tracking-wide">Most Wanted</span>
                  <span className="font-mono text-[11px] text-red-400">ENDLESS CHASE</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Start hot with active pursuit. Wreck patrol units, hit Pay & Spray bays, and rack up cash.
                </p>
              </button>
            </div>
          </div>

          {/* Vehicle Selection */}
          <div className="mt-4">
            <div className="text-xs font-semibold tracking-wider text-slate-400">Select Vehicle</div>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {vehicles.map((v) => {
                const selected = vehicleId === v.id;
                const speedScore = Math.round((v.topSpeed / 780) * 100);
                const accelScore = Math.round((v.accel / 700) * 100);
                const armorScore = Math.round((v.maxHp / 150) * 100);

                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onSelectVehicle(v.id)}
                    className={`flex flex-col justify-between rounded-md border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      selected
                        ? 'border-amber-400 bg-amber-500/10'
                        : 'border-white/10 bg-[#151922] hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-lg font-bold text-white">{v.name}</span>
                        <span className="text-xs text-slate-400">{v.classLabel}</span>
                      </div>

                      {/* Top-down SVG car silhouette */}
                      <div className="my-2 flex h-10 items-center justify-center rounded bg-[#0D1016] border border-white/5">
                        <svg width="68" height="28" viewBox="0 0 72 32" aria-hidden="true">
                          <rect x="8" y="4" width="56" height="24" rx="5" fill={v.primaryColor} />
                          <rect x="12" y="13.5" width="48" height="5" fill={v.stripeColor} />
                          <rect x="40" y="7" width="11" height="18" rx="2" fill="#0F172A" />
                          <rect x="18" y="7.5" width="8" height="17" rx="1.5" fill="#0F172A" />
                        </svg>
                      </div>

                      <p className="text-xs text-slate-400">{v.summary}</p>
                    </div>

                    <div className="mt-2.5 space-y-1 text-[11px] text-slate-300">
                      <StatRow label="Speed" value={speedScore} />
                      <StatRow label="Accel" value={accelScore} />
                      <StatRow label="Armor" value={armorScore} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controls & OK Launch CTA */}
          <div className="mt-5 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <span>WASD / Joystick to Move</span>
              <span aria-hidden="true">·</span>
              <span>F Exit / Enter Car</span>
              <span aria-hidden="true">·</span>
              <span>Q Punch · Click Fire</span>
              <span aria-hidden="true">·</span>
              <span>Space Drift · Shift N2O</span>
            </div>

            <button
              type="button"
              onClick={onStartGame}
              aria-label="OK — Start Neon Runner 1"
              className="w-full sm:w-auto min-w-[140px] rounded-md bg-amber-500 px-10 py-3 font-display text-xl font-extrabold tracking-wider text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'PAUSED') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#090B0F]/75 p-4 backdrop-blur-xs">
        <div className="w-full max-w-sm rounded-lg border border-white/15 bg-[#10131A] p-6 shadow-2xl">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/aistudio/file_000000001bb482118c632c0da72a68c0_6b4b44dd.png"
              alt="Neon Runner 1 Logo"
              className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-cyan-400/35"
            />
            <div>
              <h2 className="font-display text-3xl font-extrabold leading-none text-white">
                Game Paused
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Catch your breath before hitting the avenue.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResumeGame}
              className="w-full rounded-md bg-amber-500 py-2.5 px-4 font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestartGame}
              className="w-full rounded-md border border-white/15 bg-[#161B24] py-2.5 px-4 font-medium text-slate-200 hover:bg-slate-800 transition-colors"
            >
              Restart Run
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="w-full rounded-md border border-white/10 py-2.5 px-4 font-medium text-slate-400 hover:text-white transition-colors"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // GAME_OVER or VICTORY
  const reason = lastHud?.endReason;
  const isVictory = gameState === 'VICTORY' || reason === 'FINISHED';
  const headline = isVictory
    ? mode === 'SYNDICATE_CONTRACT'
      ? 'Syndicate Broken'
      : 'Circuit Cleared'
    : reason === 'BUSTED'
      ? 'Busted by Police'
      : 'Vehicle Wrecked';
  const subline = isVictory
    ? mode === 'SYNDICATE_CONTRACT'
      ? 'Don Vinnie is down on foot and your partner cleared the extraction payout.'
      : 'You cleared every checkpoint and outran the Liberty patrol grid.'
    : reason === 'BUSTED'
      ? 'Cruisers boxed you in at low speed. Keep moving next run.'
      : 'Your chassis took fatal impact damage. Watch for Pay & Spray bays.';
  const endSpeaker = isVictory ? CHARACTERS.mina : CHARACTERS.vinnie;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#090B0F]/82 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-lg border border-white/15 bg-[#10131A] p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center gap-3.5">
          <CharacterAvatar
            src={endSpeaker.portraitUrl}
            alt={endSpeaker.name}
            initials={endSpeaker.name.slice(0, 2).toUpperCase()}
            sizeClass="h-16 w-16"
          />
          <div>
            <div
              className={`text-xs font-bold tracking-widest ${
                isVictory ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {isVictory ? 'MISSION COMPLETE' : 'PURSUIT ENDED'}
            </div>
            <h2 className="mt-0.5 font-display text-4xl font-extrabold leading-none text-white">
              {headline}
            </h2>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-300">{subline}</p>

        {lastHud && (
          <div className="mt-6 grid grid-cols-2 gap-3 border-y border-white/10 py-4">
            <div>
              <div className="text-xs text-slate-400">Cash Earned</div>
              <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                ${lastHud.cash.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Elapsed Time</div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums">
                {formatTime(lastHud.elapsedSeconds)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Peak Wanted Heat</div>
              <div className="font-mono text-lg font-bold text-amber-400 tabular-nums">
                {lastHud.maxHeatReached}/5 ★
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Cops Wrecked</div>
              <div className="font-mono text-lg font-bold text-slate-100 tabular-nums">
                {lastHud.copsWrecked}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onRestartGame}
            className="flex-1 rounded-md bg-amber-500 py-2.5 px-4 font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onReturnToMenu}
            className="rounded-md border border-white/15 bg-[#161B24] py-2.5 px-5 font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-10 text-slate-400">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
        <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, value)}%` }} />
      </div>
    </div>
  );
}
