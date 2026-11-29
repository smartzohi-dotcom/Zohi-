import { CHARACTERS, PlayableCharacterId } from '../game/characters';
import { MinaMissionDef } from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';

interface MissionBriefModalProps {
  mission: MinaMissionDef;
  missionsCompleted: number;
  characterId: PlayableCharacterId;
  sideCharacterId: 'mina' | 'nico';
  onAccept: (mission: MinaMissionDef) => void;
  onDecline: () => void;
}

export function MissionBriefModal({
  mission,
  missionsCompleted,
  characterId,
  sideCharacterId,
  onAccept,
  onDecline,
}: MissionBriefModalProps) {
  const sideChar = CHARACTERS[sideCharacterId];
  const playerChar = CHARACTERS[characterId];
  const sideFirst = sideChar.name.split(' ')[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090B0F]/80 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-xl rounded-lg border border-emerald-500/35 bg-[#10131A]/98 p-6 shadow-2xl">
        <div className="flex items-start gap-4 border-b border-white/10 pb-4">
          <CharacterAvatar
            src={sideChar.portraitUrl}
            alt={sideChar.name}
            initials={sideChar.name.slice(0, 2).toUpperCase()}
            sizeClass="h-16 w-16"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider">
              <span className="text-emerald-400">
                SIDE CHARACTER CONTRACT #{missionsCompleted + 1} · {sideChar.name.toUpperCase()}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  mission.areaId === 'harbor_east'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-400/35'
                    : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                }`}
              >
                {mission.areaName.toUpperCase()}
              </span>
            </div>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-white">{mission.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{mission.briefing}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-md border border-white/10 bg-[#151922] p-3.5">
          <CharacterAvatar
            src={playerChar.portraitUrl}
            alt={playerChar.name}
            initials={playerChar.name.slice(0, 2).toUpperCase()}
            sizeClass="h-11 w-11"
          />
          <div className="min-w-0 flex-1 text-xs text-slate-300">
            <span className="font-semibold text-amber-400">{playerChar.name}:</span>{' '}
            &ldquo;Stick with me, {sideFirst}. We’ll hunt them down on foot—no cars needed.&rdquo;
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 rounded-md border border-white/10 bg-[#141821] p-3.5 text-sm">
          <div>
            <div className="text-xs text-slate-400">Objective (On Foot)</div>
            <div className="font-semibold text-white">
              {mission.objectiveLabel} ({mission.targetCount})
            </div>
          </div>
          <div className="text-center">
            <div className="text-xs text-slate-400">Time Limit</div>
            <div className="font-mono text-lg font-bold text-amber-400 tabular-nums">
              {Math.floor(mission.timeLimitSeconds / 60)}:
              {String(mission.timeLimitSeconds % 60).padStart(2, '0')}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">Contract Payout</div>
            <div className="font-mono text-xl font-bold text-emerald-400 tabular-nums">
              +${mission.rewardCash.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onDecline}
            className="h-10 rounded-md border border-white/15 bg-slate-800 px-4 text-sm font-semibold text-slate-200 hover:bg-slate-700 transition-colors"
          >
            Later
          </button>
          <button
            type="button"
            onClick={() => onAccept(mission)}
            className="h-10 rounded-md bg-emerald-500 px-6 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
          >
            Accept & Roll Together
          </button>
        </div>
      </div>
    </div>
  );
}
