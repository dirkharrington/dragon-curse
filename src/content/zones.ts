import type { Zone } from '../core/battle/battle';

/** Where wild creatures live, and which of them go about together. */
export const ZONES: readonly Zone[] = [
  {
    id: 'mill-cellar',
    steps: [12, 22],
    background: 'cellar',
    groups: [
      { weight: 4, foes: ['cellar-rat'] },
      { weight: 2, foes: ['cellar-rat', 'cellar-rat'] },
      { weight: 2, foes: ['flour-moth', 'cellar-rat'] },
      { weight: 1, foes: ['flour-moth', 'flour-moth'] },
      { weight: 2, foes: ['barrel-beetle'] },
    ],
  },
  {
    id: 'old-barrow',
    steps: [14, 24],
    background: 'barrow',
    groups: [
      { weight: 2, foes: ['cellar-rat', 'cellar-rat', 'cellar-rat'] },
      { weight: 2, foes: ['barrel-beetle', 'cellar-rat'] },
      { weight: 3, foes: ['sporecap'] },
      { weight: 2, foes: ['sporecap', 'flour-moth'] },
      { weight: 2, foes: ['candlewisp'] },
      { weight: 1, foes: ['candlewisp', 'cellar-rat'] },
      { weight: 2, foes: ['burrow-thief'] },
    ],
  },
];
