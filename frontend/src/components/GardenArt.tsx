// The EcoGarden illustration. It grows with EcoPoints (stage 0–5 plus progress inside the stage).
// Purely decorative: it shows points earned, never a carbon or water figure.

const LEAF = "M0 0C6-7 16-8 22-4 16 2 6 3 0 0z";

export function GardenArt({ stage, progress = 0, size = 320, sky = true }: { stage: number; progress?: number; size?: number; sky?: boolean }) {
  const growth = Math.min(1, (stage + Math.min(progress, 0.999)) / 5);   // 0..1 overall
  const stemH = 28 + growth * 132;
  const baseY = 236;
  const top = baseY - stemH;
  const leaves = Math.min(10, 1 + Math.floor(growth * 10));
  const isTree = stage >= 4;
  return (
    <svg viewBox="0 0 320 280" width="100%" style={{ maxWidth: size }} role="img"
      aria-label={`EcoGarden at stage ${stage + 1} of 6`} className="block">
      <defs>
        <linearGradient id="g-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6efd9" /><stop offset="1" stopColor="#e6ecd8" />
        </linearGradient>
        <linearGradient id="g-soil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a5a3a" /><stop offset="1" stopColor="#4f3a26" />
        </linearGradient>
        <linearGradient id="g-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9db58c" /><stop offset="1" stopColor="#6f8f5f" />
        </linearGradient>
        <radialGradient id="g-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#f2d48d" /><stop offset="1" stopColor="#f2d48d" stopOpacity="0" /></radialGradient>
        <linearGradient id="g-water" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9fc7c2" /><stop offset="1" stopColor="#5f9a94" /></linearGradient>
      </defs>
      {sky && <rect x="0" y="0" width="320" height="280" rx="28" fill="url(#g-sky)" />}
      <circle cx="248" cy="62" r="46" fill="url(#g-sun)" opacity={0.5 + growth * 0.5} />
      <path d="M0 214 C60 192 120 200 170 210 S270 196 320 206 V280 H0z" fill="url(#g-hill)" opacity="0.55" />
      <path d="M0 236 C80 224 240 224 320 236 V280 H0z" fill="url(#g-soil)" />
      <path d="M0 236 C80 224 240 224 320 236" fill="none" stroke="#5f7134" strokeWidth="3" opacity="0.6" />

      {stage >= 5 && (
        <g aria-hidden>
          <ellipse cx="72" cy="250" rx="46" ry="10" fill="url(#g-water)" />
          <ellipse cx="62" cy="248" rx="10" ry="2" fill="#e8f2ee" opacity="0.7" />
        </g>
      )}

      {stage >= 2 && [ [210, 1], [232, 0.8], [252, 1.1], [96, 0.9], [120, 1] ].slice(0, stage >= 3 ? 5 : 3).map(([x, s], i) => (
        <g key={i} transform={`translate(${x} ${baseY - 4}) scale(${s})`}>
          <path d="M0 0V-16" stroke="#5f7134" strokeWidth="1.6" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-20" rx="3" ry="5.5" transform={`rotate(${a} 0 -16)`} fill={i % 2 ? "#e9c37a" : "#f1ede2"} />
          ))}
          <circle cx="0" cy="-16" r="2.4" fill="#b5762a" />
        </g>
      ))}

      <g className="sway" style={{ transformOrigin: `160px ${baseY}px` }}>
        {stage === 0 && growth < 0.02 ? (
          <g>
            <ellipse cx="160" cy={baseY - 2} rx="9" ry="6" fill="#8a6a45" />
            <path d="M160 228c0-6 3-10 8-11-1 6-4 10-8 11z" fill="#6f9b72" />
          </g>
        ) : (
          <g>
            <path d={`M160 ${baseY} C ${158 - growth * 6} ${baseY - stemH * 0.5}, ${162 + growth * 6} ${baseY - stemH * 0.75}, 160 ${top}`}
              stroke={isTree ? "#6b4f35" : "#4f7f3c"} strokeWidth={3 + growth * (isTree ? 9 : 2)} fill="none" strokeLinecap="round" />
            {Array.from({ length: leaves }).map((_, i) => {
              const t = (i + 1) / (leaves + 1);
              const y = baseY - stemH * (0.25 + t * 0.72);
              const left = i % 2 === 0;
              const s = 0.7 + growth * 0.9 - t * 0.2;
              return <path key={i} d={LEAF} fill={i % 3 === 0 ? "#3f7a55" : "#5d9a6c"}
                transform={`translate(160 ${y}) rotate(${left ? 200 : -20}) scale(${s})`} />;
            })}
            {isTree && (
              <g>
                <ellipse cx="160" cy={top + 6} rx={50 + (stage - 4) * 12} ry={40 + (stage - 4) * 8} fill="#3f7a55" opacity="0.92" />
                <ellipse cx="138" cy={top + 14} rx="30" ry="24" fill="#5d9a6c" opacity="0.9" />
                <ellipse cx="184" cy={top - 2} rx="28" ry="22" fill="#4c8a60" opacity="0.95" />
              </g>
            )}
            {!isTree && <path d={LEAF} fill="#6fae7e" transform={`translate(160 ${top}) rotate(-70) scale(${0.8 + growth})`} />}
          </g>
        )}
      </g>

      {stage >= 3 && (
        <g className="flutter" aria-hidden>
          <g transform="translate(222 150)">
            <path d="M0 0c-8-10-16-4-10 4 4 4 10 0 10-4zm0 0c8-10 16-4 10 4-4 4-10 0-10-4z" fill="#d79a46" />
            <path d="M0-4v10" stroke="#4f3a26" strokeWidth="1.2" />
          </g>
        </g>
      )}
      {stage >= 4 && (
        <g aria-hidden transform={`translate(196 ${top - 20})`}>
          <path d="M0 0c4-6 12-6 15 0-4 3-10 4-15 0z" fill="#6b4f35" />
          <circle cx="13" cy="-2" r="1.2" fill="#f6f0e1" />
          <path d="M15 -1l5 1-5 1z" fill="#d4a24a" />
        </g>
      )}
    </svg>
  );
}
