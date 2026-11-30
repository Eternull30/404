// components/estate/watcher/watcher-types.ts
// Shared types and constants for THE WATCHER psychological horror experience

export type WatcherGamePhase =
  | 'LOADING'
  | 'READY'
  | 'EXPLORING'
  | 'PORTRAIT_SELECTED'
  | 'FALSE_VICTORY'
  | 'PORTRAIT_ANOMALY'
  | 'GHOST_EMERGENCE'
  | 'GHOST_APPROACH'
  | 'PLAYER_CAUGHT'
  | 'JUMPSCARE'
  | 'FINAL_DIALOGUE'
  | 'LEAVE_HOUSE'
  | 'HOMEPAGE';

export type GhostAIState =
  | 'Dormant'
  | 'Emerging'
  | 'Staring'
  | 'Approaching'
  | 'Lunging'
  | 'CaughtPlayer';

export type AnomalyBehavior = 'EYES_SHIFT_AWAY' | 'HEAD_TILT_AND_STARE';

export interface PortraitDefinition {
  id: string;
  index: number;
  name: string;
  role: string;
  wall: 'front-left' | 'front-right' | 'left' | 'right';
  position: [number, number, number];
  rotationY: number;
  normalSrc: string;
  hauntedSrc: string;
}

// Room dimensions: 8m wide (X: -4..+4), 10m long (Z: -5..+5), 3.2m high (Y: 0..3.2)
export const ROOM_BOUNDS = {
  halfWidth: 4.0,
  halfLength: 5.0,
  height: 3.2,
  playerRadius: 0.42,
  eyeHeight: 1.62,
} as const;

export const PORTRAIT_DEFINITIONS: PortraitDefinition[] = [
  {
    id: 'P01',
    index: 0,
    name: 'Lord Blackmere',
    role: 'Elderly Victorian gentleman',
    wall: 'front-left',
    position: [-1.85, 1.68, -4.92],
    rotationY: 0,
    normalSrc: '/estate/portraits/lord-blackmere.jpg',
    hauntedSrc: '/estate/portraits/lord-blackmere-haunted.jpg',
  },
  {
    id: 'P02',
    index: 1,
    name: 'Lady Ashworth',
    role: 'Pale woman wearing a black dress',
    wall: 'front-right',
    position: [1.85, 1.68, -4.92],
    rotationY: 0,
    normalSrc: '/estate/portraits/lady-ashworth.jpg',
    hauntedSrc: '/estate/portraits/lady-ashworth-haunted.jpg',
  },
  {
    id: 'P03',
    index: 2,
    name: 'Sister Carmilla',
    role: 'Pale bride with an unsettling stare',
    wall: 'left',
    position: [-3.92, 1.68, -0.35],
    rotationY: Math.PI / 2,
    normalSrc: '/estate/portraits/sister-carmilla.jpg',
    hauntedSrc: '/estate/portraits/sister-carmilla-haunted.jpg',
  },
  {
    id: 'P04',
    index: 3,
    name: 'Dr. Eldritch',
    role: 'Mysterious caretaker',
    wall: 'right',
    position: [3.92, 1.68, -0.35],
    rotationY: -Math.PI / 2,
    normalSrc: '/estate/portraits/dr-eldritch.jpg',
    hauntedSrc: '/estate/portraits/dr-eldritch-haunted.jpg',
  },
];

export const NOTICE_TEXT = `SOMETHING IN THIS ROOM IS WATCHING YOU.

Four portraits. Eight eyes.

One of them follows your every movement.

Find it. Look directly into its eyes.

It cannot hurt you.`;

export const WRONG_SELECTION_MESSAGES = [
  'Wrong face.',
  'Something is still watching you.',
  'Your eyes are betraying you.',
  'Not everything that looks dead is dead.',
  'Look closer. Only one follows you.',
];

export const FINAL_DIALOGUE_LINES = [
  'YOU REALLY THOUGHT YOU WERE WATCHING ME?',
  'I WAS WATCHING YOU.',
  'NOW...',
  'GET OUT OF MY HOUSE.',
] as const;

export interface InteractTarget {
  kind: 'portrait' | 'notice';
  portraitIndex?: number;
  label: string;
}
