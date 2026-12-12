import React, { useEffect, useRef } from 'react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GOAL_FLAG,
  PHYSICS,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  SUMMIT_Y,
  WORLD_GROUND_Y,
  getStageConfig,
  yToHeightMeters,
} from '../game/level';
import { soundEngine } from '../game/sound';
import {
  BonfireRuntime,
  CharacterId,
  Checkpoint,
  DokkaebiRuntime,
  FallingHazard,
  FloatingNotice,
  FlyingGhostRuntime,
  GameStatus,
  HudSnapshot,
  InputState,
  Particle,
  PlatformRuntime,
  RainCloudDef,
  SpikeTrap,
  StageId,
} from '../game/types';

interface GameCanvasProps {
  stage: StageId;
  status: GameStatus;
  resetSignal: number;
  character: CharacterId;
  playerId: string;
  inputRef: React.MutableRefObject<InputState>;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onVictory: (elapsedMs: number, spikeHits: number) => void;
  onGhostScare: () => void;
}

interface CloudDecor {
  x: number;
  y: number;
  w: number;
  speed: number;
  opacity: number;
}

interface StarDecor {
  x: number;
  y: number;
  r: number;
  phase: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(lerp(c1[0], c2[0], clamped));
  const g = Math.round(lerp(c1[1], c2[1], clamped));
  const b = Math.round(lerp(c1[2], c2[2], clamped));
  return `rgb(${r}, ${g}, ${b})`;
}

