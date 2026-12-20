export const SURFACES = ['plain', 'bands', 'craters', 'islands'] as const
export const COLORS = ['coral', 'lavender', 'yellow', 'cream'] as const
export type PlanetLook = { surface: (typeof SURFACES)[number]; color: (typeof COLORS)[number] }
export type Piece = 'ring' | 'moon' | 'flag' | 'double' | 'dust' | 'comet' | 'seal' | 'crown'
