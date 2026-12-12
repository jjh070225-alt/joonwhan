import {
  BonfireDef,
  Checkpoint,
  DokkaebiDef,
  FlyingGhostDef,
  GoalFlag,
  PlatformDef,
  RainCloudDef,
  SpikeTrap,
  StageId,
} from './types';

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 680;

export const WORLD_GROUND_Y = 3920;
export const SUMMIT_Y = 320;
export const TOTAL_CLIMB_PX = WORLD_GROUND_Y - SUMMIT_Y; // 3600px => 36px = 1m

export const PLAYER_WIDTH = 28;
export const PLAYER_HEIGHT = 34;

export const PHYSICS = {
  gravity: 1950,
  maxFallSpeed: 980,
  moveSpeed: 290,
  groundAccel: 2700,
  groundFriction: 2400,
  iceGroundAccel: 1050, // Slippery momentum on Ice Kingdom floors
  iceGroundFriction: 270, // Long icy glide when releasing movement
  airAccel: 1950,
  airDrag: 650,
  minJumpVel: 540, // ~74px height on quick tap
  maxJumpVel: 920, // ~217px height on full charge
  maxChargeSec: 0.5,
  coyoteSec: 0.11,
  crumbleDurationSec: 1.0,
  crumbleRespawnSec: 2.5,
  rainJumpMultiplier: 0.7,
  rainMaxChargeCap: 0.6,
  rainMoveMultiplier: 0.84,
  rainSoakSec: 1.6,
  snowAccumRate: 0.42, // Accumulates 0 -> 1.0 over ~2.4s under falling snow
  snowMaxJumpPenalty: 0.25, // Up to -25% jump velocity at 100% snow stack
  snowMaxChargePenalty: 0.28, // Up to -28% max charge cap at 100% snow stack
  snowMaxMovePenalty: 0.26, // Up to -26% horizontal speed at 100% snow stack
  bonfireRespawnSec: 6.0,
  hazardWarningSec: 0.85,
};

export function yToHeightMeters(bottomY: number): number {
  const raw = ((WORLD_GROUND_Y - bottomY) / TOTAL_CLIMB_PX) * 100;
  return Math.max(0, Math.min(100, raw));
}

export const GOAL_FLAG: GoalFlag = {
  x: 240,
  y: 320,
  w: 52,
  h: 72,
};

/**
 * STAGE 1: 하늘 모험 (기존 1단계 스테이지)
 */
