/* 地形枚举 / 地形属性表 / 抬升高度 */
const T = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, JUNGLE: 4, HIGHLAND: 5, ROCK: 6 };
const TERRAIN = [
  { n: '深海', c: [16, 44, 68], walk: false },
  { n: '浅滩', c: [42, 112, 132], walk: false },
  { n: '沙滩', c: [224, 203, 148], walk: true },
  { n: '草地', c: [122, 168, 82], walk: true },
  { n: '丛林', c: [62, 118, 62], walk: true },
  { n: '高地', c: [146, 158, 100], walk: true },
  { n: '岩石', c: [150, 148, 138], walk: true },
];
/* 图块抬升高度（px）：高地与岩石形成山体/悬崖 */
const ELEV = [0, 0, 0, 0, 0, 32, 80];