function getSkyColors(
  heightMeters: number,
  stage: StageId
): { top: string; bottom: string; starAlpha: number; auroraAlpha: number } {
  if (stage === 2) {
    const iceStops: Array<{ m: number; top: [number, number, number]; bottom: [number, number, number] }> = [
      { m: 0, top: [14, 165, 233], bottom: [240, 249, 255] }, // Glacial frost cyan -> snow mist
      { m: 35, top: [3, 105, 161], bottom: [186, 230, 253] }, // Deep arctic blue
      { m: 68, top: [30, 27, 75], bottom: [13, 148, 136] }, // Aurora night teal
      { m: 100, top: [2, 6, 23], bottom: [49, 46, 129] }, // Polar starry twilight
    ];

    let i = 0;
    while (i < iceStops.length - 2 && heightMeters > iceStops[i + 1].m) {
      i++;
    }
    const a = iceStops[i];
    const b = iceStops[i + 1];
    const t = (heightMeters - a.m) / (b.m - a.m);
    const starAlpha = Math.max(0, Math.min(1, (heightMeters - 48) / 34));
    const auroraAlpha = Math.max(0, Math.min(1, (heightMeters - 40) / 35));

    return {
      top: lerpColor(a.top, b.top, t),
      bottom: lerpColor(a.bottom, b.bottom, t),
      starAlpha,
      auroraAlpha,
    };
  }

  const skyStops: Array<{ m: number; top: [number, number, number]; bottom: [number, number, number] }> = [
    { m: 0, top: [56, 189, 248], bottom: [224, 242, 254] }, // Bright spring cyan
    { m: 35, top: [37, 99, 235], bottom: [147, 197, 253] }, // Crisp azure sky
    { m: 68, top: [109, 40, 217], bottom: [251, 146, 60] }, // Sunset violet -> coral gold
    { m: 100, top: [15, 23, 42], bottom: [67, 56, 202] }, // Deep starry twilight
  ];

  let i = 0;
  while (i < skyStops.length - 2 && heightMeters > skyStops[i + 1].m) {
    i++;
  }
  const a = skyStops[i];
  const b = skyStops[i + 1];
  const t = (heightMeters - a.m) / (b.m - a.m);
  const starAlpha = Math.max(0, Math.min(1, (heightMeters - 58) / 34));

  return {
    top: lerpColor(a.top, b.top, t),
    bottom: lerpColor(a.bottom, b.bottom, t),
    starAlpha,
    auroraAlpha: 0,
  };
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  stage,
  status,
  resetSignal,
  character,
  playerId,
  inputRef,
  onHudUpdate,
  onVictory,
  onGhostScare,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<StageId>(stage);
  stageRef.current = stage;
  const statusRef = useRef<GameStatus>(status);
  statusRef.current = status;

  const characterRef = useRef<CharacterId>(character);
  characterRef.current = character;

  const playerIdRef = useRef<string>(playerId);
  playerIdRef.current = playerId;

  const onHudUpdateRef = useRef(onHudUpdate);
  onHudUpdateRef.current = onHudUpdate;

  const onVictoryRef = useRef(onVictory);
  onVictoryRef.current = onVictory;

  const onGhostScareRef = useRef(onGhostScare);
  onGhostScareRef.current = onGhostScare;

  // Mutable simulation state inside ref for 60fps loop without React re-renders
  const simRef = useRef<{
    stage: StageId;
    isSlippery: boolean;
    cloudKind: 'rain' | 'snow';
    player: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      facing: 1 | -1;
      onGround: boolean;
      coyoteTimer: number;
      isCharging: boolean;
      chargeTimer: number;
      wasJumpHeld: boolean;
      jumpBufferTimer: number;
      scaleX: number;
      scaleY: number;
      standingPlatformId: string | null;
      scarfWave: number;
      isInRain: boolean;
      rainSoakTimer: number;
      snowStack: number;
    };
    platforms: PlatformRuntime[];
    spikes: SpikeTrap[];
    checkpoints: Checkpoint[];
    rainClouds: Array<RainCloudDef & { x: number }>;
    bonfires: BonfireRuntime[];
    dokkaebis: DokkaebiRuntime[];
    ghosts: FlyingGhostRuntime[];
    fallingHazards: FallingHazard[];
    nextHazardId: number;
    hazardSpawnTimer: number;
    spawnSafeTimer: number;
    checkpointIndex: number; // -1 = start ground
    cameraY: number;
    elapsedMs: number;
    worldTime: number;
    spikeHits: number;
    hitFlashTimer: number;
    shakeTimer: number;
    particles: Particle[];
    notices: FloatingNotice[];
    clouds: CloudDecor[];
    stars: StarDecor[];
    ambientSnow: Array<{ x: number; y: number; r: number; speedY: number; phase: number }>;
    lastHudEmitMs: number;
    victoryConfettiTimer: number;
  } | null>(null);

  const initSimulation = (emitHud = true) => {
    const activeStage = stageRef.current;
    const cfg = getStageConfig(activeStage);

    const platforms: PlatformRuntime[] = cfg.platforms.map((p) => ({
      ...p,
      baseX: p.x,
      prevX: p.x,
      crumbleState: 'idle',
      crumbleTimer: 0,
    }));

    const clouds: CloudDecor[] = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 113) % CANVAS_WIDTH,
      y: 260 + i * 155,
      w: 68 + (i % 4) * 26,
      speed: 8 + (i % 5) * 4,
      opacity: 0.45 + (i % 3) * 0.16,
    }));

    const stars: StarDecor[] = Array.from({ length: 52 }, (_, i) => ({
      x: ((i * 89 + 23) % (CANVAS_WIDTH - 20)) + 10,
      y: 120 + ((i * 137) % 1850),
      r: 1.2 + (i % 3) * 0.8,
      phase: i * 0.7,
    }));

    const ambientSnow =
      activeStage === 2
        ? Array.from({ length: 42 }, (_, i) => ({
            x: (i * 73) % CANVAS_WIDTH,
            y: (i * 97) % CANVAS_HEIGHT,
            r: 1.4 + (i % 3) * 0.9,
            speedY: 32 + (i % 5) * 12,
            phase: i * 0.6,
          }))
        : [];

    simRef.current = {
      stage: cfg.stage,
      isSlippery: cfg.isSlippery,
      cloudKind: cfg.cloudKind,
      player: {
        x: CANVAS_WIDTH / 2 - PLAYER_WIDTH / 2,
        y: WORLD_GROUND_Y - PLAYER_HEIGHT,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: true,
        coyoteTimer: PHYSICS.coyoteSec,
        isCharging: false,
        chargeTimer: 0,
        wasJumpHeld: false,
        jumpBufferTimer: 0,
        scaleX: 1,
        scaleY: 1,
        standingPlatformId: cfg.platforms[0]?.id ?? 'g-0',
        scarfWave: 0,
        isInRain: false,
        rainSoakTimer: 0,
        snowStack: 0,
      },
      platforms,
      spikes: cfg.spikes,
      checkpoints: cfg.checkpoints,
      rainClouds: cfg.clouds.map((rc) => ({ ...rc, x: rc.baseX })),
      bonfires: cfg.bonfires.map((bf) => ({ ...bf, cooldownTimer: 0 })),
      dokkaebis: cfg.dokkaebis.map((dk, idx) => ({
        ...dk,
        dir: idx % 2 === 0 ? 1 : -1,
        walkPhase: idx * 0.9,
      })),
      ghosts: cfg.ghosts.map((gh) => ({
        ...gh,
        x: gh.baseX,
        y: gh.baseY,
        facing: 1,
      })),
      fallingHazards: [],
      nextHazardId: 1,
      hazardSpawnTimer: 2.2,
      spawnSafeTimer: 0,
      checkpointIndex: -1,
      cameraY: WORLD_GROUND_Y - CANVAS_HEIGHT + 85,
      elapsedMs: 0,
      worldTime: 0,
      spikeHits: 0,
      hitFlashTimer: 0,
      shakeTimer: 0,
      particles: [],
      notices: [],
      clouds,
      stars,
      ambientSnow,
      lastHudEmitMs: 0,
      victoryConfettiTimer: 0,
    };

    soundEngine.resetChargeTick();

    if (emitHud) {
      onHudUpdateRef.current({
        stage: cfg.stage,
        heightMeters: 0,
        elapsedMs: 0,
        chargeRatio: 0,
        isCharging: false,
        isInRain: false,
        rainSoakSec: 0,
        snowStack: 0,
        checkpointLabel: '출발 지점 (0m)',
        spikeHits: 0,
      });
    }
  };

  if (!simRef.current) {
    initSimulation(false);
  }

  useEffect(() => {
    initSimulation(true);
  }, [resetSignal, stage]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let prevTime = performance.now();

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      color: string,
      speedMin: number,
      speedMax: number,
      gravity = 420
    ) => {
      const sim = simRef.current;
      if (!sim) return;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 3 + Math.random() * 4,
          color,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.35,
          gravity,
        });
      }
    };

    const spawnConfetti = () => {
      const sim = simRef.current;
      if (!sim) return;
      const palette = ['#FBBF24', '#34D399', '#38BDF8', '#F472B6', '#FFFFFF'];
      for (let i = 0; i < 6; i++) {
        sim.particles.push({
          x: 110 + Math.random() * 260,
          y: SUMMIT_Y - 120 + Math.random() * 40,
          vx: (Math.random() - 0.5) * 190,
          vy: -120 - Math.random() * 140,
          size: 5 + Math.random() * 4,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 0,
          maxLife: 1.4 + Math.random() * 0.8,
          gravity: 280,
        });
      }
    };

    const respawnAtCheckpoint = (cause: 'spike' | 'sky' | 'dokkaebi' | 'ghost' = 'spike') => {
      const sim = simRef.current;
      if (!sim) return;

      const p = sim.player;
      if (cause === 'ghost') {
        soundEngine.playGhostScare();
      } else {
        soundEngine.playSpikeHit();
      }
      sim.hitFlashTimer = 0.28;
      sim.shakeTimer = 0.26;
      sim.spikeHits += 1;
      sim.spawnSafeTimer = 1.9;
      sim.fallingHazards = [];

      spawnParticles(
        p.x + PLAYER_WIDTH / 2,
        p.y + PLAYER_HEIGHT / 2,
        18,
        cause === 'ghost' ? '#A5F3FC' : '#EF4444',
        80,
        240,
        500
      );

      // Reset crumbling platforms so player can never be stuck on respawn
      for (const plat of sim.platforms) {
        if (plat.kind === 'crumbling') {
          plat.crumbleState = 'idle';
          plat.crumbleTimer = 0;
        }
      }

      const causeLabel =
        cause === 'sky'
          ? '하늘 낙하물 충돌!'
          : cause === 'dokkaebi'
            ? '도깨비 몬스터 충돌!'
            : cause === 'ghost'
              ? '귀신 조우!'
              : '가시 함정!';

      if (sim.checkpointIndex >= 0) {
        const cp = sim.checkpoints[sim.checkpointIndex];
        p.x = cp.x - PLAYER_WIDTH / 2;
        p.y = cp.y - PLAYER_HEIGHT;
        sim.notices.push({
          text: `${causeLabel} ${cp.heightMeters}m 체크포인트로 복귀`,
          x: CANVAS_WIDTH / 2,
          y: cp.y - 68,
          color: '#FCA5A5',
          life: 0,
          maxLife: 1.45,
        });
      } else {
        p.x = CANVAS_WIDTH / 2 - PLAYER_WIDTH / 2;
        p.y = WORLD_GROUND_Y - PLAYER_HEIGHT;
        sim.notices.push({
          text: `${causeLabel} 출발 지점으로 복귀`,
          x: CANVAS_WIDTH / 2,
          y: WORLD_GROUND_Y - 72,
          color: '#FCA5A5',
          life: 0,
          maxLife: 1.45,
        });
      }

      p.vx = 0;
      p.vy = 0;
      p.onGround = true;
      p.coyoteTimer = PHYSICS.coyoteSec;
      p.isCharging = false;
      p.chargeTimer = 0;
      p.jumpBufferTimer = 0;
      p.isInRain = false;
      p.rainSoakTimer = 0;
      p.snowStack = 0;
      p.scaleX = 1.2;
      p.scaleY = 0.8;
      soundEngine.resetChargeTick();
    };

    const executeJump = (chargeTimer: number) => {
      const sim = simRef.current;
      if (!sim) return;
      const p = sim.player;
      const snowChargeCap = 1 - p.snowStack * PHYSICS.snowMaxChargePenalty;
      const maxRatio = p.isInRain
        ? PHYSICS.rainMaxChargeCap
        : snowChargeCap;
      const ratio = Math.max(0, Math.min(maxRatio, chargeTimer / PHYSICS.maxChargeSec));
      const eased = Math.pow(ratio, 0.88);
      const rawJumpVel = PHYSICS.minJumpVel + (PHYSICS.maxJumpVel - PHYSICS.minJumpVel) * eased;
      const snowJumpMult = 1 - p.snowStack * PHYSICS.snowMaxJumpPenalty;
      const jumpVel = p.isInRain
        ? rawJumpVel * PHYSICS.rainJumpMultiplier
        : rawJumpVel * snowJumpMult;

      p.vy = -jumpVel;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.isCharging = false;
      p.chargeTimer = 0;
      p.standingPlatformId = null;
      p.scaleX = 0.76;
      p.scaleY = 1.28;

      soundEngine.playJump(ratio);
      spawnParticles(
        p.x + PLAYER_WIDTH / 2,
        p.y + PLAYER_HEIGHT,
        8 + Math.round(ratio * 10),
        p.isInRain ? '#38BDF8' : p.snowStack > 0.2 ? '#E0F2FE' : ratio > 0.75 ? '#FBBF24' : '#FFFFFF',
        45,
        155,
        360
      );
    };

    const updateSimulation = (dt: number) => {
      const sim = simRef.current;
      if (!sim) return;

      sim.worldTime += dt;

      // Ambient clouds drift always
      for (const c of sim.clouds) {
        c.x += c.speed * dt;
        if (c.x - c.w > CANVAS_WIDTH + 30) {
          c.x = -c.w - 20;
        }
      }

      // Ambient snow drift on Ice Kingdom stage
      for (const sn of sim.ambientSnow) {
        sn.y += sn.speedY * dt;
        sn.x += Math.sin(sim.worldTime * 1.6 + sn.phase) * 14 * dt;
        if (sn.y > CANVAS_HEIGHT + 8) {
          sn.y = -8;
          sn.x = (sn.x + 87) % CANVAS_WIDTH;
        }
        if (sn.x < -6) sn.x = CANVAS_WIDTH + 6;
        if (sn.x > CANVAS_WIDTH + 6) sn.x = -6;
      }

      // Particles update always (including victory confetti!)
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          sim.particles.splice(i, 1);
          continue;
        }
        pt.vy += (pt.gravity ?? 400) * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }

      // Floating notices update
      for (let i = sim.notices.length - 1; i >= 0; i--) {
        const n = sim.notices[i];
        n.life += dt;
        n.y -= 28 * dt;
        if (n.life >= n.maxLife) {
          sim.notices.splice(i, 1);
        }
      }

      if (sim.hitFlashTimer > 0) sim.hitFlashTimer = Math.max(0, sim.hitFlashTimer - dt);
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);

      if (statusRef.current === 'VICTORY') {
        sim.victoryConfettiTimer += dt;
        if (sim.victoryConfettiTimer >= 0.14) {
          sim.victoryConfettiTimer = 0;
          spawnConfetti();
        }
        return;
      }

      if (statusRef.current !== 'PLAYING') {
        return;
      }

      sim.elapsedMs += dt * 1000;

      // 1. Update platforms (moving & crumbling)
      for (const plat of sim.platforms) {
        plat.prevX = plat.x;
        if (plat.kind === 'moving' && plat.moveRangeX && plat.moveSpeed) {
          const phase = plat.movePhase ?? 0;
          plat.x = plat.baseX + Math.sin(sim.worldTime * plat.moveSpeed + phase) * plat.moveRangeX;
        } else if (plat.kind === 'crumbling') {
          if (plat.crumbleState === 'shaking') {
            plat.crumbleTimer += dt;
            if (plat.crumbleTimer >= PHYSICS.crumbleDurationSec) {
              plat.crumbleState = 'gone';
              plat.crumbleTimer = 0;
              soundEngine.playCrumbleBreak();
              spawnParticles(
                plat.x + plat.w / 2,
                plat.y + plat.h / 2,
                14,
                '#F59E0B',
                60,
                190,
                650
              );
              if (sim.player.standingPlatformId === plat.id) {
                sim.player.onGround = false;
                sim.player.standingPlatformId = null;
              }
            }
          } else if (plat.crumbleState === 'gone') {
            plat.crumbleTimer += dt;
            if (plat.crumbleTimer >= PHYSICS.crumbleRespawnSec) {
              plat.crumbleState = 'idle';
              plat.crumbleTimer = 0;
            }
          }
        }
      }

      // 2. Update rain or snow clouds & check player weather contact
      const p = sim.player;
      let hitCloudWeather = false;
      const pCenterX = p.x + PLAYER_WIDTH / 2;
      const pCenterY = p.y + PLAYER_HEIGHT / 2;

      for (const rc of sim.rainClouds) {
        rc.x = rc.baseX + Math.sin(sim.worldTime * rc.moveSpeed + rc.movePhase) * rc.moveRangeX;
        const inX = pCenterX > rc.x + 8 && pCenterX < rc.x + rc.w - 8;
        const inY = pCenterY > rc.y + 8 && pCenterY < rc.y + rc.rainHeight;
        if (inX && inY) {
          hitCloudWeather = true;
        }
      }

      if (sim.cloudKind === 'snow') {
        p.isInRain = false;
        p.rainSoakTimer = 0;
        if (hitCloudWeather) {
          p.snowStack = Math.min(1, p.snowStack + dt * PHYSICS.snowAccumRate);
          if (Math.random() < dt * 14) {
            sim.particles.push({
              x: p.x + 2 + Math.random() * (PLAYER_WIDTH - 4),
              y: p.y - 2,
              vx: (Math.random() - 0.5) * 40,
              vy: -15 - Math.random() * 25,
              size: 3.2,
              color: '#FFFFFF',
              life: 0,
              maxLife: 0.4,
              gravity: 220,
            });
          }
        }
      } else {
        if (hitCloudWeather) {
          p.rainSoakTimer = PHYSICS.rainSoakSec;
        } else if (p.rainSoakTimer > 0) {
          p.rainSoakTimer = Math.max(0, p.rainSoakTimer - dt);
        }
        p.isInRain = p.rainSoakTimer > 0;

        if (p.isInRain && Math.random() < dt * 11) {
          sim.particles.push({
            x: p.x + 4 + Math.random() * (PLAYER_WIDTH - 8),
            y: p.y + 4,
            vx: (Math.random() - 0.5) * 45,
            vy: -25 - Math.random() * 35,
            size: 3,
            color: '#38BDF8',
            life: 0,
            maxLife: 0.35,
            gravity: 480,
          });
        }
      }

      // 2b. Bonfire items (Stage 2): melt all accumulated snow on contact!
      for (const bf of sim.bonfires) {
        if (bf.cooldownTimer > 0) {
          bf.cooldownTimer = Math.max(0, bf.cooldownTimer - dt);
          continue;
        }
        const distX = Math.abs(pCenterX - bf.x);
        const pBottom = p.y + PLAYER_HEIGHT;
        if (distX < 24 && pBottom >= bf.y - bf.h - 4 && p.y <= bf.y + 4) {
          const hadSnow = p.snowStack > 0.01;
          p.snowStack = 0;
          bf.cooldownTimer = PHYSICS.bonfireRespawnSec;
          soundEngine.playCampfireWarm();
          spawnParticles(bf.x, bf.y - 16, 18, '#FB923C', 55, 195, 220);
          spawnParticles(pCenterX, p.y + 2, 10, '#FDE047', 40, 140, 200);
          sim.notices.push({
            text: hadSnow ? '모닥불! 쌓인 눈이 모두 녹았어요!' : '모닥불 온기 충전!',
            x: CANVAS_WIDTH / 2,
            y: bf.y - 52,
            color: '#FDE047',
            life: 0,
            maxLife: 1.5,
          });
        }
      }

      // Carry player on moving platform
      if (p.onGround && p.standingPlatformId) {
        const standing = sim.platforms.find((pl) => pl.id === p.standingPlatformId);
        if (standing && standing.crumbleState !== 'gone') {
          p.x += standing.x - standing.prevX;
        }
      }

      // 3. Input handling (horizontal + charge jump)
      const inp = inputRef.current;
      const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      if (moveDir !== 0) {
        p.facing = moveDir > 0 ? 1 : -1;
      }

      // Jump buffering on fresh press while airborne
      const justPressedJump = inp.jumpHeld && !p.wasJumpHeld;
      const justReleasedJump = !inp.jumpHeld && p.wasJumpHeld;

      if (justPressedJump && !p.onGround && p.coyoteTimer <= 0) {
        p.jumpBufferTimer = 0.12;
      } else if (p.jumpBufferTimer > 0) {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      const canStartJump = p.onGround || p.coyoteTimer > 0;
      const snowChargeCap = 1 - p.snowStack * PHYSICS.snowMaxChargePenalty;
      const maxAllowedChargeSec =
        PHYSICS.maxChargeSec * (p.isInRain ? PHYSICS.rainMaxChargeCap : snowChargeCap);

      if (inp.jumpHeld) {
        if (!p.isCharging && canStartJump && (justPressedJump || p.jumpBufferTimer > 0 || p.onGround)) {
          p.isCharging = true;
          p.chargeTimer = 0;
          p.jumpBufferTimer = 0;
          soundEngine.resetChargeTick();
        }
        if (p.isCharging) {
          p.chargeTimer = Math.min(maxAllowedChargeSec, p.chargeTimer + dt);
          const ratio = p.chargeTimer / PHYSICS.maxChargeSec;
          soundEngine.playChargeTick(ratio);
          // Squash character smoothly as charge fills
          p.scaleX = lerp(p.scaleX, 1 + ratio * 0.28, Math.min(1, dt * 18));
          p.scaleY = lerp(p.scaleY, 1 - ratio * 0.28, Math.min(1, dt * 18));

          // If player walked off ledge while charging and coyote expired, auto-jump
          if (!p.onGround && p.coyoteTimer <= 0) {
            executeJump(p.chargeTimer);
          }
        }
      } else if (p.isCharging && (justReleasedJump || !inp.jumpHeld)) {
        executeJump(p.chargeTimer);
      }

      p.wasJumpHeld = inp.jumpHeld;

      // Horizontal velocity (wet rain or stacked snow weigh down movement; ice floor is slippery!)
      const rainMoveScale = p.isInRain ? PHYSICS.rainMoveMultiplier : 1;
      const snowMoveScale = 1 - p.snowStack * PHYSICS.snowMaxMovePenalty;
      const targetSpeed =
        moveDir * PHYSICS.moveSpeed * rainMoveScale * snowMoveScale * (p.isCharging ? 0.35 : 1);
      if (p.onGround) {
        const groundAccel = sim.isSlippery ? PHYSICS.iceGroundAccel : PHYSICS.groundAccel;
        const groundFriction = sim.isSlippery ? PHYSICS.iceGroundFriction : PHYSICS.groundFriction;
        if (moveDir !== 0) {
          const step = groundAccel * dt;
          if (p.vx < targetSpeed) p.vx = Math.min(targetSpeed, p.vx + step);
          else if (p.vx > targetSpeed) p.vx = Math.max(targetSpeed, p.vx - step);

          // Ice brake frost sparks when turning against existing ice slide momentum
          if (sim.isSlippery && Math.sign(p.vx) !== moveDir && Math.abs(p.vx) > 95 && Math.random() < dt * 24) {
            sim.particles.push({
              x: p.x + PLAYER_WIDTH / 2,
              y: p.y + PLAYER_HEIGHT - 2,
              vx: Math.sign(p.vx) * (35 + Math.random() * 45),
              vy: -25 - Math.random() * 30,
              size: 2.8,
              color: '#E0F2FE',
              life: 0,
              maxLife: 0.28,
              gravity: 340,
            });
          }
        } else {
          const step = groundFriction * dt;
          if (Math.abs(p.vx) <= step) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * step;
        }
      } else {
        if (moveDir !== 0) {
          const step = PHYSICS.airAccel * dt;
          if (p.vx < targetSpeed) p.vx = Math.min(targetSpeed, p.vx + step);
          else if (p.vx > targetSpeed) p.vx = Math.max(targetSpeed, p.vx - step);
        } else {
          const step = PHYSICS.airDrag * dt;
          if (Math.abs(p.vx) <= step) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * step;
        }
      }

      // Gravity
      p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy + PHYSICS.gravity * dt);

      const prevBottom = p.y + PLAYER_HEIGHT;

      // Integrate X & clamp walls
      p.x += p.vx * dt;
      if (p.x < 0) {
        p.x = 0;
        p.vx = 0;
      } else if (p.x + PLAYER_WIDTH > CANVAS_WIDTH) {
        p.x = CANVAS_WIDTH - PLAYER_WIDTH;
        p.vx = 0;
      }

      // Integrate Y
      p.y += p.vy * dt;
      const newBottom = p.y + PLAYER_HEIGHT;

      // 4. Platform collisions (one-way from above for elevated platforms, solid for ground)
      let landedPlatform: PlatformRuntime | null = null;
      if (p.vy >= 0) {
        for (const plat of sim.platforms) {
          if (plat.crumbleState === 'gone') continue;

          const overlapX = p.x + PLAYER_WIDTH - 4 > plat.x && p.x + 4 < plat.x + plat.w;
          if (!overlapX) continue;

          if (prevBottom <= plat.y + 7 && newBottom >= plat.y) {
            if (!landedPlatform || plat.y < landedPlatform.y) {
              landedPlatform = plat;
            }
          }
        }
      }

      const wasOnGround = p.onGround;
      if (landedPlatform) {
        p.y = landedPlatform.y - PLAYER_HEIGHT;
        if (!wasOnGround && p.vy > 180) {
          soundEngine.playLand();
          p.scaleX = 1.22;
          p.scaleY = 0.78;
          spawnParticles(p.x + PLAYER_WIDTH / 2, landedPlatform.y, 6, '#E2E8F0', 30, 100, 300);
        }
        p.vy = 0;
        p.onGround = true;
        p.coyoteTimer = PHYSICS.coyoteSec;
        p.standingPlatformId = landedPlatform.id;

        if (landedPlatform.kind === 'crumbling' && landedPlatform.crumbleState === 'idle') {
          landedPlatform.crumbleState = 'shaking';
          landedPlatform.crumbleTimer = 0;
        }
      } else {
        p.onGround = false;
        p.standingPlatformId = null;
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      // Recover squash-stretch smoothly when not charging
      if (!p.isCharging) {
        p.scaleX = lerp(p.scaleX, 1, Math.min(1, dt * 14));
        p.scaleY = lerp(p.scaleY, 1, Math.min(1, dt * 14));
      }

      p.scarfWave += dt * (Math.abs(p.vx) > 20 || !p.onGround ? 12 : 4);

      // 5. Spike trap collision check (forgiving hitbox)
      for (const spike of sim.spikes) {
        const sx1 = spike.x + 4;
        const sx2 = spike.x + spike.w - 4;
        const sy1 = spike.y - spike.h + 4;
        const sy2 = spike.y;

        const px1 = p.x + 3;
        const px2 = p.x + PLAYER_WIDTH - 3;
        const py1 = p.y + 4;
        const py2 = p.y + PLAYER_HEIGHT;

        if (px2 > sx1 && px1 < sx2 && py2 > sy1 && py1 < sy2) {
          respawnAtCheckpoint('spike');
          break;
        }
      }

      // 5b. Falling sky hazards (meteor/rock) spawn, update & collision
      if (sim.spawnSafeTimer > 0) {
        sim.spawnSafeTimer = Math.max(0, sim.spawnSafeTimer - dt);
      }
      const currentHeightMeters = yToHeightMeters(p.y + PLAYER_HEIGHT);
      if (currentHeightMeters >= 6 && sim.spawnSafeTimer <= 0) {
        sim.hazardSpawnTimer -= dt;
        if (sim.hazardSpawnTimer <= 0 && sim.fallingHazards.length < 2) {
          const interval = Math.max(2.1, 3.6 - currentHeightMeters * 0.013);
          sim.hazardSpawnTimer = interval + Math.random() * 0.8;

          // Bias target X near player's lane with fair variation
          const offset = (Math.random() - 0.5) * 260;
          const targetX = Math.max(28, Math.min(CANVAS_WIDTH - 28, p.x + PLAYER_WIDTH / 2 + offset));

          sim.fallingHazards.push({
            id: sim.nextHazardId++,
            x: targetX,
            y: sim.cameraY - 22,
            r: 13,
            vy: 330 + Math.min(130, currentHeightMeters * 1.1),
            vx: (Math.random() - 0.5) * 28,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 7,
            state: 'warning',
            warningTimer: PHYSICS.hazardWarningSec,
          });
          soundEngine.playHazardWarning();
        }
      }

      for (let i = sim.fallingHazards.length - 1; i >= 0; i--) {
        const hz = sim.fallingHazards[i];
        if (hz.state === 'warning') {
          hz.warningTimer -= dt;
          hz.y = sim.cameraY - 24;
          if (hz.warningTimer <= 0) {
            hz.state = 'falling';
          }
          continue;
        }

        hz.x += hz.vx * dt;
        hz.y += hz.vy * dt;
        hz.rot += hz.vRot * dt;

        // Occasional fiery ember trail particle
        if (Math.random() < dt * 20) {
          sim.particles.push({
            x: hz.x + (Math.random() - 0.5) * 10,
            y: hz.y - hz.r * 0.6,
            vx: (Math.random() - 0.5) * 30,
            vy: -40 - Math.random() * 40,
            size: 3.5,
            color: Math.random() < 0.5 ? '#FB923C' : '#FDE047',
            life: 0,
            maxLife: 0.25,
            gravity: 60,
          });
        }

        // Check circle-to-player AABB collision (forgiving radius)
        const closestX = Math.max(p.x + 3, Math.min(hz.x, p.x + PLAYER_WIDTH - 3));
        const closestY = Math.max(p.y + 4, Math.min(hz.y, p.y + PLAYER_HEIGHT - 2));
        const dx = hz.x - closestX;
        const dy = hz.y - closestY;
        if (dx * dx + dy * dy < (hz.r - 2) * (hz.r - 2)) {
          respawnAtCheckpoint('sky');
          break;
        }

        if (hz.y > sim.cameraY + CANVAS_HEIGHT + 60 || hz.y > WORLD_GROUND_Y + 20) {
          sim.fallingHazards.splice(i, 1);
        }
      }

      // 5c. Course Dokkaebi patrol monsters update & collision
      for (const dk of sim.dokkaebis) {
        dk.x += dk.dir * dk.speed * dt;
        dk.walkPhase += dt * 10;
        if (dk.x <= dk.minX) {
          dk.x = dk.minX;
          dk.dir = 1;
        } else if (dk.x + dk.w >= dk.maxX) {
          dk.x = dk.maxX - dk.w;
          dk.dir = -1;
        }

        if (sim.spawnSafeTimer <= 0) {
          const px1 = p.x + 4;
          const px2 = p.x + PLAYER_WIDTH - 4;
          const py1 = p.y + 4;
          const py2 = p.y + PLAYER_HEIGHT - 2;

          const dx1 = dk.x + 4;
          const dx2 = dk.x + dk.w - 4;
          const dy1 = dk.y - dk.h + 5;
          const dy2 = dk.y;

          if (px2 > dx1 && px1 < dx2 && py2 > dy1 && py1 < dy2) {
            respawnAtCheckpoint('dokkaebi');
            break;
          }
        }
      }

      // 5d. Flying Ghosts update & collision (triggers full-screen ghost face scare!)
      for (const gh of sim.ghosts) {
        const prevX = gh.x;
        gh.x = gh.baseX - gh.w / 2 + Math.sin(sim.worldTime * gh.speedX + gh.phase) * gh.rangeX;
        gh.y = gh.baseY - gh.h / 2 + Math.cos(sim.worldTime * gh.speedY + gh.phase) * gh.rangeY;
        if (Math.abs(gh.x - prevX) > 0.01) {
          gh.facing = gh.x >= prevX ? 1 : -1;
        }

        if (sim.spawnSafeTimer <= 0) {
          const px1 = p.x + 4;
          const px2 = p.x + PLAYER_WIDTH - 4;
          const py1 = p.y + 4;
          const py2 = p.y + PLAYER_HEIGHT - 4;

          const gx1 = gh.x + 5;
          const gx2 = gh.x + gh.w - 5;
          const gy1 = gh.y + 5;
          const gy2 = gh.y + gh.h - 5;

          if (px2 > gx1 && px1 < gx2 && py2 > gy1 && py1 < gy2) {
            onGhostScareRef.current();
            respawnAtCheckpoint('ghost');
            break;
          }
        }
      }

      // 6. Checkpoints check
      sim.checkpoints.forEach((cp, idx) => {
        if (idx > sim.checkpointIndex) {
          const distX = Math.abs(p.x + PLAYER_WIDTH / 2 - cp.x);
          const distY = Math.abs(p.y + PLAYER_HEIGHT - cp.y);
          if (distX < 34 && distY < 48) {
            sim.checkpointIndex = idx;
            soundEngine.playCheckpoint();
            spawnParticles(cp.x, cp.y - 26, 18, '#34D399', 60, 200, 320);
            sim.notices.push({
              text: `체크포인트 달성! (${cp.heightMeters}m)`,
              x: CANVAS_WIDTH / 2,
              y: cp.y - 68,
              color: '#6EE7B7',
              life: 0,
              maxLife: 1.5,
            });
          }
        }
      });

      // 7. Summit goal flag check
      const gx1 = GOAL_FLAG.x - 24;
      const gx2 = GOAL_FLAG.x + GOAL_FLAG.w + 10;
      const gy1 = GOAL_FLAG.y - GOAL_FLAG.h - 10;
      const gy2 = GOAL_FLAG.y + 8;
      if (
        p.x + PLAYER_WIDTH > gx1 &&
        p.x < gx2 &&
        p.y + PLAYER_HEIGHT > gy1 &&
        p.y < gy2
      ) {
        p.isCharging = false;
        p.chargeTimer = 0;
        soundEngine.playVictory();
        spawnConfetti();
        onVictoryRef.current(sim.elapsedMs, sim.spikeHits);
      }

      // 8. Smooth vertical camera follow
      const targetCamY = p.y - CANVAS_HEIGHT * 0.56;
      const maxCamY = WORLD_GROUND_Y - CANVAS_HEIGHT + 75;
      const minCamY = SUMMIT_Y - 240;
      const clampedTarget = Math.max(minCamY, Math.min(maxCamY, targetCamY));
      sim.cameraY = lerp(sim.cameraY, clampedTarget, Math.min(1, dt * 8.5));

      // 9. Emit HUD snapshot at ~30fps
      if (sim.worldTime * 1000 - sim.lastHudEmitMs >= 33) {
        sim.lastHudEmitMs = sim.worldTime * 1000;
        const heightMeters = yToHeightMeters(p.y + PLAYER_HEIGHT);
        const checkpointLabel =
          sim.checkpointIndex >= 0
            ? sim.checkpoints[sim.checkpointIndex].label
            : '출발 지점 (0m)';

        onHudUpdateRef.current({
          stage: sim.stage,
          heightMeters,
          elapsedMs: sim.elapsedMs,
          chargeRatio: p.isCharging ? Math.min(1, p.chargeTimer / PHYSICS.maxChargeSec) : 0,
          isCharging: p.isCharging,
          isInRain: p.isInRain,
          rainSoakSec: p.rainSoakTimer,
          snowStack: p.snowStack,
          checkpointLabel,
          spikeHits: sim.spikeHits,
        });
      }
    };

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    };

    const render = () => {
      const sim = simRef.current;
      if (!sim) return;

      const p = sim.player;
      const isIceStage = sim.stage === 2;
      const camCenterMeters = yToHeightMeters(sim.cameraY + CANVAS_HEIGHT * 0.55);
      const sky = getSkyColors(camCenterMeters, sim.stage);

      // Sky gradient background
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      grad.addColorStop(0, sky.top);
      grad.addColorStop(1, sky.bottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Aurora ribbons in upper Ice Kingdom atmosphere
      if (isIceStage && sky.auroraAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = sky.auroraAlpha * 0.35;
        const waveShift = Math.sin(sim.worldTime * 0.8) * 28;
        const auroraGrad = ctx.createLinearGradient(0, 40, CANVAS_WIDTH, 240);
        auroraGrad.addColorStop(0, 'rgba(45, 212, 191, 0.75)');
        auroraGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.5)');
        auroraGrad.addColorStop(1, 'rgba(167, 139, 250, 0.75)');
        ctx.fillStyle = auroraGrad;
        ctx.beginPath();
        ctx.moveTo(0, 120 + waveShift);
        ctx.quadraticCurveTo(CANVAS_WIDTH * 0.35, 35 - waveShift, CANVAS_WIDTH * 0.65, 110 + waveShift);
        ctx.quadraticCurveTo(CANVAS_WIDTH * 0.85, 155 - waveShift, CANVAS_WIDTH, 70);
        ctx.lineTo(CANVAS_WIDTH, 190);
        ctx.quadraticCurveTo(CANVAS_WIDTH * 0.7, 235 - waveShift, CANVAS_WIDTH * 0.35, 165 + waveShift);
        ctx.lineTo(0, 210);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Twinkling stars in upper atmosphere
      if (sky.starAlpha > 0.02) {
        for (const s of sim.stars) {
          const sy = s.y - sim.cameraY * 0.45;
          if (sy < -10 || sy > CANVAS_HEIGHT + 10) continue;
          const twinkle = 0.55 + 0.45 * Math.sin(sim.worldTime * 3 + s.phase);
          ctx.fillStyle = `rgba(255, 255, 255, ${sky.starAlpha * twinkle})`;
          ctx.beginPath();
          ctx.arc(s.x, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Distant icy peaks near lower Ice Kingdom ground
      if (isIceStage) {
        const baseScreenY = WORLD_GROUND_Y - sim.cameraY;
        if (baseScreenY > 0 && baseScreenY < CANVAS_HEIGHT + 240) {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
          ctx.beginPath();
          ctx.moveTo(0, baseScreenY);
          ctx.lineTo(75, baseScreenY - 125);
          ctx.lineTo(155, baseScreenY - 30);
          ctx.lineTo(245, baseScreenY - 165);
          ctx.lineTo(340, baseScreenY - 45);
          ctx.lineTo(425, baseScreenY - 135);
          ctx.lineTo(CANVAS_WIDTH, baseScreenY - 25);
          ctx.lineTo(CANVAS_WIDTH, baseScreenY);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Parallax clouds
      for (const c of sim.clouds) {
        const cy = c.y - sim.cameraY * 0.72;
        if (cy < -60 || cy > CANVAS_HEIGHT + 60) continue;
        ctx.fillStyle = `rgba(255, 255, 255, ${c.opacity * (1 - sky.starAlpha * 0.6)})`;
        ctx.beginPath();
        ctx.arc(c.x, cy, c.w * 0.28, 0, Math.PI * 2);
        ctx.arc(c.x + c.w * 0.24, cy - c.w * 0.1, c.w * 0.33, 0, Math.PI * 2);
        ctx.arc(c.x + c.w * 0.5, cy, c.w * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle ambient falling snow on Ice Kingdom stage
      if (isIceStage) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        for (const sn of sim.ambientSnow) {
          ctx.beginPath();
          ctx.arc(sn.x, sn.y, sn.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.save();
      const shakeX = sim.shakeTimer > 0 ? (Math.random() - 0.5) * 9 : 0;
      const shakeY = sim.shakeTimer > 0 ? (Math.random() - 0.5) * 9 : 0;
      ctx.translate(shakeX, -sim.cameraY + shakeY);

      // Subtle altitude guide markers every 25m
      [25, 50, 75, 100].forEach((m) => {
        const lineY = WORLD_GROUND_Y - (m / 100) * (WORLD_GROUND_Y - SUMMIT_Y);
        if (lineY < sim.cameraY - 40 || lineY > sim.cameraY + CANVAS_HEIGHT + 40) return;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(14, lineY);
        ctx.lineTo(CANVAS_WIDTH - 34, lineY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(m === 100 ? '100m 정상' : `${m}m`, 16, lineY - 6);
      });

      // Draw moving platform tracks
      for (const plat of sim.platforms) {
        if (plat.kind === 'moving' && plat.moveRangeX) {
          if (plat.y < sim.cameraY - 40 || plat.y > sim.cameraY + CANVAS_HEIGHT + 40) continue;
          const minX = plat.baseX - plat.moveRangeX + 12;
          const maxX = plat.baseX + plat.moveRangeX + plat.w - 12;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(minX, plat.y + plat.h / 2);
          ctx.lineTo(maxX, plat.y + plat.h / 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Draw platforms
      for (const plat of sim.platforms) {
        if (plat.y + plat.h < sim.cameraY - 60 || plat.y > sim.cameraY + CANVAS_HEIGHT + 60) continue;
        if (plat.crumbleState === 'gone') {
          // Ghost outline showing where crumbling platform will respawn
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          drawRoundedRect(plat.x, plat.y, plat.w, plat.h, 6);
          ctx.stroke();
          ctx.setLineDash([]);
          continue;
        }

        const jitterX =
          plat.crumbleState === 'shaking'
            ? Math.sin(sim.worldTime * 55) * (1.5 + (plat.crumbleTimer / PHYSICS.crumbleDurationSec) * 3)
            : 0;
        const px = plat.x + jitterX;
        const py = plat.y;

        if (plat.kind === 'ground') {
          if (isIceStage) {
            ctx.fillStyle = '#0369A1';
            ctx.fillRect(px, py + 10, plat.w, plat.h - 10);
            ctx.fillStyle = '#7DD3FC';
            ctx.fillRect(px, py, plat.w, 14);
            ctx.fillStyle = '#F0F9FF';
            ctx.fillRect(px, py, plat.w, 5);
          } else {
            ctx.fillStyle = '#78350F';
            ctx.fillRect(px, py + 10, plat.w, plat.h - 10);
            ctx.fillStyle = '#16A34A';
            ctx.fillRect(px, py, plat.w, 14);
            ctx.fillStyle = '#4ADE80';
            ctx.fillRect(px, py, plat.w, 4);
          }
        } else if (plat.kind === 'normal') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
          drawRoundedRect(px, py + 4, plat.w, plat.h, 7);
          ctx.fill();

          if (isIceStage) {
            // Hanging decorative icicles under ice platforms
            ctx.fillStyle = '#BAE6FD';
            for (let ix = px + 14; ix < px + plat.w - 12; ix += 24) {
              ctx.beginPath();
              ctx.moveTo(ix - 4, py + plat.h - 2);
              ctx.lineTo(ix, py + plat.h + 7);
              ctx.lineTo(ix + 4, py + plat.h - 2);
              ctx.closePath();
              ctx.fill();
            }

            ctx.fillStyle = '#0284C7';
            drawRoundedRect(px, py, plat.w, plat.h, 7);
            ctx.fill();

            ctx.fillStyle = '#E0F2FE';
            drawRoundedRect(px, py, plat.w, 8, 5);
            ctx.fill();

            // Specular ice sheen
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.fillRect(px + 10, py + 2, plat.w * 0.28, 2);
          } else {
            ctx.fillStyle = '#334155';
            drawRoundedRect(px, py, plat.w, plat.h, 7);
            ctx.fill();

            ctx.fillStyle = '#22C55E';
            drawRoundedRect(px, py, plat.w, 8, 5);
            ctx.fill();
          }

          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2;
          drawRoundedRect(px, py, plat.w, plat.h, 7);
          ctx.stroke();
        } else if (plat.kind === 'moving') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
          drawRoundedRect(px, py + 4, plat.w, plat.h, 7);
          ctx.fill();

          ctx.fillStyle = isIceStage ? '#0369A1' : '#0284C7';
          drawRoundedRect(px, py, plat.w, plat.h, 7);
          ctx.fill();

          ctx.fillStyle = isIceStage ? '#BAE6FD' : '#38BDF8';
          drawRoundedRect(px, py, plat.w, 8, 5);
          ctx.fill();

          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2;
          drawRoundedRect(px, py, plat.w, plat.h, 7);
          ctx.stroke();

          ctx.fillStyle = isIceStage ? '#F0F9FF' : '#FFFFFF';
          ctx.font = '700 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('◀ ▶', px + plat.w / 2, py + 14);
          ctx.textAlign = 'left';
        } else if (plat.kind === 'crumbling') {
          const ratioLeft =
            plat.crumbleState === 'shaking'
              ? Math.max(0, 1 - plat.crumbleTimer / PHYSICS.crumbleDurationSec)
              : 1;

          ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
          drawRoundedRect(px, py + 4, plat.w, plat.h, 7);
          ctx.fill();

          ctx.fillStyle = isIceStage
            ? plat.crumbleState === 'shaking'
              ? '#0891B2'
              : '#06B6D4'
            : plat.crumbleState === 'shaking'
              ? '#EA580C'
              : '#D97706';
          drawRoundedRect(px, py, plat.w, plat.h, 7);
          ctx.fill();

          ctx.fillStyle = isIceStage ? '#ECFEFF' : '#FDE047';
          drawRoundedRect(px + 2, py + 2, Math.max(4, (plat.w - 4) * ratioLeft), 6, 3);
          ctx.fill();

          ctx.strokeStyle = isIceStage ? '#164E63' : '#7C2D12';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(px + plat.w * 0.28, py + 8);
          ctx.lineTo(px + plat.w * 0.34, py + 13);
          ctx.lineTo(px + plat.w * 0.3, py + plat.h - 2);
          ctx.moveTo(px + plat.w * 0.72, py + 8);
          ctx.lineTo(px + plat.w * 0.66, py + 14);
          ctx.stroke();

          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2;
          drawRoundedRect(px, py, plat.w, plat.h, 7);
          ctx.stroke();

          if (plat.crumbleState === 'shaking') {
            ctx.fillStyle = isIceStage ? '#CFFAFE' : '#FEF08A';
            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${ratioLeft.toFixed(1)}s`, px + plat.w / 2, py - 6);
            ctx.textAlign = 'left';
          }
        } else if (plat.kind === 'summit') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
          drawRoundedRect(px, py + 5, plat.w, plat.h, 8);
          ctx.fill();

          ctx.fillStyle = isIceStage ? '#0284C7' : '#D97706';
          drawRoundedRect(px, py, plat.w, plat.h, 8);
          ctx.fill();

          ctx.fillStyle = isIceStage ? '#7DD3FC' : '#FACC15';
          drawRoundedRect(px, py, plat.w, 10, 6);
          ctx.fill();

          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2.5;
          drawRoundedRect(px, py, plat.w, plat.h, 8);
          ctx.stroke();
        }
      }

      // Draw Checkpoints
      sim.checkpoints.forEach((cp, idx) => {
        if (cp.y < sim.cameraY - 80 || cp.y > sim.cameraY + CANVAS_HEIGHT + 80) return;
        const active = idx <= sim.checkpointIndex;
        ctx.fillStyle = '#E2E8F0';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.fillRect(cp.x - 2, cp.y - 44, 5, 44);
        ctx.strokeRect(cp.x - 2, cp.y - 44, 5, 44);

        const wave = Math.sin(sim.worldTime * 6 + idx) * 3;
        ctx.fillStyle = active ? '#10B981' : '#94A3B8';
        ctx.beginPath();
        ctx.moveTo(cp.x + 3, cp.y - 43);
        ctx.lineTo(cp.x + 30, cp.y - 35 + wave);
        ctx.lineTo(cp.x + 3, cp.y - 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = active ? '#A7F3D0' : '#E2E8F0';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(active ? '체크포인트 ✓' : `${cp.heightMeters}m`, cp.x, cp.y - 50);
        ctx.textAlign = 'left';
      });

      // Draw Bonfire Items (Stage 2)
      for (const bf of sim.bonfires) {
        if (bf.y < sim.cameraY - 70 || bf.y > sim.cameraY + CANVAS_HEIGHT + 70) continue;
        const bx = bf.x;
        const by = bf.y;
        const active = bf.cooldownTimer <= 0;

        ctx.save();
        ctx.translate(bx, by);

        if (active) {
          // Warm flickering fire halo
          const glowPulse = 0.85 + Math.sin(sim.worldTime * 11 + bx) * 0.15;
          const halo = ctx.createRadialGradient(0, -14, 3, 0, -14, 28 * glowPulse);
          halo.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
          halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, -14, 28 * glowPulse, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crossed firewood logs
        ctx.fillStyle = '#78350F';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.6;
        ctx.save();
        ctx.translate(0, -3);
        ctx.rotate(-0.24);
        drawRoundedRect(-12, -3, 24, 5.5, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.rotate(0.48);
        drawRoundedRect(-12, -3, 24, 5.5, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        if (active) {
          const flicker = Math.sin(sim.worldTime * 17 + bx) * 2.5;
          // Outer orange flame
          ctx.fillStyle = '#F97316';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-10, -5);
          ctx.quadraticCurveTo(-11, -18, -3, -24 + flicker * 0.5);
          ctx.quadraticCurveTo(0, -32 + flicker, 3, -23 - flicker * 0.4);
          ctx.quadraticCurveTo(11, -17, 10, -5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Inner bright golden flame
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.moveTo(-5.5, -5);
          ctx.quadraticCurveTo(-5, -14, 0, -21 + flicker * 0.6);
          ctx.quadraticCurveTo(5, -14, 5.5, -5);
          ctx.closePath();
          ctx.fill();

          // Label
          ctx.font = '700 10px "IBM Plex Sans KR", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 3;
          ctx.strokeText('모닥불', 0, -34);
          ctx.fillStyle = '#FED7AA';
          ctx.fillText('모닥불', 0, -34);
          ctx.textAlign = 'left';
        } else {
          // Cooling/rekindling ember indicator
          ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
          ctx.beginPath();
          ctx.arc(0, -8, 5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Draw Summit Goal Flag
      if (GOAL_FLAG.y >= sim.cameraY - 120 && GOAL_FLAG.y <= sim.cameraY + CANVAS_HEIGHT + 120) {
        const fx = GOAL_FLAG.x;
        const fy = GOAL_FLAG.y;
        ctx.fillStyle = '#FEF08A';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.5;
        ctx.fillRect(fx - 3, fy - GOAL_FLAG.h, 6, GOAL_FLAG.h);
        ctx.strokeRect(fx - 3, fy - GOAL_FLAG.h, 6, GOAL_FLAG.h);

        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(fx, fy - GOAL_FLAG.h - 4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const wave = Math.sin(sim.worldTime * 7) * 4;
        ctx.fillStyle = isIceStage ? '#0284C7' : '#EF4444';
        ctx.beginPath();
        ctx.moveTo(fx + 3, fy - GOAL_FLAG.h + 2);
        ctx.lineTo(fx + 48, fy - GOAL_FLAG.h + 14 + wave);
        ctx.lineTo(fx + 3, fy - GOAL_FLAG.h + 32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 12px "IBM Plex Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('도착 깃발!', fx + 12, fy - GOAL_FLAG.h - 14);
        ctx.textAlign = 'left';
      }

      // Draw Red Spike Traps
      for (const spike of sim.spikes) {
        if (spike.y < sim.cameraY - 40 || spike.y > sim.cameraY + CANVAS_HEIGHT + 40) continue;
        const teeth = 3;
        const toothW = spike.w / teeth;

        // Hazard base bar
        ctx.fillStyle = '#7F1D1D';
        ctx.fillRect(spike.x, spike.y - 4, spike.w, 4);

        for (let i = 0; i < teeth; i++) {
          const tx = spike.x + i * toothW;
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.moveTo(tx, spike.y - 3);
          ctx.lineTo(tx + toothW / 2, spike.y - spike.h);
          ctx.lineTo(tx + toothW, spike.y - 3);
          ctx.closePath();
          ctx.fill();

          // Bright highlight facet
          ctx.fillStyle = '#FCA5A5';
          ctx.beginPath();
          ctx.moveTo(tx + 2, spike.y - 3);
          ctx.lineTo(tx + toothW / 2, spike.y - spike.h);
          ctx.lineTo(tx + toothW / 2, spike.y - 3);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tx, spike.y - 3);
          ctx.lineTo(tx + toothW / 2, spike.y - spike.h);
          ctx.lineTo(tx + toothW, spike.y - 3);
          ctx.closePath();
          ctx.stroke();
        }
      }

      // Draw Rain or Snow Cloud Zones
      for (const rc of sim.rainClouds) {
        if (rc.y + rc.rainHeight < sim.cameraY - 60 || rc.y - 50 > sim.cameraY + CANVAS_HEIGHT + 60) {
          continue;
        }
        const cy = rc.y;

        if (sim.cloudKind === 'snow') {
          // Soft icy snow curtain tint
          const snowGrad = ctx.createLinearGradient(0, rc.y + 10, 0, rc.y + rc.rainHeight);
          snowGrad.addColorStop(0, 'rgba(224, 242, 254, 0.28)');
          snowGrad.addColorStop(1, 'rgba(224, 242, 254, 0.03)');
          ctx.fillStyle = snowGrad;
          ctx.fillRect(rc.x + 10, rc.y + 12, rc.w - 20, rc.rainHeight - 12);

          // Swirling falling snowflakes
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          const flakeCols = 8;
          for (let c = 0; c < flakeCols; c++) {
            const baseRx = rc.x + 16 + ((rc.w - 32) / (flakeCols - 1)) * c;
            for (let r = 0; r < 5; r++) {
              const offset = (sim.worldTime * 115 + c * 39 + r * 47) % (rc.rainHeight - 24);
              const rx = baseRx + Math.sin(sim.worldTime * 4 + c + r) * 5;
              const ry = rc.y + 16 + offset;
              ctx.beginPath();
              ctx.arc(rx, ry, 2.4 + (r % 2) * 0.9, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Frosty white-ice cloud silhouette
          ctx.fillStyle = '#E0F2FE';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(rc.x + rc.w * 0.24, cy + 4, 21, 0, Math.PI * 2);
          ctx.arc(rc.x + rc.w * 0.5, cy - 5, 27, 0, Math.PI * 2);
          ctx.arc(rc.x + rc.w * 0.76, cy + 4, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#BAE6FD';
          drawRoundedRect(rc.x + 6, cy + 2, rc.w - 12, 20, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#0369A1';
          ctx.font = '700 10px "IBM Plex Sans KR", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('눈구름 · 눈 쌓임', rc.x + rc.w / 2, cy + 15);
          ctx.textAlign = 'left';
        } else {
          // Subtle rain column tint
          const rainGrad = ctx.createLinearGradient(0, rc.y + 10, 0, rc.y + rc.rainHeight);
          rainGrad.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
          rainGrad.addColorStop(1, 'rgba(56, 189, 248, 0.03)');
          ctx.fillStyle = rainGrad;
          ctx.fillRect(rc.x + 12, rc.y + 12, rc.w - 24, rc.rainHeight - 12);

          // Animated rain streaks
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
          ctx.lineWidth = 1.6;
          const dropCols = 9;
          for (let c = 0; c < dropCols; c++) {
            const rx = rc.x + 16 + ((rc.w - 32) / (dropCols - 1)) * c;
            for (let r = 0; r < 5; r++) {
              const offset = (sim.worldTime * 270 + c * 41 + r * 53) % (rc.rainHeight - 24);
              const ry = rc.y + 16 + offset;
              ctx.beginPath();
              ctx.moveTo(rx, ry);
              ctx.lineTo(rx - 2, ry + 11);
              ctx.stroke();
            }
          }

          // Storm cloud silhouette
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(rc.x + rc.w * 0.24, cy + 4, 21, 0, Math.PI * 2);
          ctx.arc(rc.x + rc.w * 0.5, cy - 5, 27, 0, Math.PI * 2);
          ctx.arc(rc.x + rc.w * 0.76, cy + 4, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#475569';
          drawRoundedRect(rc.x + 6, cy + 2, rc.w - 12, 20, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#BAE6FD';
          ctx.font = '700 10px "IBM Plex Sans KR", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('비구름 · 점프 약화', rc.x + rc.w / 2, cy + 15);
          ctx.textAlign = 'left';
        }
      }

      // Draw Falling Sky Hazards (boulders/meteors)
      for (const hz of sim.fallingHazards) {
        if (hz.state !== 'falling') continue;
        ctx.save();
        ctx.translate(hz.x, hz.y);
        ctx.rotate(hz.rot);

        // Fiery outer aura
        ctx.fillStyle = 'rgba(249, 115, 22, 0.32)';
        ctx.beginPath();
        ctx.arc(0, 0, hz.r + 5, 0, Math.PI * 2);
        ctx.fill();

        // Jagged meteor rock polygon
        ctx.fillStyle = '#991B1B';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const points = 7;
        for (let k = 0; k < points; k++) {
          const ang = (k / points) * Math.PI * 2;
          const rad = hz.r * (k % 2 === 0 ? 1.05 : 0.76);
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing core highlight
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.arc(-2, -2, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Draw Course Dokkaebi Patrol Monsters
      for (const dk of sim.dokkaebis) {
        if (dk.y < sim.cameraY - 60 || dk.y - dk.h > sim.cameraY + CANVAS_HEIGHT + 60) continue;
        const dcx = dk.x + dk.w / 2;
        const dby = dk.y;
        const bobY = Math.abs(Math.sin(dk.walkPhase)) * 2.5;

        ctx.save();
        ctx.translate(dcx, dby - bobY);

        // Frost horns on Ice stage, gold horns on Stage 1
        ctx.fillStyle = isIceStage ? '#E0F2FE' : '#FDE047';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-8, -30);
        ctx.lineTo(-10, -40);
        ctx.lineTo(-3, -32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(8, -30);
        ctx.lineTo(10, -40);
        ctx.lineTo(3, -32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Spiked Dokkaebi Club (방망이) held in front hand
        const clubDir = dk.dir;
        const clubSwing = Math.sin(dk.walkPhase) * 0.22;
        ctx.save();
        ctx.translate(clubDir * 12, -16);
        ctx.rotate(clubDir * 0.45 + clubSwing);
        ctx.fillStyle = isIceStage ? '#0369A1' : '#78350F';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.6;
        drawRoundedRect(-2.5, -14, 5, 16, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(-4, -12, 2, 2);
        ctx.fillRect(2, -9, 2, 2);
        ctx.restore();

        // Feet
        ctx.fillStyle = isIceStage ? '#1E3A8A' : '#7F1D1D';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.6;
        drawRoundedRect(-10, -6, 7.5, 6, 2.5);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(2.5, -6, 7.5, 6, 2.5);
        ctx.fill();
        ctx.stroke();

        // Fierce crimson or frost-blue Dokkaebi body
        ctx.fillStyle = isIceStage ? '#2563EB' : '#DC2626';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        drawRoundedRect(-13, -32, 26, 27, 9);
        ctx.fill();
        ctx.stroke();

        // Belt
        ctx.fillStyle = isIceStage ? '#BAE6FD' : '#FACC15';
        drawRoundedRect(-12, -13, 24, 6, 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(-7, -13, 2.5, 6);
        ctx.fillRect(0, -13, 2.5, 6);
        ctx.fillRect(6, -13, 2.5, 6);

        // Angry brows & glowing yellow eyes
        const dEye = dk.dir * 2;
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(-4.5 + dEye, -23, 2.5, 0, Math.PI * 2);
        ctx.arc(4.5 + dEye, -23, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-4.2 + dEye, -23, 1.1, 0, Math.PI * 2);
        ctx.arc(4.8 + dEye, -23, 1.1, 0, Math.PI * 2);
        ctx.fill();

        // Angry eyebrows
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8 + dEye, -27);
        ctx.lineTo(-2 + dEye, -25);
        ctx.moveTo(8 + dEye, -27);
        ctx.lineTo(2 + dEye, -25);
        ctx.stroke();

        // Fang grin
        ctx.fillStyle = '#0F172A';
        drawRoundedRect(-6 + dEye * 0.5, -18.5, 12, 4.5, 1.5);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-4 + dEye * 0.5, -18.5);
        ctx.lineTo(-2.5 + dEye * 0.5, -15.5);
        ctx.lineTo(-1 + dEye * 0.5, -18.5);
        ctx.moveTo(1 + dEye * 0.5, -18.5);
        ctx.lineTo(2.5 + dEye * 0.5, -15.5);
        ctx.lineTo(4 + dEye * 0.5, -18.5);
        ctx.fill();

        ctx.restore();
      }

      // Draw Flying Ghosts
      for (const gh of sim.ghosts) {
        if (gh.y + gh.h < sim.cameraY - 60 || gh.y > sim.cameraY + CANVAS_HEIGHT + 60) continue;
        const gcx = gh.x + gh.w / 2;
        const gcy = gh.y + gh.h / 2;
        const flutter = Math.sin(sim.worldTime * 8 + gh.phase) * 2.5;

        ctx.save();
        ctx.translate(gcx, gcy);

        // Eerie cyan spirit aura
        ctx.fillStyle = 'rgba(165, 243, 252, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.fill();

        // Ghostly tattered body
        ctx.fillStyle = 'rgba(241, 245, 249, 0.94)';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -4, 13, Math.PI, 0);
        ctx.lineTo(13, 14 + flutter);
        ctx.lineTo(6, 9 - flutter);
        ctx.lineTo(0, 16 + flutter);
        ctx.lineTo(-6, 9 - flutter);
        ctx.lineTo(-13, 14 + flutter);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Long creepy dark hair framing face
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(0, -6, 12.5, Math.PI * 1.05, Math.PI * 1.95);
        ctx.lineTo(13, 6);
        ctx.lineTo(9, 4);
        ctx.lineTo(7, -8);
        ctx.lineTo(-7, -8);
        ctx.lineTo(-9, 4);
        ctx.lineTo(-13, 6);
        ctx.closePath();
        ctx.fill();

        // Hollow glowing red-black eyes & creepy mouth
        const gEye = gh.facing * 1.6;
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.ellipse(-4.5 + gEye, -4, 2.6, 3.4, 0, 0, Math.PI * 2);
        ctx.ellipse(4.5 + gEye, -4, 2.6, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(-4.5 + gEye, -4, 1.1, 0, Math.PI * 2);
        ctx.arc(4.5 + gEye, -4, 1.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.ellipse(gEye, 3.5, 2.8, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Draw Particles
      for (const pt of sim.particles) {
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Draw Player Character (cute Monkey, Hamster, or Pig)
      const cx = p.x + PLAYER_WIDTH / 2;
      const by = p.y + PLAYER_HEIGHT;
      const charKind = characterRef.current;

      ctx.save();
      ctx.translate(cx, by);
      ctx.scale(p.scaleX, p.scaleY);

      const backDir = -p.facing;
      const eyeOffset = p.facing * 2.2;
      const tailWave = Math.sin(p.scarfWave) * 3.5;

      if (charKind === 'monkey') {
        // Long curling monkey tail
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(backDir * 8, -10);
        ctx.quadraticCurveTo(backDir * 20, -14 + tailWave, backDir * 17, -23 + tailWave);
        ctx.stroke();

        // Big round ears
        ctx.fillStyle = '#92400E';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-13, -24, 5.5, 0, Math.PI * 2);
        ctx.arc(13, -24, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(-13, -24, 3, 0, Math.PI * 2);
        ctx.arc(13, -24, 3, 0, Math.PI * 2);
        ctx.fill();

        // Feet
        ctx.fillStyle = '#FDE68A';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        drawRoundedRect(-10, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(2, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();

        // Cocoa brown body
        ctx.fillStyle = p.isInRain ? '#7C2D12' : '#92400E';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        drawRoundedRect(-13, -32, 26, 27, 11);
        ctx.fill();
        ctx.stroke();

        // Cream belly & face mask
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.ellipse(0, -11, 7.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(-4 + eyeOffset * 0.4, -23, 6.2, 0, Math.PI * 2);
        ctx.arc(4 + eyeOffset * 0.4, -23, 6.2, 0, Math.PI * 2);
        ctx.ellipse(eyeOffset * 0.4, -18, 9, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cute red headband
        ctx.fillStyle = '#EF4444';
        drawRoundedRect(-11, -31, 22, 4, 2);
        ctx.fill();

        // Eyes & rosy cheeks
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-4 + eyeOffset, -23, 2.1, 0, Math.PI * 2);
        ctx.arc(4 + eyeOffset, -23, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-4.6 + eyeOffset, -23.7, 0.8, 0, Math.PI * 2);
        ctx.arc(3.4 + eyeOffset, -23.7, 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Smile & nose
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.arc(-1.5 + eyeOffset, -19.5, 0.9, 0, Math.PI * 2);
        ctx.arc(1.5 + eyeOffset, -19.5, 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(eyeOffset, -17.5, 3, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else if (charKind === 'hamster') {
        // Stubby fluffy tail
        ctx.fillStyle = '#FEF3C7';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(backDir * 12, -9, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tiny round ears
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-9, -30, 5, 0, Math.PI * 2);
        ctx.arc(9, -30, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDA4AF';
        ctx.beginPath();
        ctx.arc(-9, -30, 2.6, 0, Math.PI * 2);
        ctx.arc(9, -30, 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Little pink feet
        ctx.fillStyle = '#FBCFE8';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        drawRoundedRect(-10, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(2, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();

        // Chubby golden-apricot body
        ctx.fillStyle = p.isInRain ? '#D97706' : '#FBBF24';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        drawRoundedRect(-14, -32, 28, 27, 13);
        ctx.fill();
        ctx.stroke();

        // Cream cheeks & tummy patch
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.ellipse(0, -14, 11, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rosy hamster blush cheeks
        ctx.fillStyle = '#FB7185';
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(-7.5 + eyeOffset * 0.5, -18.5, 3.2, 0, Math.PI * 2);
        ctx.arc(7.5 + eyeOffset * 0.5, -18.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Sparkly eyes
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-4.5 + eyeOffset, -22.5, 2.2, 0, Math.PI * 2);
        ctx.arc(4.5 + eyeOffset, -22.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-5.1 + eyeOffset, -23.3, 0.9, 0, Math.PI * 2);
        ctx.arc(3.9 + eyeOffset, -23.3, 0.9, 0, Math.PI * 2);
        ctx.fill();

        // Cute pink nose & whiskers
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.arc(eyeOffset, -19.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-11 + eyeOffset * 0.3, -19);
        ctx.lineTo(-7 + eyeOffset * 0.3, -19.5);
        ctx.moveTo(11 + eyeOffset * 0.3, -19);
        ctx.lineTo(7 + eyeOffset * 0.3, -19.5);
        ctx.stroke();
      } else if (charKind === 'pig') {
        // Cute Piggy! Curly tail behind
        ctx.strokeStyle = '#EC4899';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(backDir * 14, -12 + tailWave * 0.4, 3.8, 0, Math.PI * 1.65);
        ctx.stroke();

        // Pointed pig ears
        ctx.fillStyle = '#F472B6';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-11, -28);
        ctx.lineTo(-13, -36);
        ctx.lineTo(-4, -31);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(11, -28);
        ctx.lineTo(13, -36);
        ctx.lineTo(4, -31);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Hooves
        ctx.fillStyle = '#BE185D';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        drawRoundedRect(-10, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(2, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();

        // Plump pastel-pink body
        ctx.fillStyle = p.isInRain ? '#F472B6' : '#F9A8D4';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        drawRoundedRect(-14, -32, 28, 27, 13);
        ctx.fill();
        ctx.stroke();

        // Rosy cheeks
        ctx.fillStyle = '#FB7185';
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(-8 + eyeOffset * 0.4, -18, 2.8, 0, Math.PI * 2);
        ctx.arc(8 + eyeOffset * 0.4, -18, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Eyes
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-4.8 + eyeOffset, -23.5, 2.1, 0, Math.PI * 2);
        ctx.arc(4.8 + eyeOffset, -23.5, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-5.4 + eyeOffset, -24.2, 0.8, 0, Math.PI * 2);
        ctx.arc(4.2 + eyeOffset, -24.2, 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Iconic oval pig snout + nostrils
        ctx.fillStyle = '#F472B6';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(eyeOffset, -17.5, 5.8, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#831843';
        ctx.beginPath();
        ctx.ellipse(-2 + eyeOffset, -17.5, 1.1, 1.5, 0, 0, Math.PI * 2);
        ctx.ellipse(2 + eyeOffset, -17.5, 1.1, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (charKind === 'gorilla') {
        // Small round ears
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-13.5, -24, 4.2, 0, Math.PI * 2);
        ctx.arc(13.5, -24, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Feet
        ctx.fillStyle = '#64748B';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        drawRoundedRect(-11, -6, 9, 6, 3);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(2, -6, 9, 6, 3);
        ctx.fill();
        ctx.stroke();

        // Sturdy charcoal body + cute crest
        ctx.fillStyle = p.isInRain ? '#1E293B' : '#334155';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        drawRoundedRect(-14, -33, 28, 28, 11);
        ctx.fill();
        ctx.stroke();

        // Silver-gray chest & gentle face patch
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath();
        ctx.ellipse(0, -11, 8.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-4 + eyeOffset * 0.4, -23.5, 5.8, 0, Math.PI * 2);
        ctx.arc(4 + eyeOffset * 0.4, -23.5, 5.8, 0, Math.PI * 2);
        ctx.ellipse(eyeOffset * 0.4, -18.5, 9.5, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rosy cheeks
        ctx.fillStyle = '#FB7185';
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(-7.5 + eyeOffset * 0.3, -19.5, 2.5, 0, Math.PI * 2);
        ctx.arc(7.5 + eyeOffset * 0.3, -19.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Friendly eyes
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-4.2 + eyeOffset, -23.5, 2.2, 0, Math.PI * 2);
        ctx.arc(4.2 + eyeOffset, -23.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-4.8 + eyeOffset, -24.2, 0.85, 0, Math.PI * 2);
        ctx.arc(3.6 + eyeOffset, -24.2, 0.85, 0, Math.PI * 2);
        ctx.fill();

        // Nostrils & friendly smile
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(-1.7 + eyeOffset, -19.5, 1.1, 0, Math.PI * 2);
        ctx.arc(1.7 + eyeOffset, -19.5, 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(eyeOffset, -17.5, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else if (charKind === 'mouse') {
        // Cute thin pink mouse tail
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(backDir * 10, -9);
        ctx.quadraticCurveTo(backDir * 21, -13 + tailWave, backDir * 19, -20 + tailWave);
        ctx.stroke();

        // Big round ears with pink inner
        ctx.fillStyle = '#CBD5E1';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-10.5, -30, 7, 0, Math.PI * 2);
        ctx.arc(10.5, -30, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F9A8D4';
        ctx.beginPath();
        ctx.arc(-10.5, -30, 4, 0, Math.PI * 2);
        ctx.arc(10.5, -30, 4, 0, Math.PI * 2);
        ctx.fill();

        // Pink feet
        ctx.fillStyle = '#F9A8D4';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        drawRoundedRect(-9, -6, 7.5, 6, 3);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(1.5, -6, 7.5, 6, 3);
        ctx.fill();
        ctx.stroke();

        // Pearl-gray chubby mouse body
        ctx.fillStyle = p.isInRain ? '#CBD5E1' : '#E2E8F0';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        drawRoundedRect(-13, -31, 26, 26, 12);
        ctx.fill();
        ctx.stroke();

        // Soft tummy & blush cheeks
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(0, -11, 7.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FB7185';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(-7.5 + eyeOffset * 0.4, -18, 2.8, 0, Math.PI * 2);
        ctx.arc(7.5 + eyeOffset * 0.4, -18, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Eyes
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-4.2 + eyeOffset, -22, 2.1, 0, Math.PI * 2);
        ctx.arc(4.2 + eyeOffset, -22, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-4.8 + eyeOffset, -22.7, 0.85, 0, Math.PI * 2);
        ctx.arc(3.6 + eyeOffset, -22.7, 0.85, 0, Math.PI * 2);
        ctx.fill();

        // Pink nose & whiskers
        ctx.fillStyle = '#F472B6';
        ctx.beginPath();
        ctx.arc(eyeOffset, -18.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-11 + eyeOffset * 0.3, -18.5);
        ctx.lineTo(-6.5 + eyeOffset * 0.3, -18.5);
        ctx.moveTo(11 + eyeOffset * 0.3, -18.5);
        ctx.lineTo(6.5 + eyeOffset * 0.3, -18.5);
        ctx.stroke();
      } else if (charKind === 'cat') {
        // Swaying cat tail
        ctx.strokeStyle = '#EA580C';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(backDir * 9, -10);
        ctx.quadraticCurveTo(backDir * 21, -15 + tailWave, backDir * 17, -25 + tailWave);
        ctx.stroke();

        // Pointed cat ears
        ctx.fillStyle = '#FDBA74';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-11, -27);
        ctx.lineTo(-12, -37);
        ctx.lineTo(-3, -31);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(11, -27);
        ctx.lineTo(12, -37);
        ctx.lineTo(3, -31);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Little paws
        ctx.fillStyle = '#FFFBEB';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        drawRoundedRect(-10, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(2, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();

        // Warm peach-cream tabby body
        ctx.fillStyle = p.isInRain ? '#FDBA74' : '#FED7AA';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        drawRoundedRect(-13, -32, 26, 27, 11);
        ctx.fill();
        ctx.stroke();

        // Forehead tabby stripes
        ctx.fillStyle = '#EA580C';
        drawRoundedRect(-1.5, -31, 3, 4.5, 1.5);
        ctx.fill();
        drawRoundedRect(-6, -30.5, 2.5, 3.5, 1);
        ctx.fill();
        drawRoundedRect(3.5, -30.5, 2.5, 3.5, 1);
        ctx.fill();

        // Cream muzzle & cheeks
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.ellipse(0, -13, 8, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FB7185';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(-7.5 + eyeOffset * 0.4, -18.5, 2.6, 0, Math.PI * 2);
        ctx.arc(7.5 + eyeOffset * 0.4, -18.5, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Eyes
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-4.5 + eyeOffset, -22.5, 2.2, 0, Math.PI * 2);
        ctx.arc(4.5 + eyeOffset, -22.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-5.1 + eyeOffset, -23.2, 0.85, 0, Math.PI * 2);
        ctx.arc(3.9 + eyeOffset, -23.2, 0.85, 0, Math.PI * 2);
        ctx.fill();

        // Triangle nose + cat mouth + whiskers
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.moveTo(eyeOffset, -18);
        ctx.lineTo(-1.8 + eyeOffset, -20);
        ctx.lineTo(1.8 + eyeOffset, -20);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(-1.8 + eyeOffset, -17, 1.8, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(1.8 + eyeOffset, -17, 1.8, 0, Math.PI);
        ctx.stroke();
      } else {
        // Cute Maltese (말티즈)! Fluffy wagging white tail
        const furBase = p.isInRain ? '#E0F2FE' : '#FFFFFF';
        const furShade = p.isInRain ? '#BAE6FD' : '#F1F5F9';

        // Fluffy curled tail
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 6.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(backDir * 10, -11);
        ctx.quadraticCurveTo(backDir * 18, -15 + tailWave * 1.1, backDir * 15, -22 + tailWave * 1.1);
        ctx.stroke();
        ctx.strokeStyle = furBase;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Fluffy white paws
        ctx.fillStyle = furBase;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        drawRoundedRect(-10, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(2, -6, 8, 6, 3);
        ctx.fill();
        ctx.stroke();

        // Fluffy drooping white Maltese ears
        ctx.fillStyle = furShade;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(-13.8, -21, 4.3, 8.2, 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(13.8, -21, 4.3, 8.2, -0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Snowy white fluffy body/head
        ctx.fillStyle = furBase;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        drawRoundedRect(-13, -32, 26, 27, 12);
        ctx.fill();
        ctx.stroke();

        // Soft fluffy cheek puffs
        ctx.fillStyle = furBase;
        ctx.beginPath();
        ctx.arc(-11, -17, 4.2, 0, Math.PI * 2);
        ctx.arc(11, -17, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Soft lower fluff shading
        ctx.fillStyle = furShade;
        ctx.beginPath();
        ctx.ellipse(0, -11, 9.5, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Topknot fluffy tuft
        ctx.fillStyle = furBase;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, -33.5, 4.8, 3.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cute coral-red ribbon bow on topknot
        ctx.fillStyle = '#FB7185';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -32.2);
        ctx.lineTo(-5.2, -35.2);
        ctx.quadraticCurveTo(-6.6, -32.2, -5.2, -29.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -32.2);
        ctx.lineTo(5.2, -35.2);
        ctx.quadraticCurveTo(6.6, -32.2, 5.2, -29.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.arc(0, -32.2, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rosy blush
        ctx.fillStyle = '#FDA4AF';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(-7.5 + eyeOffset * 0.4, -18.2, 2.6, 0, Math.PI * 2);
        ctx.arc(7.5 + eyeOffset * 0.4, -18.2, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Big glossy black Maltese eyes
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-4.3 + eyeOffset, -23, 2.45, 0, Math.PI * 2);
        ctx.arc(4.3 + eyeOffset, -23, 2.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-5 + eyeOffset, -23.9, 0.95, 0, Math.PI * 2);
        ctx.arc(3.6 + eyeOffset, -23.9, 0.95, 0, Math.PI * 2);
        ctx.fill();

        // Black button nose
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.ellipse(eyeOffset, -19.2, 2.2, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Happy little pink tongue & smile
        ctx.fillStyle = '#FB7185';
        ctx.beginPath();
        ctx.arc(eyeOffset, -15.5, 1.9, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(-1.7 + eyeOffset, -16.8, 1.6, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(1.7 + eyeOffset, -16.8, 1.6, 0, Math.PI);
        ctx.stroke();
      }

      // Accumulated Snow Cap piled on top of the player's head!
      if (p.snowStack > 0.02) {
        const pileH = 3.5 + p.snowStack * 9.5;
        const pileW = 19 + p.snowStack * 9;
        const topBaseY = -31;

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-pileW / 2, topBaseY);
        ctx.quadraticCurveTo(-pileW * 0.35, topBaseY - pileH * 1.15, -pileW * 0.1, topBaseY - pileH * 0.85);
        ctx.quadraticCurveTo(0, topBaseY - pileH * 1.35, pileW * 0.14, topBaseY - pileH * 0.9);
        ctx.quadraticCurveTo(pileW * 0.38, topBaseY - pileH * 1.1, pileW / 2, topBaseY);
        ctx.quadraticCurveTo(0, topBaseY + 2.5, -pileW / 2, topBaseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Soft icy shadow rim
        ctx.fillStyle = '#BAE6FD';
        ctx.beginPath();
        ctx.ellipse(0, topBaseY + 0.5, pileW * 0.38, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Blue rain shimmer border when soaked
      if (p.isInRain) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.lineWidth = 2;
        drawRoundedRect(-15, -33, 30, 29, 13);
        ctx.stroke();
      }

      ctx.restore();

      const snowOffsetY = p.snowStack > 0.02 ? p.snowStack * 11 : 0;

      // Draw Jump Charge Gauge directly above player when charging!
      if (p.isCharging) {
        const ratio = Math.min(1, p.chargeTimer / PHYSICS.maxChargeSec);
        const barW = 46;
        const barH = 8;
        const bx = cx - barW / 2;
        const barY = p.y - 18 - snowOffsetY;

        ctx.fillStyle = '#0F172A';
        drawRoundedRect(bx - 2, barY - 2, barW + 4, barH + 4, 5);
        ctx.fill();

        const fillColor =
          p.isInRain || p.snowStack > 0.25
            ? '#38BDF8'
            : ratio < 0.45
              ? '#22C55E'
              : ratio < 0.85
                ? '#FACC15'
                : '#EF4444';
        ctx.fillStyle = fillColor;
        drawRoundedRect(bx, barY, Math.max(4, barW * ratio), barH, 3);
        ctx.fill();
      }

      // Draw Player ID in crisp white text directly above the character!
      const displayId = playerIdRef.current.trim() || '점프왕';
      const idY = (p.isCharging ? p.y - 28 : p.y - 11) - snowOffsetY;
      ctx.font = '700 12px "IBM Plex Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(displayId, cx, idY);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(displayId, cx, idY);

      // Clear weather nerf indicator above the ID
      if (p.isInRain) {
        ctx.font = '700 11px "IBM Plex Sans KR", sans-serif';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3.5;
        const rainLabel = `빗속 점프 약화 (${p.rainSoakTimer.toFixed(1)}s)`;
        ctx.strokeText(rainLabel, cx, idY - 15);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillText(rainLabel, cx, idY - 15);
      } else if (p.snowStack > 0.02) {
        ctx.font = '700 11px "IBM Plex Sans KR", sans-serif';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3.5;
        const snowPct = Math.round(p.snowStack * 100);
        const snowLabel = `눈 쌓임 ${snowPct}% · 모닥불로 녹이기`;
        ctx.strokeText(snowLabel, cx, idY - 15);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillText(snowLabel, cx, idY - 15);
      }
      ctx.textAlign = 'left';

      // Floating notices (checkpoints / spike hits)
      for (const n of sim.notices) {
        const alpha = Math.max(0, 1 - n.life / n.maxLife);
        ctx.globalAlpha = alpha;
        ctx.font = '700 13px "IBM Plex Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 4;
        ctx.strokeText(n.text, n.x, n.y);
        ctx.fillStyle = n.color;
        ctx.fillText(n.text, n.x, n.y);
        ctx.textAlign = 'left';
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // Screen-space Top Warning Indicators for incoming falling sky hazards
      for (const hz of sim.fallingHazards) {
        if (hz.state !== 'warning') continue;
        const pulse = 0.65 + 0.35 * Math.sin(sim.worldTime * 22);
        // Dashed drop guide line
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.42 * pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(hz.x, 38);
        ctx.lineTo(hz.x, 195);
        ctx.stroke();
        ctx.setLineDash([]);

        // Warning triangle badge at top edge
        ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hz.x, 14);
        ctx.lineTo(hz.x - 13, 36);
        ctx.lineTo(hz.x + 13, 36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', hz.x, 33);
        ctx.textAlign = 'left';
      }

      // Red impact flash overlay
      if (sim.hitFlashTimer > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${sim.hitFlashTimer * 1.1})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      // Vertical Altitude Progress Bar on right edge of canvas (clean HUD rail)
      const railX = CANVAS_WIDTH - 16;
      const railTop = 44;
      const railH = CANVAS_HEIGHT - 88;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      drawRoundedRect(railX - 3, railTop, 6, railH, 3);
      ctx.fill();

      // Checkpoints ticks on rail
      sim.checkpoints.forEach((cp, idx) => {
        const ty = railTop + railH * (1 - cp.heightMeters / 100);
        ctx.fillStyle = idx <= sim.checkpointIndex ? '#34D399' : '#CBD5E1';
        ctx.beginPath();
        ctx.arc(railX, ty, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Player position dot on rail
      const curMeters = yToHeightMeters(p.y + PLAYER_HEIGHT);
      const pyRail = railTop + railH * (1 - curMeters / 100);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(railX, pyRail, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      updateSimulation(dt);
      render();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inputRef]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="block h-full w-auto max-w-full aspect-[480/680] rounded-xl border-2 border-slate-800 bg-sky-400 shadow-xl"
    />
  );
};
