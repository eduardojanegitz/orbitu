import { useId } from 'react'
import { sparkle } from './icons'

const LETTERS = [
  'M8 122a104 104 0 1 0 208 0a104 104 0 1 0 -208 0Z',
  'M228 26L318 18A62 62 0 0 1 350 134C372 152 388 188 402 230L318 222L228 220Z',
  'M406 28L488 18A50 50 0 0 1 530 106A59 59 0 0 1 508 222L414 224Z',
  'M590 104L648 98L655 222L584 222Z',
  'M667 24Q745 8 823 26L817 68C809 94 777 88 777 126L783 222L705 224L711 126C711 90 677 96 669 66Z',
  'M834 26L1004 14L1000 138A83 83 0 0 1 834 142Z',
]
const CUTS = [
  'M268 74L318 69a10 10 0 0 1 1 20L268 92ZM292 223L302 152L332 225Z',
  'M448 66L488 61a9 9 0 0 1 1 18L448 82ZM452 154L502 151a10 10 0 0 1 1 20L453 174Z',
  'M908 17L930 15L924 138a6 6 0 0 1 -12 0Z',
]

/** Lettering Almanaque. É desenhado, nunca digitado com fonte. */
export function Logo({ className }: { className?: string }) {
  const mask = useId()
  return (
    <svg className={className} viewBox="4 8 1004 226" role="img" aria-label="Orbitu">
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="1020" height="250">
        <rect width="1020" height="250" fill="#fff" />
        <path d={sparkle(112, 122, 66, 48)} transform="rotate(14 112 122)" />
        {CUTS.map((d) => (
          <path key={d} d={d} />
        ))}
      </mask>
      <g mask={`url(#${mask})`} fill="currentColor">
        {LETTERS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <circle cx="617" cy="52" r="28" fill="currentColor" />
      <path
        d="M582 66Q621 64 650 38"
        fill="none"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="round"
      />
    </svg>
  )
}
