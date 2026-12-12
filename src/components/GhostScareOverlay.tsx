import React from 'react';

interface GhostScareOverlayProps {
  visible: boolean;
}

export const GhostScareOverlay: React.FC<GhostScareOverlayProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/95"
    >
      {/* Eerie crimson pulse backdrop */}
      <div className="absolute inset-0 bg-radial from-red-950/70 via-black to-black" />

      {/* Full-screen terrifying ghost face */}
      <svg
        viewBox="0 0 400 400"
        preserveAspectRatio="xMidYMid slice"
        className="animate-scare-shake relative h-full w-full max-h-screen max-w-screen"
        aria-label="무서운 귀신 얼굴"
      >
        <defs>
          <radialGradient id="ghostSkin" cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="65%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#475569" />
          </radialGradient>
          <radialGradient id="eyeSocket" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#020617" />
            <stop offset="75%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#334155" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Tangled long black hair framing the whole face */}
        <path
          d="M 40 400 L 20 130 Q 45 10 200 8 Q 355 10 380 130 L 360 400 L 305 400 L 315 170 Q 290 80 200 78 Q 110 80 85 170 L 95 400 Z"
          fill="#020617"
        />

        {/* Pale gaunt skull/face */}
        <path
          d="M 92 145 Q 95 62 200 62 Q 305 62 308 145 Q 312 248 264 316 Q 232 356 200 358 Q 168 356 136 316 Q 88 248 92 145 Z"
          fill="url(#ghostSkin)"
          stroke="#0F172A"
          strokeWidth="6"
        />

        {/* Creepy forehead cracks & veins */}
        <path
          d="M 142 96 L 156 122 L 149 144 M 258 92 L 244 118 L 254 138 M 115 215 L 138 228"
          fill="none"
          stroke="#475569"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Hanging hair strands over forehead */}
        <path
          d="M 122 68 Q 134 128 118 175 Q 140 128 148 72 Z M 278 68 Q 266 128 282 175 Q 260 128 252 72 Z M 192 62 L 188 124 L 203 62 Z"
          fill="#020617"
        />

        {/* Deep sunken hollow black eye sockets */}
        <ellipse cx="148" cy="176" rx="40" ry="34" fill="url(#eyeSocket)" />
        <ellipse cx="252" cy="176" rx="40" ry="34" fill="url(#eyeSocket)" />

        {/* Blood tears dripping down cheeks */}
        <path
          d="M 136 196 Q 130 236 134 268 Q 140 240 144 198 Z M 264 196 Q 270 236 266 268 Q 260 240 256 198 Z"
          fill="#7F1D1D"
          opacity="0.88"
        />

        {/* Piercing glowing red pinprick pupils */}
        <circle cx="148" cy="176" r="10" fill="#EF4444" />
        <circle cx="148" cy="176" r="4" fill="#FEF2F2" />
        <circle cx="252" cy="176" r="10" fill="#EF4444" />
        <circle cx="252" cy="176" r="4" fill="#FEF2F2" />

        {/* Gaunt nasal cavity */}
        <path d="M 200 198 L 187 228 L 197 224 L 200 218 L 203 224 L 213 228 Z" fill="#0F172A" />

        {/* Wide gaping screaming mouth */}
        <path
          d="M 136 254 Q 200 228 264 254 Q 278 324 200 338 Q 122 324 136 254 Z"
          fill="#020617"
          stroke="#450A0A"
          strokeWidth="5"
        />

        {/* Jagged sharp teeth top & bottom */}
        <path
          d="M 146 254 L 156 276 L 166 252 L 178 278 L 190 250 L 200 278 L 210 250 L 222 278 L 234 252 L 244 276 L 254 254 Z"
          fill="#E2E8F0"
        />
        <path
          d="M 152 318 L 162 298 L 174 322 L 186 298 L 200 324 L 214 298 L 226 322 L 238 298 L 248 318 Z"
          fill="#CBD5E1"
        />
      </svg>
    </div>
  );
};
