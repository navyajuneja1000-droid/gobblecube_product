// Illustrative pack drawing. Not real product artwork.
export default function Bottle({ tint, label, goat = false, size = 96, badge }: { tint: string; label: string; goat?: boolean; size?: number; badge?: string }) {
  const dark = goat;
  const text = dark ? '#f3efe6' : '#3b3b3b';
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 80 100" role="img" aria-label={`Illustration of ${label} pack`}>
      <rect x="31" y="4" width="18" height="12" rx="3" fill={dark ? '#c9b78f' : '#9aa0a6'} />
      <rect x="18" y="14" width="44" height="82" rx="12" fill={tint} stroke="rgba(0,0,0,.08)" />
      <rect x="23" y="34" width="34" height="40" rx="4" fill={dark ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.65)'} />
      <text x="40" y="47" textAnchor="middle" fontSize={goat ? 10 : 6.2} fontWeight="700" fill={text} fontFamily="Georgia, serif">{goat ? 'GOAT.' : label.slice(0, 9)}</text>
      {goat && <text x="40" y="57" textAnchor="middle" fontSize="5.2" fill={text} fontFamily="Arial">BOND REPAIR</text>}
      {badge && <text x="40" y="67" textAnchor="middle" fontSize="3.9" fill={text} fontFamily="Arial">{badge.slice(0, 24)}</text>}
    </svg>
  );
}
