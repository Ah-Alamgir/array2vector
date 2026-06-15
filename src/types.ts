export interface Point {
  x: number;
  y: number;
}

export interface WallArea {
  id: string;
  name: string;
  vertices: Point[];
  color: string;
}

export interface GraphConfig {
  gridRange: number; // e.g., 10 means -10 to +10
  showGrid: boolean;
  showLabels: boolean;
  glowIntensity: number; // e.g., 1 to 5
  colorPalette: 'neon-cyber' | 'electric-retro' | 'synthwave';
  snapToGrid: boolean;
  snapResolution: number; // e.g., 0.5 or 1.0 or 0.1
}

export const INITIAL_WALLS_DATA: number[][][] = [
  [[2, 9], [-2, 9], [-2, 5], [2, 5]],
  [[2.5, 2.5], [-2.5, 2.5], [-2.5, -2.5], [2.5, -2.5]],
  [[2, -5], [-2, -5], [-2, -9], [2, -9]],
  [[-5, 2], [-9, 2], [-9, -2], [-5, -2]],
  [[9, 2], [5, 2], [5, -2], [9, -2]]
];

export const NEON_COLORS = [
  '#00f0ff', // Cyan
  '#ff007f', // Pink/Magenta
  '#39ff14', // Neon Green
  '#ffb700', // Amber/Yellow
  '#8a2be2', // Blue Violet
  '#ff4500', // Neon Orange/Red
];
