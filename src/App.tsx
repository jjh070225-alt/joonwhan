import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Flag,
  Home,
  RotateCcw,
  Snowflake,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { GameCanvas } from './components/GameCanvas';
import { GhostScareOverlay } from './components/GhostScareOverlay';
import { StartScreen } from './components/StartScreen';
import { soundEngine } from './game/sound';
import {
  BestRecord,
  CharacterId,
  GameStatus,
  HudSnapshot,
  InputState,
  PlayerProfile,
  StageBestRecords,
  StageId,
} from './game/types';

const LEGACY_STORAGE_KEY = 'sky_jumpmap_best_v1';
const STORAGE_KEY = 'sky_jumpmap_best_v2';
const PROFILE_STORAGE_KEY = 'sky_jumpmap_profile_v1';

const CHARACTER_OPTIONS: Array<{ id: CharacterId; label: string }> = [
  { id: 'monkey', label: '원숭이' },
  { id: 'hamster', label: '햄스터' },
  { id: 'pig', label: '돼지' },
  { id: 'gorilla', label: '고릴라' },
  { id: 'mouse', label: '쥐' },
  { id: 'cat', label: '고양이' },
  { id: 'dog', label: '말티즈' },
];

const VALID_CHARACTERS = new Set<CharacterId>(CHARACTER_OPTIONS.map((c) => c.id));

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { playerId: '점프왕', character: 'monkey', stage: 1 };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const validChar: CharacterId =
      parsed.character && VALID_CHARACTERS.has(parsed.character)
        ? parsed.character
        : 'monkey';
    const validStage: StageId = parsed.stage === 2 ? 2 : 1;
    return {
      playerId: typeof parsed.playerId === 'string' && parsed.playerId.trim() ? parsed.playerId : '점프왕',
      character: validChar,
      stage: validStage,
    };
  } catch {
    return { playerId: '점프왕', character: 'monkey', stage: 1 };
  }
}

function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeBestRecord(raw?: Partial<BestRecord>): BestRecord {
  return {
    bestHeight: typeof raw?.bestHeight === 'number' ? raw.bestHeight : 0,
    bestTimeMs: typeof raw?.bestTimeMs === 'number' ? raw.bestTimeMs : null,
  };
}

function loadBestRecords(): StageBestRecords {
  const empty: StageBestRecords = {
    1: { bestHeight: 0, bestTimeMs: null },
    2: { bestHeight: 0, bestTimeMs: null },
  };
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<Record<'1' | '2', Partial<BestRecord>>>;
      return {
        1: sanitizeBestRecord(parsed['1']),
        2: sanitizeBestRecord(parsed['2']),
      };
    }
    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy) as Partial<BestRecord>;
      return {
        1: sanitizeBestRecord(parsedLegacy),
        2: { bestHeight: 0, bestTimeMs: null },
      };
    }
    return empty;
  } catch {
    return empty;
  }
}

function saveBestRecords(records: StageBestRecords): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

