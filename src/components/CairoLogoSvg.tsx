import React from 'react';

export const CairoLogoSvg: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <svg
      viewBox="0 0 640 210"
      className={compact ? 'w-[300px] sm:w-[380px] h-auto' : 'w-[340px] sm:w-[540px] md:w-[620px] h-auto animate-title-rumble'}
      aria-label="خناقة كل يوم - Cairo Daily Brawl"
    >
      <defs>
        <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="52%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id="redRibbon" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#991b1b" />
          <stop offset="50%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>

      {/* Jagged Comic Impact Starburst behind title */}
      <polygon
        points="320,8 358,42 418,16 436,56 508,36 500,80 578,86 534,122 590,158 512,162 504,196 430,174 390,204 320,178 250,204 210,174 136,196 128,162 50,158 106,122 62,86 140,80 132,36 204,56 222,16 282,42"
        fill="#dc2626"
        stroke="#16100b"
        strokeWidth="7"
        strokeLinejoin="round"
      />

      {/* Inner warm sunburst */}
      <polygon
        points="320,24 352,52 404,32 420,66 482,50 476,88 540,94 504,124 548,150 486,154 478,180 416,162 380,186 320,164 260,186 224,162 162,180 154,154 92,150 136,124 100,94 164,88 158,50 220,66 236,32 288,52"
        fill="#facc15"
        stroke="#16100b"
        strokeWidth="4"
      />

      {/* Stylized Cairo Tower Silhouette peeking at top center */}
      <path
        d="M312 18 L320 4 L328 18 L334 32 L306 32 Z"
        fill="#16100b"
      />

      {/* Main Arabic Comic Title */}
      <text
        x="320"
        y="124"
        textAnchor="middle"
        className="font-display"
        fontSize="92"
        fontWeight="900"
        fill="url(#goldGrad)"
        stroke="#16100b"
        strokeWidth="12"
        paintOrder="stroke"
      >
        خناقة كل يوم
      </text>

      {/* English Subtitle Ribbon */}
      <rect
        x="155"
        y="146"
        width="330"
        height="36"
        rx="6"
        fill="url(#redRibbon)"
        stroke="#16100b"
        strokeWidth="4"
      />
      <text
        x="320"
        y="170"
        textAnchor="middle"
        fontFamily="Cairo, sans-serif"
        fontSize="19"
        fontWeight="900"
        letterSpacing="3"
        fill="#fef9c3"
      >
        CAIRO DAILY BRAWL 2D
      </text>
    </svg>
  );
};

// Custom SVG "شبشب" (Slipper) Icon for Round Wins!
export const ShibshibIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 36 22"
    className="w-7 h-5"
    aria-label="round win slipper"
  >
    <path
      d="M4 12 C4 5, 16 3, 28 5 C33 6, 34 15, 29 17 C18 20, 4 18, 4 12 Z"
      fill={active ? '#f59e0b' : '#3b2f28'}
      stroke="#16100b"
      strokeWidth="2.5"
    />
    <path
      d="M15 5 C21 8, 22 14, 15 17"
      fill="none"
      stroke={active ? '#dc2626' : '#57473e'}
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  </svg>
);
