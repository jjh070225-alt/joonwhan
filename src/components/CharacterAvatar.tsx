import React from 'react';
import { CharacterId } from '../game/types';

interface CharacterAvatarProps {
  character: CharacterId;
  className?: string;
}

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  character,
  className = 'h-12 w-12',
}) => {
  if (character === 'monkey') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="14" cy="30" r="9" fill="#92400E" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="14" cy="30" r="5" fill="#FDE68A" />
        <circle cx="50" cy="30" r="9" fill="#92400E" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="50" cy="30" r="5" fill="#FDE68A" />
        <rect x="14" y="14" width="36" height="36" rx="16" fill="#92400E" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="25" cy="30" r="8" fill="#FEF3C7" />
        <circle cx="39" cy="30" r="8" fill="#FEF3C7" />
        <ellipse cx="32" cy="39" rx="13" ry="9" fill="#FEF3C7" />
        <rect x="16" y="15" width="32" height="6" rx="3" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
        <circle cx="26" cy="30" r="3" fill="#0F172A" />
        <circle cx="38" cy="30" r="3" fill="#0F172A" />
        <circle cx="25" cy="29" r="1" fill="#FFFFFF" />
        <circle cx="37" cy="29" r="1" fill="#FFFFFF" />
        <circle cx="29.5" cy="36.5" r="1.3" fill="#78350F" />
        <circle cx="34.5" cy="36.5" r="1.3" fill="#78350F" />
        <path d="M 27 40 Q 32 45 37 40" fill="none" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (character === 'hamster') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="19" cy="18" r="8" fill="#F59E0B" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="19" cy="18" r="4" fill="#FDA4AF" />
        <circle cx="45" cy="18" r="8" fill="#F59E0B" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="45" cy="18" r="4" fill="#FDA4AF" />
        <rect x="12" y="16" width="40" height="36" rx="18" fill="#FBBF24" stroke="#0F172A" strokeWidth="2.5" />
        <ellipse cx="32" cy="38" rx="16" ry="13" fill="#FFFBEB" />
        <circle cx="20" cy="36" r="4.5" fill="#FB7185" opacity="0.65" />
        <circle cx="44" cy="36" r="4.5" fill="#FB7185" opacity="0.65" />
        <circle cx="25" cy="30" r="3.2" fill="#0F172A" />
        <circle cx="39" cy="30" r="3.2" fill="#0F172A" />
        <circle cx="24" cy="28.8" r="1.2" fill="#FFFFFF" />
        <circle cx="38" cy="28.8" r="1.2" fill="#FFFFFF" />
        <circle cx="32" cy="35.5" r="2.2" fill="#F43F5E" />
        <path d="M 28 39 Q 30 41.5 32 39 Q 34 41.5 36 39" fill="none" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="14" y1="35" x2="20" y2="36" stroke="#92400E" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="50" y1="35" x2="44" y2="36" stroke="#92400E" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (character === 'pig') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M 15 24 L 12 11 L 25 18 Z" fill="#F472B6" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M 49 24 L 52 11 L 39 18 Z" fill="#F472B6" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="12" y="16" width="40" height="36" rx="18" fill="#F9A8D4" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="19" cy="36" r="4" fill="#FB7185" opacity="0.5" />
        <circle cx="45" cy="36" r="4" fill="#FB7185" opacity="0.5" />
        <circle cx="24" cy="29" r="3" fill="#0F172A" />
        <circle cx="40" cy="29" r="3" fill="#0F172A" />
        <circle cx="23" cy="28" r="1.1" fill="#FFFFFF" />
        <circle cx="39" cy="28" r="1.1" fill="#FFFFFF" />
        <ellipse cx="32" cy="38" rx="9" ry="6.2" fill="#F472B6" stroke="#0F172A" strokeWidth="2.2" />
        <ellipse cx="29" cy="38" rx="1.6" ry="2.2" fill="#831843" />
        <ellipse cx="35" cy="38" rx="1.6" ry="2.2" fill="#831843" />
      </svg>
    );
  }

  if (character === 'gorilla') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Small round ears */}
        <circle cx="13" cy="30" r="6.5" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="51" cy="30" r="6.5" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
        {/* Head */}
        <rect x="13" y="13" width="38" height="39" rx="16" fill="#334155" stroke="#0F172A" strokeWidth="2.5" />
        {/* Cute crest */}
        <ellipse cx="32" cy="14" rx="10" ry="5" fill="#334155" stroke="#0F172A" strokeWidth="2.2" />
        {/* Silver-gray face */}
        <circle cx="25" cy="30" r="7.5" fill="#94A3B8" />
        <circle cx="39" cy="30" r="7.5" fill="#94A3B8" />
        <ellipse cx="32" cy="39" rx="13.5" ry="9" fill="#94A3B8" />
        {/* Sparkly friendly eyes */}
        <circle cx="25.5" cy="29.5" r="3.1" fill="#0F172A" />
        <circle cx="38.5" cy="29.5" r="3.1" fill="#0F172A" />
        <circle cx="24.5" cy="28.3" r="1.1" fill="#FFFFFF" />
        <circle cx="37.5" cy="28.3" r="1.1" fill="#FFFFFF" />
        {/* Rosy cheeks */}
        <circle cx="19.5" cy="35.5" r="3.2" fill="#FB7185" opacity="0.45" />
        <circle cx="44.5" cy="35.5" r="3.2" fill="#FB7185" opacity="0.45" />
        {/* Nostrils & gentle smile */}
        <circle cx="29" cy="36.5" r="1.6" fill="#1E293B" />
        <circle cx="35" cy="36.5" r="1.6" fill="#1E293B" />
        <path d="M 27 41.5 Q 32 45 37 41.5" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (character === 'mouse') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Big adorable round ears */}
        <circle cx="17" cy="19" r="11" fill="#CBD5E1" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="17" cy="19" r="6.2" fill="#F9A8D4" />
        <circle cx="47" cy="19" r="11" fill="#CBD5E1" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="47" cy="19" r="6.2" fill="#F9A8D4" />
        {/* Rounded head */}
        <rect x="14" y="18" width="36" height="34" rx="17" fill="#E2E8F0" stroke="#0F172A" strokeWidth="2.5" />
        {/* Cheeks */}
        <circle cx="20.5" cy="37" r="4" fill="#FB7185" opacity="0.55" />
        <circle cx="43.5" cy="37" r="4" fill="#FB7185" opacity="0.55" />
        {/* Eyes */}
        <circle cx="25" cy="31" r="3.1" fill="#0F172A" />
        <circle cx="39" cy="31" r="3.1" fill="#0F172A" />
        <circle cx="24" cy="29.8" r="1.1" fill="#FFFFFF" />
        <circle cx="38" cy="29.8" r="1.1" fill="#FFFFFF" />
        {/* Pink nose & whiskers */}
        <circle cx="32" cy="36.5" r="2.6" fill="#F472B6" stroke="#0F172A" strokeWidth="1.4" />
        <path d="M 28.5 40.5 Q 30.5 42.5 32 40.5 Q 33.5 42.5 35.5 40.5" fill="none" stroke="#475569" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="13" y1="35" x2="21" y2="36.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="51" y1="35" x2="43" y2="36.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (character === 'cat') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Pointed cat ears */}
        <path d="M 15 26 L 14 10 L 28 19 Z" fill="#FDBA74" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M 17 23 L 16.5 14 L 24.5 19.5 Z" fill="#FDA4AF" />
        <path d="M 49 26 L 50 10 L 36 19 Z" fill="#FDBA74" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M 47 23 L 47.5 14 L 39.5 19.5 Z" fill="#FDA4AF" />
        {/* Head */}
        <rect x="13" y="17" width="38" height="35" rx="17" fill="#FED7AA" stroke="#0F172A" strokeWidth="2.5" />
        {/* Cute tabby stripes on forehead */}
        <rect x="30" y="18" width="4" height="6" rx="2" fill="#EA580C" />
        <rect x="24" y="19" width="3" height="4.5" rx="1.5" fill="#EA580C" />
        <rect x="37" y="19" width="3" height="4.5" rx="1.5" fill="#EA580C" />
        {/* Cream muzzle & rosy cheeks */}
        <ellipse cx="32" cy="40" rx="10" ry="7" fill="#FFFBEB" />
        <circle cx="20" cy="36" r="3.8" fill="#FB7185" opacity="0.55" />
        <circle cx="44" cy="36" r="3.8" fill="#FB7185" opacity="0.55" />
        {/* Eyes */}
        <circle cx="24.5" cy="31" r="3.1" fill="#0F172A" />
        <circle cx="39.5" cy="31" r="3.1" fill="#0F172A" />
        <circle cx="23.5" cy="29.8" r="1.1" fill="#FFFFFF" />
        <circle cx="38.5" cy="29.8" r="1.1" fill="#FFFFFF" />
        {/* Cat nose & mouth */}
        <polygon points="32,37 29.8,34.5 34.2,34.5" fill="#F43F5E" />
        <path d="M 27.5 39 Q 30 42 32 39 Q 34 42 36.5 39" fill="none" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="12" y1="34" x2="20" y2="35.5" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="52" y1="34" x2="44" y2="35.5" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Cute Maltese (말티즈)
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Fluffy drooping white Maltese ears */}
      <path
        d="M 18 22 C 8 24, 5 36, 9 43 C 11 46, 16 46, 18 41 C 19 36, 19 28, 18 22 Z"
        fill="#F1F5F9"
        stroke="#0F172A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M 46 22 C 56 24, 59 36, 55 43 C 53 46, 48 46, 46 41 C 45 36, 45 28, 46 22 Z"
        fill="#F1F5F9"
        stroke="#0F172A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Soft fluffy ear inner waves */}
      <path d="M 12 29 Q 10 35 12 40" fill="none" stroke="#CBD5E1" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M 52 29 Q 54 35 52 40" fill="none" stroke="#CBD5E1" strokeWidth="1.6" strokeLinecap="round" />

      {/* Fluffy cloud-like white head */}
      <rect x="14" y="17" width="36" height="34" rx="16.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
      {/* Subtle lower fluffy cheek tufts */}
      <circle cx="17" cy="39" r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
      <circle cx="47" cy="39" r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
      <rect x="15.5" y="18.5" width="33" height="31" rx="15" fill="#FFFFFF" />
      {/* Soft lower shading */}
      <ellipse cx="32" cy="44" rx="13" ry="5.5" fill="#F1F5F9" />

      {/* Topknot fluffy tuft */}
      <ellipse cx="32" cy="14" rx="6.5" ry="4.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
      {/* Cute coral-red hair ribbon bow */}
      <path
        d="M 32 16.5 L 25.5 12.5 Q 23.5 16.5 25.5 20.5 Z"
        fill="#FB7185"
        stroke="#0F172A"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M 32 16.5 L 38.5 12.5 Q 40.5 16.5 38.5 20.5 Z"
        fill="#FB7185"
        stroke="#0F172A"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="16.5" r="2.7" fill="#F43F5E" stroke="#0F172A" strokeWidth="1.6" />

      {/* Rosy cheeks */}
      <circle cx="20.5" cy="37" r="3.8" fill="#FDA4AF" opacity="0.55" />
      <circle cx="43.5" cy="37" r="3.8" fill="#FDA4AF" opacity="0.55" />

      {/* Big glossy black Maltese eyes */}
      <circle cx="25" cy="31" r="3.4" fill="#0F172A" />
      <circle cx="39" cy="31" r="3.4" fill="#0F172A" />
      <circle cx="23.9" cy="29.7" r="1.25" fill="#FFFFFF" />
      <circle cx="37.9" cy="29.7" r="1.25" fill="#FFFFFF" />
      <circle cx="26.1" cy="32.2" r="0.6" fill="#FFFFFF" />
      <circle cx="40.1" cy="32.2" r="0.6" fill="#FFFFFF" />

      {/* Black button nose */}
      <ellipse cx="32" cy="36.2" rx="3.1" ry="2.2" fill="#0F172A" />
      <ellipse cx="31.2" cy="35.5" rx="0.9" ry="0.55" fill="#FFFFFF" opacity="0.6" />

      {/* Little pink tongue & smile */}
      <path d="M 30 41 Q 32 45.2 34 41" fill="#FB7185" stroke="#0F172A" strokeWidth="1.2" />
      <path d="M 27.5 39.5 Q 30 42 32 39.5 Q 34 42 36.5 39.5" fill="none" stroke="#334155" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
};