function formatTimeMs(ms: number): string {
  const totalTenths = Math.floor(ms / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

export default function App() {
  const [status, setStatus] = useState<GameStatus>('TITLE_MENU');
  const [resetSignal, setResetSignal] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [ghostScareVisible, setGhostScareVisible] = useState(false);
  const ghostScareTimerRef = useRef<number | null>(null);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [bestRecords, setBestRecords] = useState<StageBestRecords>(() => loadBestRecords());
  const [victoryInfo, setVictoryInfo] = useState<{
    stage: StageId;
    elapsedMs: number;
    spikeHits: number;
    isNewTimeRecord: boolean;
  } | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    stage: profile.stage,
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

  const updateProfile = useCallback((patch: Partial<PlayerProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      saveProfile(next);
      return next;
    });
  }, []);

  // Track keyboard and touch separately so releasing one does not cancel the other
  const keyInputRef = useRef<InputState>({ left: false, right: false, jumpHeld: false });
  const touchInputRef = useRef<InputState>({ left: false, right: false, jumpHeld: false });
  const combinedInputRef = useRef<InputState>({ left: false, right: false, jumpHeld: false });

  const [touchVisual, setTouchVisual] = useState<InputState>({
    left: false,
    right: false,
    jumpHeld: false,
  });

  const syncCombinedInput = useCallback(() => {
    combinedInputRef.current.left = keyInputRef.current.left || touchInputRef.current.left;
    combinedInputRef.current.right = keyInputRef.current.right || touchInputRef.current.right;
    combinedInputRef.current.jumpHeld =
      keyInputRef.current.jumpHeld || touchInputRef.current.jumpHeld;
  }, []);

  const clearInputs = useCallback(() => {
    keyInputRef.current = { left: false, right: false, jumpHeld: false };
    touchInputRef.current = { left: false, right: false, jumpHeld: false };
    combinedInputRef.current = { left: false, right: false, jumpHeld: false };
    setTouchVisual({ left: false, right: false, jumpHeld: false });
  }, []);

  const triggerGhostScare = useCallback(() => {
    if (ghostScareTimerRef.current !== null) {
      window.clearTimeout(ghostScareTimerRef.current);
    }
    setGhostScareVisible(true);
    ghostScareTimerRef.current = window.setTimeout(() => {
      setGhostScareVisible(false);
      ghostScareTimerRef.current = null;
    }, 1100);
  }, []);

  useEffect(() => {
    return () => {
      if (ghostScareTimerRef.current !== null) {
        window.clearTimeout(ghostScareTimerRef.current);
      }
    };
  }, []);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    clearInputs();
    setGhostScareVisible(false);
    setVictoryInfo(null);
    setResetSignal((n) => n + 1);
    setStatus('PLAYING');
  }, [clearInputs]);

  const restartGame = useCallback(() => {
    soundEngine.unlock();
    clearInputs();
    setGhostScareVisible(false);
    setVictoryInfo(null);
    setResetSignal((n) => n + 1);
    setStatus('PLAYING');
  }, [clearInputs]);

  const openMenu = useCallback(() => {
    clearInputs();
    setGhostScareVisible(false);
    setVictoryInfo(null);
    setStatus('TITLE_MENU');
  }, [clearInputs]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.enabled = next;
      if (next) soundEngine.unlock();
      return next;
    });
  }, []);

  const handleHudUpdate = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
    setBestRecords((prev) => {
      const cur = prev[snapshot.stage];
      if (snapshot.heightMeters > cur.bestHeight) {
        const updated: StageBestRecords = {
          ...prev,
          [snapshot.stage]: {
            ...cur,
            bestHeight: Number(snapshot.heightMeters.toFixed(1)),
          },
        };
        saveBestRecords(updated);
        return updated;
      }
      return prev;
    });
  }, []);

  const handleVictory = useCallback(
    (elapsedMs: number, spikeHits: number) => {
      clearInputs();
      const activeStage = profile.stage;
      setBestRecords((prev) => {
        const cur = prev[activeStage];
        const isNewTimeRecord = cur.bestTimeMs === null || elapsedMs < cur.bestTimeMs;
        const updated: StageBestRecords = {
          ...prev,
          [activeStage]: {
            bestHeight: 100,
            bestTimeMs: isNewTimeRecord ? Math.round(elapsedMs) : cur.bestTimeMs,
          },
        };
        saveBestRecords(updated);
        setVictoryInfo({
          stage: activeStage,
          elapsedMs,
          spikeHits,
          isNewTimeRecord,
        });
        return updated;
      });
      setStatus('VICTORY');
    },
    [clearInputs, profile.stage]
  );

  const goToNextStage = useCallback(() => {
    soundEngine.unlock();
    clearInputs();
    setGhostScareVisible(false);
    setVictoryInfo(null);
    updateProfile({ stage: 2 });
    setResetSignal((n) => n + 1);
    setStatus('PLAYING');
  }, [clearInputs, updateProfile]);

  // Global keyboard listeners (uses e.code so Korean IME never blocks A/D/Space)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
        if (e.code === 'Enter') {
          (document.activeElement as HTMLElement).blur();
        }
        return;
      }

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (status === 'TITLE_MENU' && (e.code === 'Space' || e.code === 'Enter')) {
        if (!e.repeat) startGame();
        return;
      }

      if (e.code === 'KeyR' && !e.repeat && (status === 'PLAYING' || status === 'VICTORY')) {
        restartGame();
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keyInputRef.current.left = true;
        syncCombinedInput();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keyInputRef.current.right = true;
        syncCombinedInput();
      } else if (e.code === 'Space') {
        soundEngine.unlock();
        keyInputRef.current.jumpHeld = true;
        syncCombinedInput();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keyInputRef.current.left = false;
        syncCombinedInput();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keyInputRef.current.right = false;
        syncCombinedInput();
      } else if (e.code === 'Space') {
        keyInputRef.current.jumpHeld = false;
        syncCombinedInput();
      }
    };

    const onBlur = () => {
      clearInputs();
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [clearInputs, restartGame, startGame, status, syncCombinedInput]);

  const setTouchControl = (key: keyof InputState, active: boolean) => {
    if (active) soundEngine.unlock();
    touchInputRef.current[key] = active;
    syncCombinedInput();
    setTouchVisual({ ...touchInputRef.current });
  };

  const chargePercent = Math.round(hud.chargeRatio * 100);
  const snowPercent = Math.round(hud.snowStack * 100);
  const currentBest = bestRecords[profile.stage];

  if (status === 'TITLE_MENU') {
    return (
      <StartScreen
        profile={profile}
        bestRecords={bestRecords}
        soundEnabled={soundEnabled}
        characterOptions={CHARACTER_OPTIONS}
        formatTimeMs={formatTimeMs}
        onUpdateProfile={updateProfile}
        onToggleSound={toggleSound}
        onStartGame={startGame}
      />
    );
  }

  return (
    <div className="flex h-dvh w-full flex-col items-center justify-between overflow-hidden bg-slate-950 px-3 py-2.5 sm:px-6 sm:py-4">
      {/* Top Arcade HUD Header */}
      <header className="flex w-full max-w-[540px] shrink-0 items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 shadow-lg">
        {/* Metrics strip: Current Height, Timer, Best Record */}
        <div className="flex items-center gap-3.5 sm:gap-5">
          <div>
            <div className="text-[11px] font-medium text-slate-400 whitespace-nowrap">현재 높이</div>
            <div className="font-mono-tabular text-base font-bold text-amber-400 sm:text-lg">
              {hud.heightMeters.toFixed(1)}m
            </div>
          </div>

          <div className="h-7 w-px bg-slate-800" aria-hidden="true" />

          <div>
            <div className="text-[11px] font-medium text-slate-400 whitespace-nowrap">경과 시간</div>
            <div className="font-mono-tabular text-base font-bold text-slate-50 sm:text-lg">
              {formatTimeMs(hud.elapsedMs)}
            </div>
          </div>

          <div className="h-7 w-px bg-slate-800" aria-hidden="true" />

          <div>
            <div className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
              {profile.stage}단계 최고
            </div>
            <div className="font-mono-tabular text-sm font-bold text-emerald-400 sm:text-base whitespace-nowrap">
              {currentBest.bestTimeMs !== null
                ? `${formatTimeMs(currentBest.bestTimeMs)}`
                : `${currentBest.bestHeight.toFixed(1)}m`}
            </div>
          </div>
        </div>

        {/* Utility Actions: Profile Menu + Sound Toggle + Restart */}
        <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
          <button
            type="button"
            onClick={openMenu}
            aria-label="시작 화면으로"
            title="시작 화면으로"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <Home className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
            title={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={restartGame}
            className="flex h-10 items-center gap-1.5 rounded-lg bg-amber-400 px-3 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap shrink-0 sm:px-3.5 sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>다시 시작</span>
          </button>
        </div>
      </header>

      {/* Main Playfield Viewport */}
      <main className="relative my-2 flex min-h-0 w-full max-w-[540px] flex-1 items-center justify-center">
        <GameCanvas
          stage={profile.stage}
          status={status}
          resetSignal={resetSignal}
          character={profile.character}
          playerId={profile.playerId}
          inputRef={combinedInputRef}
          onHudUpdate={handleHudUpdate}
          onVictory={handleVictory}
          onGhostScare={triggerGhostScare}
        />

        {/* Subtle Top Stage, Checkpoint & Weather Status Inside Canvas */}
        {status === 'PLAYING' && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-md bg-slate-950/75 px-2.5 py-1 text-xs font-medium text-slate-100 backdrop-blur-xs">
            {hud.isInRain ? (
              <>
                <CloudRain className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                <span className="font-mono-tabular text-sky-300 font-semibold whitespace-nowrap">
                  비 맞음 · 점프 약화 ({hud.rainSoakSec.toFixed(1)}s)
                </span>
              </>
            ) : snowPercent > 1 ? (
              <>
                <Snowflake className="h-3.5 w-3.5 text-sky-200 shrink-0" />
                <span className="font-mono-tabular text-sky-200 font-semibold whitespace-nowrap">
                  눈 쌓임 {snowPercent}% · 모닥불 찾기
                </span>
              </>
            ) : (
              <>
                <Flag className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span className="whitespace-nowrap">
                  {profile.stage === 2 ? '2단계 얼음왕국' : '1단계'} · {hud.checkpointLabel}
                </span>
              </>
            )}
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-300 whitespace-nowrap">목표 100m</span>
          </div>
        )}

        {/* Victory Overlay */}
        {status === 'VICTORY' && victoryInfo && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-xl border border-amber-400/50 bg-slate-900 p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/15 text-amber-400">
                <Trophy className="h-6 w-6" />
              </div>

              <h2 className="font-display mt-3 text-3xl text-white">
                {victoryInfo.stage === 2 ? '얼음왕국 정상 정복!' : '1단계 정상 정복!'}
              </h2>
              <p className="mt-1 text-sm text-emerald-400 font-semibold">
                {victoryInfo.isNewTimeRecord
                  ? `${profile.playerId.trim() || '점프왕'} 님, 새로운 최단 시간 기록!`
                  : `${profile.playerId.trim() || '점프왕'} 님, 꼭대기 깃발에 도착했습니다.`}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-slate-800 bg-slate-950/80 p-3.5">
                <div>
                  <div className="text-xs text-slate-400">완주 시간</div>
                  <div className="font-mono-tabular mt-0.5 text-xl font-bold text-amber-400">
                    {formatTimeMs(victoryInfo.elapsedMs)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">함정 충돌</div>
                  <div className="font-mono-tabular mt-0.5 text-xl font-bold text-slate-100">
                    {victoryInfo.spikeHits}회
                  </div>
                </div>
              </div>

              {victoryInfo.stage === 1 && (
                <button
                  type="button"
                  onClick={goToNextStage}
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-400 px-3 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-300 active:scale-[0.98]"
                >
                  <Snowflake className="h-4 w-4" />
                  <span>2단계 · 얼음왕국 도전하기</span>
                </button>
              )}

              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={openMenu}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 text-sm font-bold text-slate-100 transition-colors hover:bg-slate-700"
                >
                  <Home className="h-4 w-4" />
                  <span>시작 화면</span>
                </button>
                <button
                  type="button"
                  onClick={restartGame}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 active:scale-[0.98]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>다시 도전</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Touch & Arcade Control Bar (always available for mobile & mouse testing) */}
      <footer className="flex w-full max-w-[540px] shrink-0 items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-2.5 shadow-lg">
        {/* Left / Right Directional Touch Pad */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="왼쪽 이동"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setTouchControl('left', true);
            }}
            onPointerUp={() => setTouchControl('left', false)}
            onPointerCancel={() => setTouchControl('left', false)}
            className={`flex h-14 w-16 touch-none select-none items-center justify-center rounded-lg border-2 font-bold transition-transform active:scale-95 sm:w-20 ${
              touchVisual.left
                ? 'border-sky-300 bg-sky-500 text-slate-950'
                : 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
            }`}
          >
            <ChevronLeft className="h-7 w-7" />
          </button>

          <button
            type="button"
            aria-label="오른쪽 이동"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setTouchControl('right', true);
            }}
            onPointerUp={() => setTouchControl('right', false)}
            onPointerCancel={() => setTouchControl('right', false)}
            className={`flex h-14 w-16 touch-none select-none items-center justify-center rounded-lg border-2 font-bold transition-transform active:scale-95 sm:w-20 ${
              touchVisual.right
                ? 'border-sky-300 bg-sky-500 text-slate-950'
                : 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
            }`}
          >
            <ChevronRight className="h-7 w-7" />
          </button>
        </div>

        {/* Center Charge Gauge Indicator (visible on wider screens) */}
        <div className="hidden flex-1 flex-col gap-1 px-2 sm:flex">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
            <span className={hud.isInRain || snowPercent > 1 ? 'text-sky-300' : ''}>
              {hud.isInRain
                ? '점프 약화 (빗속)'
                : snowPercent > 1
                  ? `눈 쌓임 (${snowPercent}%)`
                  : '점프 파워'}
            </span>
            <span className="font-mono-tabular text-slate-200">{chargePercent}%</span>
          </div>
          <svg
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800"
            aria-hidden="true"
          >
            <rect
              x="0"
              y="0"
              width={chargePercent}
              height="10"
              rx="5"
              className={
                hud.isInRain || snowPercent > 25
                  ? 'fill-sky-400'
                  : hud.chargeRatio > 0.82
                    ? 'fill-red-500'
                    : hud.chargeRatio > 0.45
                      ? 'fill-amber-400'
                      : 'fill-emerald-400'
              }
            />
          </svg>
        </div>

        {/* Right Jump Touch Button with Live Charge Fill */}
        <button
          type="button"
          aria-label="점프 (길게 누르면 파워 충전)"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setTouchControl('jumpHeld', true);
          }}
          onPointerUp={() => setTouchControl('jumpHeld', false)}
          onPointerCancel={() => setTouchControl('jumpHeld', false)}
          className={`relative flex h-14 min-w-[132px] flex-1 touch-none select-none items-center justify-center overflow-hidden rounded-lg border-2 px-4 font-bold transition-transform active:scale-95 sm:flex-none sm:min-w-[152px] ${
            touchVisual.jumpHeld || hud.isCharging
              ? 'border-amber-300 bg-amber-500 text-slate-950'
              : 'border-amber-400/70 bg-amber-400 text-slate-950 hover:bg-amber-300'
          }`}
        >
          {/* Live charge fill overlay inside touch button */}
          <svg
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <rect x="0" y="0" width={chargePercent} height="10" className="fill-white/35" />
          </svg>
          <span className="relative z-10 flex items-center gap-1.5 text-sm whitespace-nowrap sm:text-base">
            <Zap className="h-4 w-4 fill-current" />
            <span>{hud.isCharging ? `충전 ${chargePercent}%` : '점프 (꾹)'}</span>
          </span>
        </button>
      </footer>

      <GhostScareOverlay visible={ghostScareVisible} />
    </div>
  );
}