export const LEVEL_PLATFORMS: PlatformDef[] = [
  // === 0m ~ 25m: 초록 들판 구간 ===
  { id: 'g-0', x: 0, y: 3920, w: 480, h: 80, kind: 'ground' },
  { id: 'p-1', x: 52, y: 3820, w: 120, h: 18, kind: 'normal' },
  { id: 'p-2', x: 240, y: 3730, w: 155, h: 18, kind: 'normal' },
  { id: 'p-3', x: 105, y: 3630, w: 115, h: 18, kind: 'normal' },
  { id: 'p-4', x: 225, y: 3525, w: 108, h: 18, kind: 'moving', moveRangeX: 95, moveSpeed: 1.4, movePhase: 0 },
  { id: 'p-5', x: 38, y: 3415, w: 195, h: 18, kind: 'normal' },
  { id: 'p-6', x: 275, y: 3320, w: 105, h: 18, kind: 'crumbling' },
  { id: 'p-7', x: 120, y: 3220, w: 115, h: 18, kind: 'normal' },
  { id: 'p-8', x: 265, y: 3120, w: 115, h: 18, kind: 'moving', moveRangeX: 75, moveSpeed: 1.6, movePhase: 1.2 },

  // === Checkpoint 1 at 25m (y = 3020) ===
  { id: 'cp-1-plat', x: 60, y: 3020, w: 165, h: 20, kind: 'normal' },

  // === 25m ~ 50m: 푸른 구름 구간 ===
  { id: 'p-9', x: 265, y: 2915, w: 105, h: 18, kind: 'crumbling' },
  { id: 'p-10', x: 155, y: 2805, w: 125, h: 18, kind: 'moving', moveRangeX: 115, moveSpeed: 1.85, movePhase: 0.4 },
  { id: 'p-11', x: 25, y: 2695, w: 145, h: 18, kind: 'normal' },
  { id: 'p-12', x: 235, y: 2600, w: 190, h: 18, kind: 'normal' },
  { id: 'p-13', x: 75, y: 2495, w: 100, h: 18, kind: 'crumbling' },
  { id: 'p-14', x: 215, y: 2390, w: 105, h: 18, kind: 'moving', moveRangeX: 105, moveSpeed: 2.0, movePhase: 2.1 },
  { id: 'p-15', x: 45, y: 2290, w: 110, h: 18, kind: 'crumbling' },
  { id: 'p-16', x: 215, y: 2210, w: 110, h: 18, kind: 'normal' },

  // === Checkpoint 2 at 50m (y = 2120) ===
  { id: 'cp-2-plat', x: 270, y: 2120, w: 165, h: 20, kind: 'normal' },

  // === 50m ~ 75m: 황금 노을 구간 ===
  { id: 'p-17', x: 115, y: 2015, w: 100, h: 18, kind: 'crumbling' },
  { id: 'p-18', x: 230, y: 1905, w: 102, h: 18, kind: 'moving', moveRangeX: 110, moveSpeed: 2.15, movePhase: 0.8 },
  { id: 'p-19', x: 35, y: 1800, w: 185, h: 18, kind: 'normal' },
  { id: 'p-20', x: 280, y: 1700, w: 100, h: 18, kind: 'crumbling' },
  { id: 'p-21', x: 145, y: 1590, w: 100, h: 18, kind: 'crumbling' },
  { id: 'p-22', x: 245, y: 1480, w: 100, h: 18, kind: 'moving', moveRangeX: 115, moveSpeed: 2.25, movePhase: 1.7 },
  { id: 'p-23', x: 42, y: 1375, w: 175, h: 18, kind: 'normal' },
  { id: 'p-24', x: 245, y: 1295, w: 155, h: 18, kind: 'normal' },

  // === Checkpoint 3 at 75m (y = 1220) ===
  { id: 'cp-3-plat', x: 55, y: 1220, w: 165, h: 20, kind: 'normal' },

  // === 75m ~ 100m: 별빛 정상 구간 ===
  { id: 'p-25', x: 245, y: 1115, w: 96, h: 18, kind: 'moving', moveRangeX: 110, moveSpeed: 2.35, movePhase: 0.2 },
  { id: 'p-26', x: 65, y: 1010, w: 95, h: 18, kind: 'crumbling' },
  { id: 'p-27', x: 215, y: 905, w: 195, h: 18, kind: 'normal' },
  { id: 'p-28', x: 45, y: 800, w: 95, h: 18, kind: 'crumbling' },
  { id: 'p-29', x: 220, y: 695, w: 96, h: 18, kind: 'moving', moveRangeX: 115, moveSpeed: 2.5, movePhase: 2.4 },
  { id: 'p-30', x: 65, y: 590, w: 95, h: 18, kind: 'crumbling' },
  { id: 'p-31', x: 235, y: 495, w: 110, h: 18, kind: 'moving', moveRangeX: 95, moveSpeed: 2.2, movePhase: 1.0 },
  { id: 'p-32', x: 85, y: 405, w: 155, h: 18, kind: 'normal' },

  // === Summit Goal Platform at 100m (y = 320) ===
  { id: 'summit-plat', x: 130, y: 320, w: 220, h: 24, kind: 'summit' },
];

export const LEVEL_SPIKES: SpikeTrap[] = [
  { id: 'sp-1', x: 118, y: 3415, w: 36, h: 16 },
  { id: 'sp-2', x: 312, y: 2600, w: 38, h: 16 },
  { id: 'sp-3', x: 108, y: 1800, w: 38, h: 16 },
  { id: 'sp-4', x: 112, y: 1375, w: 36, h: 16 },
  { id: 'sp-5', x: 294, y: 905, w: 40, h: 16 },
];

export const LEVEL_CHECKPOINTS: Checkpoint[] = [
  { id: 'cp-1', x: 102, y: 3020, heightMeters: 25, label: '25m 구름 입구' },
  { id: 'cp-2', x: 365, y: 2120, heightMeters: 50, label: '50m 하늘 쉼터' },
  { id: 'cp-3', x: 105, y: 1220, heightMeters: 75, label: '75m 별빛 능선' },
];

