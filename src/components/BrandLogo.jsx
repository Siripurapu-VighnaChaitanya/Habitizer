export default function BrandLogo({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hnBgGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0b1739" />
          <stop offset="100%" stopColor="#140c30" />
        </linearGradient>
        <linearGradient id="hnBorderGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00f0ff" />
          <stop offset="55%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <linearGradient id="hnArcGrad" x1="10" y1="34" x2="38" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00f0ff" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#39ff14" />
        </linearGradient>
      </defs>

      {/* Sleek squircle glass container */}
      <rect
        x="3"
        y="3"
        width="42"
        height="42"
        rx="13"
        fill="url(#hnBgGrad)"
        stroke="url(#hnBorderGrad)"
        strokeWidth="2.2"
      />

      {/* Subtle inner glow ring */}
      <rect
        x="6.5"
        y="6.5"
        width="35"
        height="35"
        rx="10"
        stroke="rgba(255, 255, 255, 0.08)"
        strokeWidth="1"
      />

      {/* Rising habit check-wave */}
      <path
        d="M12.5 26.5L19.5 33L35.5 16.5"
        stroke="url(#hnArcGrad)"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Glowing Nova Spark */}
      <path
        d="M34 10.5L35 13L37.5 14L35 15L34 17.5L33 15L30.5 14L33 13L34 10.5Z"
        fill="#facc15"
      />
    </svg>
  );
}
