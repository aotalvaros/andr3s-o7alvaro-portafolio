export const rovers = ['perseverance', 'curiosity', 'opportunity', 'spirit'] as const

export type Rover = (typeof rovers)[number]

export const MARS_PAGE_SIZE = 12
export const MARS_MAX_PAGE = 100