export const LEVEL_RAIN_CLOUDS: RainCloudDef[] = [
  {
    id: 'rc-0',
    baseX: 170,
    y: 3315,
    w: 120,
    rainHeight: 205,
    moveRangeX: 95,
    moveSpeed: 0.85,
    movePhase: 0.2,
  },
  {
    id: 'rc-1',
    baseX: 165,
    y: 2515,
    w: 120,
    rainHeight: 225,
    moveRangeX: 95,
    moveSpeed: 0.85,
    movePhase: 0.3,
  },
  {
    id: 'rc-2',
    baseX: 175,
    y: 1515,
    w: 126,
    rainHeight: 235,
    moveRangeX: 105,
    moveSpeed: 0.95,
    movePhase: 1.8,
  },
  {
    id: 'rc-3',
    baseX: 185,
    y: 725,
    w: 124,
    rainHeight: 230,
    moveRangeX: 100,
    moveSpeed: 1.05,
    movePhase: 0.9,
  },
];

export const LEVEL_DOKKAEBIS: DokkaebiDef[] = [
  { id: 'dk-1', x: 290, y: 3730, w: 28, h: 34, minX: 244, maxX: 391, speed: 68 },
  { id: 'dk-2', x: 75, y: 2695, w: 28, h: 34, minX: 29, maxX: 166, speed: 78 },
  { id: 'dk-3', x: 300, y: 1295, w: 28, h: 34, minX: 249, maxX: 396, speed: 88 },
  { id: 'dk-4', x: 145, y: 405, w: 28, h: 34, minX: 89, maxX: 236, speed: 96 },
];

export const LEVEL_GHOSTS: FlyingGhostDef[] = [
  // === Course 1 (0m ~ 25m) ===
  { id: 'gh-1', baseX: 240, baseY: 3580, w: 30, h: 36, rangeX: 160, rangeY: 26, speedX: 1.2, speedY: 2.2, phase: 0.2 },
  { id: 'gh-2', baseX: 240, baseY: 3255, w: 30, h: 36, rangeX: 165, rangeY: 28, speedX: 1.25, speedY: 2.3, phase: 1.4 },

  // === Course 2 (25m ~ 50m) ===
  { id: 'gh-3', baseX: 240, baseY: 2760, w: 30, h: 36, rangeX: 170, rangeY: 30, speedX: 1.35, speedY: 2.4, phase: 2.5 },
  { id: 'gh-4', baseX: 230, baseY: 2345, w: 30, h: 36, rangeX: 170, rangeY: 32, speedX: 1.42, speedY: 2.5, phase: 0.9 },

  // === Course 3 (50m ~ 75m) ===
  { id: 'gh-5', baseX: 240, baseY: 1860, w: 30, h: 36, rangeX: 175, rangeY: 32, speedX: 1.5, speedY: 2.65, phase: 1.1 },
  { id: 'gh-6', baseX: 235, baseY: 1450, w: 30, h: 36, rangeX: 175, rangeY: 34, speedX: 1.58, speedY: 2.75, phase: 2.4 },

  // === Course 4 (75m ~ 100m) ===
  { id: 'gh-7', baseX: 240, baseY: 960, w: 30, h: 36, rangeX: 175, rangeY: 32, speedX: 1.62, speedY: 2.85, phase: 2.1 },
  { id: 'gh-8', baseX: 240, baseY: 640, w: 30, h: 36, rangeX: 170, rangeY: 30, speedX: 1.68, speedY: 2.95, phase: 0.8 },
];

/**
 * STAGE 2: 얼음왕국 (미끄러운 얼음 바닥 + 눈 내리는 구름 + 모닥불 아이템)
 */
