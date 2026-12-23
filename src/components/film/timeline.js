// The scroll film: a coloured pencil-sketch 3D walkthrough of the venue, rendered to frames.
// Frames live in public/film/<d|m>/<clip>/001.webp (d = 1440×810, m = 720×1280 for phones).
export const CLIPS = {
  tour: { frames: 240, focus: 0.5 },   // one take: front door, hall, aisle, gallery
  cabinet: { frames: 46, focus: 0.5 }, // push in on the lit cabinet
  glide: { frames: 50, focus: 0.5 },   // closing pass through the gallery
}

// Share of the opening section's scroll given to each clip. If clips are ever added here
// and overlap, the film dips through paper white from one to the next.
export const SHOTS = [{ clip: 'tour', from: 0, to: 1 }]

// When each block of text is on screen: the hero copy, then the three chapters
export const CUES = [
  [-1, 0.11],
  [0.25, 0.4],
  [0.48, 0.69],
  [0.79, 2],
]

export const cueAt = (p) => CUES.findIndex(([a, b]) => p >= a && p < b)
