export default function GroupLogo({ size = 100 }: { size?: number }) {
  const h = Math.round(size * 0.66);
  return (
    <svg width={size} height={h} viewBox="0 0 100 66" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="gl-g" x1="0" y1="0" x2="100" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffaa40" />
          <stop offset="100%" stopColor="#ff6b00" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="40" r="21" stroke="url(#gl-g)" strokeWidth="2.5" fill="rgba(255,107,0,0.09)" />
      <circle cx="20" cy="50" r="14" stroke="url(#gl-g)" strokeWidth="2" fill="rgba(255,107,0,0.06)" />
      <circle cx="80" cy="50" r="14" stroke="url(#gl-g)" strokeWidth="2" fill="rgba(255,107,0,0.06)" />
      <circle cx="50" cy="12" r="8.5" fill="url(#gl-g)" />
      <circle cx="9"  cy="40" r="5.5" fill="url(#gl-g)" />
      <circle cx="91" cy="40" r="5.5" fill="url(#gl-g)" />
    </svg>
  );
}