export const STAGE2_PLATFORMS: PlatformDef[] = [
  // === 0m ~ 25m: 빙하 성곽 구간 ===
  { id: 'i-g0', x: 0, y: 3920, w: 480, h: 80, kind: 'ground' },
  { id: 'i-p1', x: 255, y: 3825, w: 145, h: 18, kind: 'normal' },
  { id: 'i-p2', x: 72, y: 3730, w: 165, h: 18, kind: 'normal' },
  { id: 'i-p3', x: 265, y: 3630, w: 130, h: 18, kind: 'normal' },
  { id: 'i-p4', x: 145, y: 3530, w: 120, h: 18, kind: 'moving', moveRangeX: 90, moveSpeed: 1.35, movePhase: 0.3 },
  { id: 'i-p5', x: 45, y: 3425, w: 195, h: 18, kind: 'normal' },
  { id: 'i-p6', x: 265, y: 3325, w: 120, h: 18, kind: 'crumbling' },
  { id: 'i-p7', x: 95, y: 3225, w: 145, h: 18, kind: 'normal' }, // Bonfire 1
  { id: 'i-p8', x: 245, y: 3120, w: 125, h: 18, kind: 'moving', moveRangeX: 80, moveSpeed: 1.55, movePhase: 1.1 },

  // === Checkpoint 1 at 25m (y = 3020) ===
  { id: 'i-cp1', x: 55, y: 3020, w: 180, h: 20, kind: 'normal' }, // Bonfire 2

  // === 25m ~ 50m: 눈보라 빙벽 구간 ===
  { id: 'i-p9', x: 265, y: 2920, w: 120, h: 18, kind: 'crumbling' },
  { id: 'i-p10', x: 140, y: 2815, w: 130, h: 18, kind: 'moving', moveRangeX: 98, moveSpeed: 1.75, movePhase: 0.6 },
  { id: 'i-p11', x: 35, y: 2710, w: 165, h: 18, kind: 'normal' },
  { id: 'i-p12', x: 230, y: 2610, w: 200, h: 18, kind: 'normal' },
  { id: 'i-p13', x: 70, y: 2510, w: 120, h: 18, kind: 'crumbling' },
  { id: 'i-p14', x: 215, y: 2410, w: 125, h: 18, kind: 'moving', moveRangeX: 95, moveSpeed: 1.85, movePhase: 2.0 },
  { id: 'i-p15', x: 45, y: 2310, w: 140, h: 18, kind: 'normal' }, // Bonfire 3
  { id: 'i-p16', x: 215, y: 2215, w: 125, h: 18, kind: 'crumbling' },

  // === Checkpoint 2 at 50m (y = 2120) ===
  { id: 'i-cp2', x: 260, y: 2120, w: 185, h: 20, kind: 'normal' }, // Bonfire 4

  // === 50m ~ 75m: 얼음 수정 동굴 구간 ===
  { id: 'i-p17', x: 105, y: 2020, w: 115, h: 18, kind: 'crumbling' },
  { id: 'i-p18', x: 220, y: 1915, w: 120, h: 18, kind: 'moving', moveRangeX: 100, moveSpeed: 2.0, movePhase: 0.9 },
  { id: 'i-p19', x: 35, y: 1810, w: 195, h: 18, kind: 'normal' },
  { id: 'i-p20', x: 270, y: 1710, w: 115, h: 18, kind: 'crumbling' },
  { id: 'i-p21', x: 130, y: 1605, w: 130, h: 18, kind: 'normal' }, // Bonfire 5
  { id: 'i-p22', x: 235, y: 1500, w: 115, h: 18, kind: 'moving', moveRangeX: 105, moveSpeed: 2.15, movePhase: 1.6 },
  { id: 'i-p23', x: 40, y: 1395, w: 185, h: 18, kind: 'normal' },
  { id: 'i-p24', x: 245, y: 1305, w: 165, h: 18, kind: 'normal' },

  // === Checkpoint 3 at 75m (y = 1220) ===
  { id: 'i-cp3', x: 50, y: 1220, w: 180, h: 20, kind: 'normal' }, // Bonfire 6

  // === 75m ~ 100m: 오로라 얼음왕관 정상 ===
  { id: 'i-p25', x: 235, y: 1120, w: 115, h: 18, kind: 'moving', moveRangeX: 100, moveSpeed: 2.2, movePhase: 0.4 },
  { id: 'i-p26', x: 55, y: 1015, w: 115, h: 18, kind: 'crumbling' },
  { id: 'i-p27', x: 210, y: 910, w: 205, h: 18, kind: 'normal' },
  { id: 'i-p28', x: 45, y: 805, w: 115, h: 18, kind: 'crumbling' },
  { id: 'i-p29', x: 210, y: 700, w: 120, h: 18, kind: 'moving', moveRangeX: 105, moveSpeed: 2.35, movePhase: 2.3 },
  { id: 'i-p30', x: 55, y: 595, w: 130, h: 18, kind: 'normal' }, // Bonfire 7
  { id: 'i-p31', x: 230, y: 500, w: 120, h: 18, kind: 'moving', moveRangeX: 90, moveSpeed: 2.15, movePhase: 1.1 },
  { id: 'i-p32', x: 80, y: 410, w: 165, h: 18, kind: 'normal' },

  // === Summit Goal Platform at 100m (y = 320) ===
  { id: 'i-summit', x: 130, y: 320, w: 220, h: 24, kind: 'summit' },
];

