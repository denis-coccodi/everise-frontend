// Spreads whose AoE must stay off the tiles other players stand on: one
// that reaches them hits everyone on the connected tiles for far more than
// the spread does. The log doesn't show the tiles, so whose spread it was
// can't be told: nobody is blamed rather than a guess (the user's rule).
export const TILE_SPREADS: readonly string[] = [
  // Zelenia (EX4) Bloom 4: a thunder spread on the rose group's red tiles
  // kills them all. On the logs (wdbQA3V1gxXnJtzT#4, 9Dr3RPvgNBGcw6fL#13)
  // the four on the tiles took millions, the spreaders about 100,000.
  'Alexandrian Thunder III',
];
