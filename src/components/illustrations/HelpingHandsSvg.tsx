import React from 'react';

export const SafeRouteLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className="inline-flex items-center gap-2.5 shrink-0">
    <svg
      width="34"
      height="34"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="11" fill="#0F3D2E" />
      <path
        d="M9 24.5C9 19.5 14 19 17.5 15.5C20.5 12.5 21 9.5 26 9.5"
        stroke="#A7F3D0"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M22.5 9.5H26.5V13.5"
        stroke="#34D399"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10.5" cy="24.5" r="3" fill="#FDE047" />
    </svg>
    {!compact && (
      <span className="font-display text-lg font-bold tracking-tight text-[#0F3D2E] whitespace-nowrap">
        SafeRoute AI
      </span>
    )}
  </div>
);

export const HelpingHandsBackdropSvg: React.FC = () => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden select-none" aria-hidden="true">
    {/* Soft organic background shapes */}
    <svg
      className="absolute inset-0 w-full h-full"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 1440 900"
      fill="none"
    >
      <defs>
        <radialGradient id="srGlowTop" cx="50%" cy="15%" r="55%">
          <stop offset="0%" stopColor="#D1FAE5" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FAF8F5" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="srGlowBottom" cx="50%" cy="88%" r="55%">
          <stop offset="0%" stopColor="#CCFBF1" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#FAF8F5" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="handTopGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0F3D2E" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#157A54" stopOpacity="0.34" />
        </linearGradient>
        <linearGradient id="handBotGrad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#0D9488" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.34" />
        </linearGradient>
      </defs>

      <rect width="1440" height="900" fill="url(#srGlowTop)" />
      <rect width="1440" height="900" fill="url(#srGlowBottom)" />

      {/* Subtle decorative rings */}
      <circle cx="220" cy="240" r="160" fill="#ECFDF5" opacity="0.8" />
      <circle cx="1220" cy="640" r="190" fill="#FEF9C3" opacity="0.55" />
      <circle cx="380" cy="450" r="240" stroke="#157A54" strokeOpacity="0.1" strokeWidth="2" strokeDasharray="8 10" />

      {/* Top helping hand reaching down toward center (offset left-center on wide viewports so fingertips are unobstructed) */}
      <g transform="translate(210, -10)">
        <path
          d="M110 0L104 148C102 182 82 214 80 250C78 278 94 310 112 310C128 310 134 276 140 252L154 202L160 298C162 324 176 340 190 338C204 336 210 312 212 280L216 200L228 306C230 330 244 344 258 338C272 332 274 306 272 272L264 188L286 272C292 294 308 304 320 294C332 284 330 260 320 228L288 128C278 92 268 44 268 0H110Z"
          fill="url(#handTopGrad)"
        />
        <path
          d="M158 340C158 340 182 376 218 376C252 376 272 348 272 348"
          stroke="#157A54"
          strokeOpacity="0.34"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>

      {/* Bottom helping hand reaching up toward center, fingertips nearly touching */}
      <g transform="translate(200, 495)">
        <path
          d="M120 405L128 242C130 206 150 176 152 138C154 110 138 78 120 78C104 78 98 112 92 136L78 186L72 90C70 64 56 48 42 50C28 52 22 76 20 108L16 188L4 82C2 58 -12 44 -26 50C-40 56 -42 82 -40 116L-32 200L-54 116C-60 94 -76 84 -88 94C-100 104 -98 128 -88 160L-56 260C-46 296 -36 344 -36 405H120Z"
          transform="translate(185, 0)"
          fill="url(#handBotGrad)"
        />
      </g>

      {/* Center warm spark between fingertips */}
      <circle cx="404" cy="450" r="32" fill="#FDE047" fillOpacity="0.35" />
      <circle cx="404" cy="450" r="12" fill="#157A54" fillOpacity="0.4" />
    </svg>
  </div>
);

export const DashboardWelcomeSvg: React.FC = () => (
  <svg
    viewBox="0 0 420 210"
    fill="none"
    className="w-full max-w-[380px] h-auto mx-auto"
    role="img"
    aria-label="Illustration of a wheelchair user and pedestrians sharing a smooth, sunlit accessible pathway lined with trees and a gentle curb ramp"
  >
    {/* Sky & sunlit backdrop */}
    <rect x="10" y="10" width="400" height="190" rx="24" fill="#ECFDF5" />
    <circle cx="338" cy="56" r="24" fill="#FDE047" opacity="0.65" />
    <circle cx="338" cy="56" r="34" fill="#FDE047" opacity="0.2" />

    {/* Stylized trees */}
    <ellipse cx="70" cy="86" rx="28" ry="34" fill="#A7F3D0" />
    <rect x="67" y="102" width="6" height="38" rx="3" fill="#0F3D2E" opacity="0.55" />
    <ellipse cx="364" cy="96" rx="24" ry="28" fill="#6EE7B7" />
    <rect x="361" y="110" width="6" height="30" rx="3" fill="#0F3D2E" opacity="0.55" />

    {/* Accessible smooth curving path */}
    <path
      d="M28 178C105 178 135 138 210 138C285 138 318 170 392 170V194H28V178Z"
      fill="#D1FAE5"
    />
    <path
      d="M32 172C110 172 136 136 212 136C288 136 322 164 388 164"
      stroke="#157A54"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeDasharray="1 0"
    />

    {/* Curb ramp marker */}
    <path d="M180 140L214 140L224 156L172 156Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.5" />

    {/* Wheelchair user */}
    <g transform="translate(124, 88)">
      <circle cx="24" cy="12" r="8" fill="#0F3D2E" />
      <path d="M24 22L26 42H42L46 58" stroke="#0D9488" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 28L38 34" stroke="#0F3D2E" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="22" cy="54" r="14" stroke="#0F3D2E" strokeWidth="3.5" fill="#FFFFFF" />
      <circle cx="22" cy="54" r="4" fill="#157A54" />
      <circle cx="46" cy="62" r="5" stroke="#0F3D2E" strokeWidth="2.5" fill="#FFFFFF" />
    </g>

    {/* Walking companions */}
    <g transform="translate(244, 82)">
      <circle cx="16" cy="12" r="8" fill="#0F3D2E" />
      <path d="M16 22V44M16 44L8 66M16 44L25 66" stroke="#157A54" strokeWidth="4" strokeLinecap="round" />
      <path d="M16 26L6 38M16 26L28 36" stroke="#0F3D2E" strokeWidth="3.2" strokeLinecap="round" />
    </g>
    <g transform="translate(284, 86)">
      <circle cx="14" cy="11" r="7.5" fill="#0D9488" />
      <path d="M14 20V41M14 41L7 62M14 41L22 62" stroke="#0F3D2E" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M14 25L4 36M14 25L24 34" stroke="#0D9488" strokeWidth="3" strokeLinecap="round" />
    </g>

    {/* Subtle helping-hands arch above */}
    <path
      d="M150 48C178 28 242 28 270 48"
      stroke="#157A54"
      strokeOpacity="0.35"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeDasharray="6 6"
    />
  </svg>
);