export const STAGE2_SPIKES: SpikeTrap[] = [
  { id: 'i-sp1', x: 118, y: 3425, w: 36, h: 16 },
  { id: 'i-sp2', x: 312, y: 2610, w: 38, h: 16 },
  { id: 'i-sp3', x: 112, y: 1810, w: 38, h: 16 },
  { id: 'i-sp4', x: 114, y: 1395, w: 36, h: 16 },
  { id: 'i-sp5', x: 294, y: 910, w: 40, h: 16 },
];

export const STAGE2_CHECKPOINTS: Checkpoint[] = [
  { id: 'cp-1', x: 100, y: 3020, heightMeters: 25, label: '25m 빙하 입구' },
  { id: 'cp-2', x: 375, y: 2120, heightMeters: 50, label: '50m 오로라 쉼터' },
  { id: 'cp-3', x: 96, y: 1220, heightMeters: 75, label: '75m 만년설 능선' },
];

export const STAGE2_SNOW_CLOUDS: RainCloudDef[] = [
  {
    id: 'sc-1',
    baseX: 165,
    y: 3325, // Snows over i-p5 ~ i-p6 before bonfire at i-p7
    w: 132,
    rainHeight: 205,
    moveRangeX: 95,
    moveSpeed: 0.85,
    movePhase: 0.2,
  },
  {
    id: 'sc-2',
    baseX: 170,
    y: 2515, // Snows over i-p12 ~ i-p13
    w: 132,
    rainHeight: 215,
    moveRangeX: 100,
    moveSpeed: 0.9,
    movePhase: 1.4,
  },
  {
    id: 'sc-3',
    baseX: 180,
    y: 2295, // Snows over i-p14 ~ i-p15 area
    w: 124,
    rainHeight: 165,
    moveRangeX: 95,
    moveSpeed: 0.95,
    movePhase: 2.5,
  },
  {
    id: 'sc-4',
    baseX: 175,
    y: 1715, // Snows over i-p19 ~ i-p20 before bonfire at i-p21
    w: 134,
    rainHeight: 215,
    moveRangeX: 105,
    moveSpeed: 1.0,
    movePhase: 0.7,
  },
  {
    id: 'sc-5',
    baseX: 180,
    y: 730, // Snows over i-p27 ~ i-p28 before bonfire at i-p30
    w: 134,
    rainHeight: 220,
    moveRangeX: 100,
    moveSpeed: 1.08,
    movePhase: 1.9,
  },
];

export const STAGE2_BONFIRES: BonfireDef[] = [
  { id: 'bf-1', x: 168, y: 3225, w: 30, h: 34 },
  { id: 'bf-2', x: 192, y: 3020, w: 30, h: 34 },
  { id: 'bf-3', x: 115, y: 2310, w: 30, h: 34 },
  { id: 'bf-4', x: 300, y: 2120, w: 30, h: 34 },
  { id: 'bf-5', x: 195, y: 1605, w: 30, h: 34 },
  { id: 'bf-6', x: 185, y: 1220, w: 30, h: 34 },
  { id: 'bf-7', x: 120, y: 595, w: 30, h: 34 },
];

