import { encode } from 'uqr'

/** Escuro sobre claro nos dois temas: muitos leitores não aceitam o inverso. */
export function QrCode({ value, label }: { value: string; label: string }) {
  const { data, size } = encode(value, { border: 4 })
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
    .join('')
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="w-56 rounded-(--radius-field) border-3 border-line"
    >
      <rect width={size} height={size} fill="var(--color-vote-no)" />
      <path d={path} fill="var(--color-on-vivid)" />
    </svg>
  )
}
