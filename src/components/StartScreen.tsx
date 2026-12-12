import React from 'react';
import {
  CloudRain,
  Flame,
  Flag,
  Ghost,
  Play,
  Skull,
  Snowflake,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CharacterId,
  PlayerProfile,
  StageBestRecords,
  StageId,
} from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';

export interface CharacterOption {
  id: CharacterId;
  label: string;
}

interface StartScreenProps {
  profile: PlayerProfile;
  bestRecords: StageBestRecords;
  soundEnabled: boolean;
  characterOptions: CharacterOption[];
  formatTimeMs: (ms: number) => string;
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
  onToggleSound: () => void;
  onStartGame: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  profile,
  bestRecords,
  soundEnabled,
  characterOptions,
  formatTimeMs,
  onUpdateProfile,
  onToggleSound,
  onStartGame,
}) => {
  const displayId = profile.playerId.trim() || '점프왕';
  const isIceStage = profile.stage === 2;
  const activeBest = bestRecords[profile.stage];

  const selectStage = (stage: StageId) => {
    onUpdateProfile({ stage });
  };

  return (
    <div
      className={`relative flex min-h-dvh w-full flex-col items-center justify-center overflow-x-hidden overflow-y-auto px-3 py-4 sm:px-6 sm:py-6 ${
        isIceStage
          ? 'bg-gradient-to-b from-slate-950 via-cyan-900 to-sky-400'
          : 'bg-gradient-to-b from-slate-950 via-sky-900 to-sky-600'
      }`}
    >
      {/* Decorative Arcade Sky Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute top-8 left-[12%] h-1.5 w-1.5 rounded-full bg-amber-200/80" />
        <div className="absolute top-16 left-[28%] h-1 w-1 rounded-full bg-white/70" />
        <div className="absolute top-10 right-[18%] h-2 w-2 rounded-full bg-cyan-200/80" />
        <div className="absolute top-24 right-[32%] h-1 w-1 rounded-full bg-sky-100/80" />

        <svg
          viewBox="0 0 200 70"
          className="absolute top-14 -left-8 w-44 text-white/15 sm:left-8 sm:w-56"
        >
          <path
            d="M35 55 H165 C180 55 188 45 185 33 C182 22 170 18 160 22 C154 8 138 2 122 8 C112 0 92 2 84 14 C72 10 56 16 52 28 C38 26 24 34 24 46 C24 52 29 55 35 55 Z"
            fill="currentColor"
          />
        </svg>
        <svg
          viewBox="0 0 200 70"
          className="absolute top-24 -right-10 w-48 text-white/15 sm:right-10 sm:w-64"
        >
          <path
            d="M35 55 H165 C180 55 188 45 185 33 C182 22 170 18 160 22 C154 8 138 2 122 8 C112 0 92 2 84 14 C72 10 56 16 52 28 C38 26 24 34 24 46 C24 52 29 55 35 55 Z"
            fill="currentColor"
          />
        </svg>

        <div
          className={`absolute inset-x-0 bottom-0 h-16 border-t-4 ${
            isIceStage
              ? 'border-sky-200/50 bg-sky-200/30'
              : 'border-emerald-400/40 bg-emerald-600/40'
          }`}
        />
      </div>

      {/* Main Dedicated Start Card */}
      <section className="relative z-10 w-full max-w-[470px] rounded-2xl border-2 border-slate-800 bg-slate-900/95 p-5 shadow-2xl backdrop-blur-sm sm:p-6">
        {/* Top Utility Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-400">
            <Flag className="h-3.5 w-3.5 text-amber-400" />
            <span>0m → 100m 수직 등반 아케이드</span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
            title={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
        </div>

        {/* Hero Title & Live Character Stage Preview */}
        <div
          className={`mt-3 flex items-center justify-between gap-4 rounded-xl border border-slate-800 px-4 py-3 ${
            isIceStage
              ? 'bg-gradient-to-b from-cyan-950/90 to-slate-950/95'
              : 'bg-gradient-to-b from-sky-950/90 to-slate-950/95'
          }`}
        >
          <div className="min-w-0 text-left">
            <h1 className="font-display text-3xl tracking-tight text-white sm:text-4xl">
              스카이 점프맵
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {isIceStage
                ? '미끄러운 빙판과 눈구름을 뚫고 얼음왕국 정상에 오르세요!'
                : '비구름, 도깨비, 비행 귀신을 피해 100m 깃발까지 올라가세요!'}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs">
              <span className="flex items-center gap-1 font-semibold text-emerald-400">
                <Trophy className="h-3.5 w-3.5" />
                <span className="font-mono-tabular">
                  {activeBest.bestTimeMs !== null
                    ? `${profile.stage}단계 최단 ${formatTimeMs(activeBest.bestTimeMs)}`
                    : `${profile.stage}단계 최고 ${activeBest.bestHeight.toFixed(1)}m`}
                </span>
              </span>
            </div>
          </div>

          {/* Live Character Preview on Stage-themed Platform */}
          <div
            className={`flex shrink-0 flex-col items-center justify-end rounded-xl border border-slate-700/80 px-3.5 pt-2.5 pb-2 ${
              isIceStage ? 'bg-cyan-400/15' : 'bg-sky-500/15'
            }`}
          >
            <span className="max-w-[84px] truncate text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              {displayId}
            </span>
            <CharacterAvatar character={profile.character} className="mt-0.5 h-12 w-12" />
            <div
              className={`mt-0.5 h-2 w-14 rounded-sm border border-slate-950 ${
                isIceStage ? 'bg-sky-300' : 'bg-emerald-500'
              }`}
            />
          </div>
        </div>

        {/* Stage Selection (Stage 1 vs Stage 2 Ice Kingdom) */}
        <div className="mt-3.5">
          <div className="text-xs font-semibold text-slate-300">스테이지 선택</div>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => selectStage(1)}
              className={`flex flex-col items-start rounded-xl border-2 px-3 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                profile.stage === 1
                  ? 'border-amber-400 bg-amber-400/15 text-white'
                  : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Sun className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span className="whitespace-nowrap">1단계 · 하늘 모험</span>
              </div>
              <span className="mt-0.5 text-[10px] text-slate-400">
                비구름 · 일반/이동 발판
              </span>
            </button>

            <button
              type="button"
              onClick={() => selectStage(2)}
              className={`flex flex-col items-start rounded-xl border-2 px-3 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                profile.stage === 2
                  ? 'border-sky-400 bg-sky-400/15 text-white'
                  : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Snowflake className="h-3.5 w-3.5 text-sky-300 shrink-0" />
                <span className="whitespace-nowrap">2단계 · 얼음왕국</span>
              </div>
              <span className="mt-0.5 text-[10px] text-sky-300/90">
                미끄러운 빙판 · 눈구름 · 모닥불
              </span>
            </button>
          </div>
        </div>

        {/* Player ID Input */}
        <div className="mt-3.5">
          <label
            htmlFor="start-player-id"
            className="block text-xs font-semibold text-slate-300"
          >
            내 아이디 (캐릭터 위에 하얀 글씨로 표시)
          </label>
          <input
            id="start-player-id"
            type="text"
            maxLength={12}
            value={profile.playerId}
            onChange={(e) => onUpdateProfile({ playerId: e.target.value })}
            placeholder="아이디 입력 (최대 12자)"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        {/* 7 Animal Character Selector */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">캐릭터 선택</span>
            <span className="text-[11px] font-medium text-amber-300">
              {characterOptions.find((c) => c.id === profile.character)?.label} 선택됨
            </span>
          </div>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5 sm:gap-2">
            {characterOptions.map((opt) => {
              const selected = profile.character === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateProfile({ character: opt.id })}
                  className={`flex flex-col items-center gap-0.5 rounded-xl border-2 px-1.5 py-1.5 text-[11px] font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                    selected
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300 shadow-sm'
                      : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-slate-700 hover:bg-slate-800/70'
                  }`}
                >
                  <CharacterAvatar character={opt.id} className="h-8 w-8" />
                  <span className="whitespace-nowrap">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage-Contextual Obstacle Guide */}
        <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 text-[11px] text-slate-200">
          {isIceStage ? (
            <>
              <div className="flex items-center gap-2">
                <Snowflake className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                <span>빙판 바닥 · 눈 맞으면 눈 쌓임</span>
              </div>
              <div className="flex items-center gap-2">
                <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                <span>모닥불 먹으면 쌓인 눈 제거!</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>이동 발판 · 1초 소멸 발판</span>
              </div>
              <div className="flex items-center gap-2">
                <CloudRain className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>비구름 맞으면 점프 약화</span>
              </div>
            </>
          )}
          <div className="flex items-center gap-2">
            <Skull className="h-3.5 w-3.5 shrink-0 text-red-400" />
            <span>가시 · 낙하물 · 도깨비 주의</span>
          </div>
          <div className="flex items-center gap-2">
            <Ghost className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
            <span>비행 귀신 닿으면 깜짝 등장!</span>
          </div>
        </div>

        <p className="mt-2.5 text-center text-[11px] text-slate-400">
          이동: ← / → 또는 A / D · 점프: 스페이스바(꾹) · 모바일 터치 지원
        </p>

        {/* Primary Game Start CTA */}
        <button
          type="button"
          onClick={onStartGame}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-base font-bold text-slate-950 shadow-lg transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 ${
            isIceStage
              ? 'bg-sky-400 hover:bg-sky-300 focus-visible:outline-sky-300'
              : 'bg-amber-400 hover:bg-amber-300 focus-visible:outline-amber-300'
          }`}
        >
          <Play className="h-5 w-5 fill-current" />
          <span>{profile.stage}단계 시작하기</span>
        </button>
      </section>
    </div>
  );
};
