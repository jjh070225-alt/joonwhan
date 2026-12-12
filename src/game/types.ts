export type GameStatus = 'TITLE_MENU' | 'PLAYING' | 'VICTORY';

export type StageId = 1 | 2;

export type PlatformKind = 'ground' | 'normal' | 'moving' | 'crumbling' | 'summit';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  // Moving platform properties
  moveRangeX?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface PlatformRuntime extends PlatformDef {
  baseX: number;
  prevX: number;
  // Crumbling state
  crumbleState: 'idle' | 'shaking' | 'gone';
  crumbleTimer: number; // counts up from 0 to 1.0s while shaking, then respawn timer
}

export interface SpikeTrap {
  id: string;
  x: number;
  y: number; // bottom Y resting on platform top
  w: number;
  h: number;
}

export interface Checkpoint {
  id: string;
  x: number;
  y: number; // bottom Y resting on platform top
  heightMeters: number;
  label: string;
}

export interface GoalFlag {
  x: number;
  y: number; // bottom Y resting on summit platform
  w: number;
  h: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface FloatingNotice {
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface RainCloudDef {
  id: string;
  baseX: number;
  y: number;
  w: number;
  rainHeight: number;
  moveRangeX: number;
  moveSpeed: number;
  movePhase: number;
}

export interface BonfireDef {
  id: string;
  x: number; // center X
  y: number; // bottom Y resting on platform top
  w: number;
  h: number;
}

export interface BonfireRuntime extends BonfireDef {
  cooldownTimer: number;
}

export interface FallingHazard {
  id: number;
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  rot: number;
  vRot: number;
  state: 'warning' | 'falling';
  warningTimer: number;
}

export interface DokkaebiDef {
  id: string;
  x: number;
  y: number; // platform top Y
  w: number;
  h: number;
  minX: number;
  maxX: number;
  speed: number;
}

export interface DokkaebiRuntime extends DokkaebiDef {
  dir: 1 | -1;
  walkPhase: number;
}

export interface FlyingGhostDef {
  id: string;
  baseX: number;
  baseY: number;
  w: number;
  h: number;
  rangeX: number;
  rangeY: number;
  speedX: number;
  speedY: number;
  phase: number;
}

export interface FlyingGhostRuntime extends FlyingGhostDef {
  x: number;
  y: number;
  facing: 1 | -1;
}

export type CharacterId =
  | 'monkey'
  | 'hamster'
  | 'pig'
  | 'gorilla'
  | 'mouse'
  | 'cat'
  | 'dog';

export interface PlayerProfile {
  playerId: string;
  character: CharacterId;
  stage: StageId;
}

export interface BestRecord {
  bestHeight: number; // 0..100
  bestTimeMs: number | null; // fastest 100m clear time
}

export type StageBestRecords = Record<StageId, BestRecord>;

export interface HudSnapshot {
  stage: StageId;
  heightMeters: number;
  elapsedMs: number;
  chargeRatio: number;
  isCharging: boolean;
  isInRain: boolean;
  rainSoakSec: number;
  snowStack: number; // 0..1
  checkpointLabel: string;
  spikeHits: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
}