export const STAGE2_DOKKAEBIS: DokkaebiDef[] = [
  { id: 'i-dk1', x: 120, y: 3730, w: 28, h: 34, minX: 76, maxX: 233, speed: 70 },
  { id: 'i-dk2', x: 85, y: 2710, w: 28, h: 34, minX: 39, maxX: 196, speed: 80 },
  { id: 'i-dk3', x: 305, y: 1305, w: 28, h: 34, minX: 249, maxX: 406, speed: 90 },
  { id: 'i-dk4', x: 140, y: 410, w: 28, h: 34, minX: 84, maxX: 241, speed: 98 },
];

export const STAGE2_GHOSTS: FlyingGhostDef[] = [
  // === Course 1 (0m ~ 25m) ===
  { id: 'i-gh1', baseX: 240, baseY: 3585, w: 30, h: 36, rangeX: 160, rangeY: 26, speedX: 1.22, speedY: 2.2, phase: 0.5 },
  { id: 'i-gh2', baseX: 240, baseY: 3270, w: 30, h: 36, rangeX: 165, rangeY: 28, speedX: 1.28, speedY: 2.32, phase: 1.7 },

  // === Course 2 (25m ~ 50m) ===
  { id: 'i-gh3', baseX: 240, baseY: 2770, w: 30, h: 36, rangeX: 170, rangeY: 30, speedX: 1.38, speedY: 2.45, phase: 2.6 },
  { id: 'i-gh4', baseX: 235, baseY: 2365, w: 30, h: 36, rangeX: 170, rangeY: 30, speedX: 1.44, speedY: 2.52, phase: 1.1 },

  // === Course 3 (50m ~ 75m) ===
  { id: 'i-gh5', baseX: 240, baseY: 1870, w: 30, h: 36, rangeX: 175, rangeY: 32, speedX: 1.52, speedY: 2.65, phase: 1.3 },
  { id: 'i-gh6', baseX: 235, baseY: 1460, w: 30, h: 36, rangeX: 175, rangeY: 32, speedX: 1.6, speedY: 2.78, phase: 2.5 },

  // === Course 4 (75m ~ 100m) ===
  { id: 'i-gh7', baseX: 240, baseY: 970, w: 30, h: 36, rangeX: 175, rangeY: 32, speedX: 1.64, speedY: 2.85, phase: 2.2 },
  { id: 'i-gh8', baseX: 240, baseY: 645, w: 30, h: 36, rangeX: 170, rangeY: 30, speedX: 1.7, speedY: 2.95, phase: 0.9 },
];

export interface StageConfig {
  stage: StageId;
  title: string;
  subtitle: string;
  isSlippery: boolean;
  cloudKind: 'rain' | 'snow';
  platforms: PlatformDef[];
  spikes: SpikeTrap[];
  checkpoints: Checkpoint[];
  clouds: RainCloudDef[];
  bonfires: BonfireDef[];
  dokkaebis: DokkaebiDef[];
  ghosts: FlyingGhostDef[];
}

export function getStageConfig(stage: StageId): StageConfig {
  if (stage === 2) {
    return {
      stage: 2,
      title: '2단계 · 얼음왕국',
      subtitle: '미끄러운 빙판 · 눈구름 · 모닥불',
      isSlippery: true,
      cloudKind: 'snow',
      platforms: STAGE2_PLATFORMS,
      spikes: STAGE2_SPIKES,
      checkpoints: STAGE2_CHECKPOINTS,
      clouds: STAGE2_SNOW_CLOUDS,
      bonfires: STAGE2_BONFIRES,
      dokkaebis: STAGE2_DOKKAEBIS,
      ghosts: STAGE2_GHOSTS,
    };
  }

  return {
    stage: 1,
    title: '1단계 · 하늘 모험',
    subtitle: '푸른 하늘 · 비구름 · 별빛 정상',
    isSlippery: false,
    cloudKind: 'rain',
    platforms: LEVEL_PLATFORMS,
    spikes: LEVEL_SPIKES,
    checkpoints: LEVEL_CHECKPOINTS,
    clouds: LEVEL_RAIN_CLOUDS,
    bonfires: [],
    dokkaebis: LEVEL_DOKKAEBIS,
    ghosts: LEVEL_GHOSTS,
  };
}
