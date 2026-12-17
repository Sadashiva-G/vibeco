export const NOTE_COLOURS = [
  {
    id: 'sand',
    label: 'Warm Ivory',
    bg: '#FFFDF8',
    border: '#E7DFD2',
    accent: '#9C8A70',
    chipBg: '#F3EDE2',
    swatch: '#EAE1D0',
  },
  {
    id: 'amber',
    label: 'Honey Amber',
    bg: '#FFF8E8',
    border: '#F2D694',
    accent: '#D2921E',
    chipBg: '#FCECC4',
    swatch: '#EAB344',
  },
  {
    id: 'teal',
    label: 'Deep Teal',
    bg: '#EFF9F8',
    border: '#B4DFDC',
    accent: '#236B6E',
    chipBg: '#D8F0EE',
    swatch: '#2D7D80',
  },
  {
    id: 'plum',
    label: 'Royal Plum',
    bg: '#FAF2F6',
    border: '#E5C2D4',
    accent: '#63264A',
    chipBg: '#F2DDE8',
    swatch: '#7A335C',
  },
  {
    id: 'coral',
    label: 'Terracotta',
    bg: '#FFF3F0',
    border: '#F4C4B8',
    accent: '#B94A39',
    chipBg: '#FCE0D8',
    swatch: '#D45D4B',
  },
  {
    id: 'sage',
    label: 'Soft Sage',
    bg: '#F2F9F3',
    border: '#C1DFC5',
    accent: '#3B7A4B',
    chipBg: '#DCEFE0',
    swatch: '#4E9460',
  },
  {
    id: 'sky',
    label: 'Crisp Sky',
    bg: '#F2F7FD',
    border: '#BFD6F2',
    accent: '#2B629D',
    chipBg: '#DCE9FA',
    swatch: '#3D7BC0',
  },
];

export function getColourTheme(colourId) {
  return NOTE_COLOURS.find((c) => c.id === colourId) || NOTE_COLOURS[0];
}
