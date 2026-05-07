// src/theme/palette.ts

export const DAILY_PALETTE = [
  // Warm Cream + Charcoal
  { background: '#F6F1E8', primary: '#2B2A28' },

  // Sage + Deep Forest
  { background: '#DCE5D3', primary: '#314235' },

  // Dusty Terracotta + Espresso
  { background: '#D8A48F', primary: '#4A342B' },

  // Muted Mustard + Walnut
  { background: '#D9BE73', primary: '#4B3A24' },

  // Powder Blue + Navy Ink
  { background: '#BFD7E3', primary: '#233142' },

  // Soft Clay + Dark Olive
  { background: '#C78F6B', primary: '#3F4734' },

  // Pale Peach + Cocoa
  { background: '#F1D2C2', primary: '#5A4034' },

  // Seafoam + Slate
  { background: '#BFD8CC', primary: '#3A4A4F' },

  // Sandstone + Burnt Umber
  { background: '#D6C2A1', primary: '#5A3E2B' },

  // Vintage Rose + Aubergine
  { background: '#CFA7A3', primary: '#4A2F38' },

  // Light Ochre + Dark Teal
  { background: '#D8C07A', primary: '#264653' },

  // Warm Linen + Iron
  { background: '#EAE2D6', primary: '#353535' },
] as const;

/** Matches palette row index used by the theme engine (day 1 … N). */
export const PALETTE_DAY_COUNT = DAILY_PALETTE.length;
