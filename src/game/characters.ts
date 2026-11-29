export type PlayableCharacterId = 'nico' | 'mina' | 'kira' | 'dante' | 'ghost';
export type CharacterId = PlayableCharacterId | 'vinnie';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  nickname: string;
  roleLabel: string;
  alignment: 'Main Character' | 'Side Character' | 'Mission Villain';
  portraitUrl: string;
  accentClass: string;
  bio: string;
  briefingLine: string;
}

export interface PlayableCharacterSpec {
  id: PlayableCharacterId;
  name: string;
  title: string;
  perk: string;
  portraitUrl: string;
  shirtColor: string;
  hairColor: string;
  maxHp: number;
  startAmmo: number;
  speedMult: number;
  punchDamage: number;
  startTurbo: number;
  cashBonus: number;
}

export const PLAYABLE_CHARACTERS: PlayableCharacterSpec[] = [
  {
    id: 'nico',
    name: 'Nico Mercer',
    title: 'Getaway Wheelman',
    perk: 'Balanced handling & combat',
    portraitUrl: '/src/assets/images/char_main_driver_1795977312356.jpg',
    shirtColor: '#27272A',
    hairColor: '#0F172A',
    maxHp: 100,
    startAmmo: 18,
    speedMult: 1.0,
    punchDamage: 24,
    startTurbo: 0,
    cashBonus: 1.0,
  },
  {
    id: 'mina',
    name: 'Mina Vance',
    title: 'Garage Fixer',
    perk: 'Starts with Lv.1 Turbo boost',
    portraitUrl: '/src/assets/images/char_side_mechanic_1795977313744.jpg',
    shirtColor: '#4D7C0F',
    hairColor: '#1E293B',
    maxHp: 105,
    startAmmo: 20,
    speedMult: 1.05,
    punchDamage: 24,
    startTurbo: 1,
    cashBonus: 1.0,
  },
  {
    id: 'kira',
    name: 'Kira Sato',
    title: 'Neon Drift Racer',
    perk: '+18% Sprint & Reflex Speed',
    portraitUrl: '/src/assets/images/char_runner_kira_1795978512490.jpg',
    shirtColor: '#0891B2',
    hairColor: '#0F172A',
    maxHp: 105,
    startAmmo: 24,
    speedMult: 1.18,
    punchDamage: 26,
    startTurbo: 0,
    cashBonus: 1.05,
  },
  {
    id: 'dante',
    name: 'Dante Cruz',
    title: 'Street Brawler',
    perk: '140 HP & Heavy Knockout Punch',
    portraitUrl: '/src/assets/images/char_runner_dante_1795978513718.jpg',
    shirtColor: '#B91C1C',
    hairColor: '#1C1917',
    maxHp: 140,
    startAmmo: 14,
    speedMult: 0.98,
    punchDamage: 48,
    startTurbo: 0,
    cashBonus: 1.0,
  },
  {
    id: 'ghost',
    name: 'Ghost Reyes',
    title: 'Shadow Enforcer',
    perk: '36 Pistol Rounds & +25% Cash',
    portraitUrl: '/src/assets/images/char_runner_ghost_1795978513648.jpg',
    shirtColor: '#6D28D9',
    hairColor: '#09090B',
    maxHp: 110,
    startAmmo: 36,
    speedMult: 1.08,
    punchDamage: 28,
    startTurbo: 0,
    cashBonus: 1.25,
  },
];

export function getPlayableCharacter(id: PlayableCharacterId): PlayableCharacterSpec {
  return PLAYABLE_CHARACTERS.find((c) => c.id === id) ?? PLAYABLE_CHARACTERS[0];
}

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  nico: {
    id: 'nico',
    name: 'Nico Mercer',
    nickname: 'Slick',
    roleLabel: 'Getaway Wheelman',
    alignment: 'Main Character',
    portraitUrl: '/src/assets/images/char_main_driver_1795977312356.jpg',
    accentClass: 'text-amber-400',
    bio: 'Former circuit stunt driver burning through the avenues to settle the syndicate score.',
    briefingLine: 'Keep the tank full of nitro and the scanner open. Nobody catches me on the grid.',
  },
  mina: {
    id: 'mina',
    name: 'Mina Vance',
    nickname: 'Torque',
    roleLabel: 'Garage Fixer & Co-Pilot',
    alignment: 'Side Character',
    portraitUrl: '/src/assets/images/char_side_mechanic_1795977313744.jpg',
    accentClass: 'text-emerald-400',
    bio: 'Back-alley tuning genius running the garage network and dispatching street contracts.',
    briefingLine: 'I cracked Vinnie’s drop schedule. Grab the cash stashes, take out his thugs, and keep moving.',
  },
  kira: {
    id: 'kira',
    name: 'Kira Sato',
    nickname: 'Night Blaze',
    roleLabel: 'Neon Drift Racer',
    alignment: 'Main Character',
    portraitUrl: '/src/assets/images/char_runner_kira_1795978512490.jpg',
    accentClass: 'text-cyan-400',
    bio: 'Midnight expressway sprinter known for blistering footwork and razor-thin drifts.',
    briefingLine: 'Too quick for patrol, too sharp for Vinnie’s enforcers. Let’s light up the avenue.',
  },
  dante: {
    id: 'dante',
    name: 'Dante Cruz',
    nickname: 'Iron Jaw',
    roleLabel: 'Street Brawler',
    alignment: 'Main Character',
    portraitUrl: '/src/assets/images/char_runner_dante_1795978513718.jpg',
    accentClass: 'text-rose-400',
    bio: 'Heavyweight underground fighter who drops syndicate thugs and dents cruisers bare-handed.',
    briefingLine: 'Keep the gun holstered if you want—one clean punch puts Vinnie’s crew on the asphalt.',
  },
  ghost: {
    id: 'ghost',
    name: 'Ghost Reyes',
    nickname: 'Phantom',
    roleLabel: 'Shadow Enforcer',
    alignment: 'Main Character',
    portraitUrl: '/src/assets/images/char_runner_ghost_1795978513648.jpg',
    accentClass: 'text-violet-400',
    bio: 'Trench-coated street phantom packing extra clips and taking top cut on every takedown.',
    briefingLine: 'Loaded magazines and cold cash. Let Vinnie’s boys try—they can’t touch us.',
  },
  vinnie: {
    id: 'vinnie',
    name: 'Don Vinnie Bellini',
    nickname: 'The Cleaver',
    roleLabel: 'Syndicate Crime Boss',
    alignment: 'Mission Villain',
    portraitUrl: '/src/assets/images/char_villain_boss_1795977313589.jpg',
    accentClass: 'text-red-400',
    bio: 'Ruthless mob kingpin walking downtown on foot—his crew can’t kill you, so hunt them down.',
    briefingLine: 'My street crew is patrolling the sidewalks—you can’t take us all down.',
  },
};

export interface CommsMessage {
  id: number;
  speakerId: CharacterId;
  speakerName: string;
  roleLabel: string;
  text: string;
  portraitUrl: string;
  tone: 'player' | 'ally' | 'villain';
}
