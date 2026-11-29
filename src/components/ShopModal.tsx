import { useState } from 'react';
import { CHARACTERS } from '../game/characters';
import { CharacterAvatar } from './CharacterAvatar';

interface ShopModalProps {
  shopName: string;
  cash: number;
  ammo: number;
  playerHp: number;
  playerMaxHp: number;
  turboLevel: number;
  characterName?: string;
  sideCharacterId?: 'mina' | 'nico';
  onBuy: (itemId: 'respray' | 'ammo' | 'vest' | 'turbo' | 'nitro') => {
    ok: boolean;
    message: string;
  };
  onClose: () => void;
}

const SHOP_ITEMS: {
  id: 'respray' | 'ammo' | 'vest' | 'turbo' | 'nitro';
  name: string;
  desc: string;
  price: number;
}[] = [
  {
    id: 'respray',
    name: 'Respray & Chassis Fix',
    desc: 'Restores full car armor and clears 2 Wanted Stars.',
    price: 250,
  },
  {
    id: 'ammo',
    name: '9mm Pistol Clip (+24)',
    desc: 'Adds 24 rounds for on-foot street combat.',
    price: 200,
  },
  {
    id: 'vest',
    name: 'Kevlar Street Vest',
    desc: 'Boosts on-foot health and capacity to 150 HP.',
    price: 350,
  },
  {
    id: 'turbo',
    name: 'Twin-Scroll Turbo',
    desc: 'Permanently increases top speed & acceleration by +12%.',
    price: 600,
  },
  {
    id: 'nitro',
    name: 'Nitrous Refill (100%)',
    desc: 'Tops off your N2O boost tank for escape bursts.',
    price: 150,
  },
];

export function ShopModal({
  shopName,
  cash,
  ammo,
  playerHp,
  playerMaxHp,
  turboLevel,
  characterName = 'Nico Mercer',
  sideCharacterId = 'mina',
  onBuy,
  onClose,
}: ShopModalProps) {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const sideChar = CHARACTERS[sideCharacterId];
  const playerFirst = characterName.split(' ')[0];
  const sideFirst = sideChar.name.split(' ')[0];

  const handlePurchase = (id: 'respray' | 'ammo' | 'vest' | 'turbo' | 'nitro') => {
    const res = onBuy(id);
    setFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#090B0F]/80 p-3 sm:p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-lg border border-sky-400/30 bg-[#10131A]/98 p-5 sm:p-6 shadow-2xl">
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3.5">
            <CharacterAvatar
              src={sideChar.portraitUrl}
              alt={sideChar.name}
              initials={sideChar.name.slice(0, 2).toUpperCase()}
              sizeClass="h-14 w-14"
            />
            <div>
              <div className="text-xs font-semibold tracking-wider text-sky-400">GARAGE & ARMORY</div>
              <h2 className="font-display text-2xl font-bold text-white">{shopName}</h2>
              <p className="text-xs text-slate-300">
                {sideFirst}: &ldquo;Spend smart, {playerFirst}—cash buys speed and firepower.&rdquo;
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-slate-400">Your Cash</div>
              <div
                className={`font-mono text-2xl font-bold tabular-nums ${
                  cash < 150 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                ${cash.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit shop"
              className="h-9 rounded-md border border-white/20 bg-slate-800 px-3.5 text-xs font-bold text-slate-100 hover:bg-slate-700 transition-colors"
            >
              Exit
            </button>
          </div>
        </div>

        <div className="shrink-0 mt-3 flex flex-wrap gap-4 text-xs text-slate-300">
          <span>
            On-Foot HP:{' '}
            <strong className="font-mono text-white tabular-nums">
              {playerHp}/{playerMaxHp}
            </strong>
          </span>
          <span>
            Pistol Ammo: <strong className="font-mono text-amber-400 tabular-nums">{ammo}</strong>
          </span>
          <span>
            Turbo Stage:{' '}
            <strong className="font-mono text-sky-400 tabular-nums">Lv.{turboLevel}</strong>
          </span>
        </div>

        {cash < 150 && (
          <div className="shrink-0 mt-3 rounded-md border border-red-500/40 bg-red-950/45 px-3.5 py-2 text-xs font-medium text-red-200">
            Not enough money — earn cash from missions or street takedowns to buy items.
          </div>
        )}

        {feedback && (
          <div
            className={`shrink-0 mt-3 rounded-md border px-3.5 py-2 text-xs font-medium ${
              feedback.ok
                ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                : 'border-red-500/40 bg-red-950/50 text-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="mt-4 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {SHOP_ITEMS.map((item) => {
            const canAfford = cash >= item.price;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-md border border-white/10 bg-[#151922] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="font-display text-base font-bold text-white">{item.name}</div>
                  <div className="text-xs text-slate-400">{item.desc}</div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handlePurchase(item.id)}
                  className={`shrink-0 rounded-md px-4 py-2 font-mono text-xs font-bold transition-colors whitespace-nowrap ${
                    canAfford
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'cursor-not-allowed border border-red-500/30 bg-slate-800/90 text-slate-400'
                  }`}
                >
                  {canAfford ? `Buy · $${item.price}` : `No Cash · $${item.price}`}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-4 shrink-0 flex justify-end border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-md border border-white/20 bg-slate-800 px-6 text-sm font-bold text-white hover:bg-slate-700 transition-colors"
          >
            Exit
          </button>
        </div>
      </div>
    </div>
  );
}
