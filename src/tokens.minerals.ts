/**
 * Dual-role mineral palette definitions (`solid` + `ink`) for Dark and Light themes.
 * Imported by `src/tokens.source.ts` as the single source of truth for token codegen.
 */

export interface MineralTokenDef {
  readonly solid: string;
  readonly solidHover: string;
  readonly onSolid: string;
  readonly ink: string;
  readonly base: string;
  readonly bright: string;
  readonly soft: string;
  readonly on: string;
}

type MineralTuple = readonly [
  solid: string,
  solidHover: string,
  onSolid: string,
  ink: string,
  bright: string,
  soft: string,
  on: string,
];

function fromTuple(t: MineralTuple): MineralTokenDef {
  return {
    solid: t[0],
    solidHover: t[1],
    onSolid: t[2],
    ink: t[3],
    base: t[3],
    bright: t[4],
    soft: t[5],
    on: t[6],
  };
}

const DARK_MINERAL_BLUE = fromTuple([
  "#2d688d",
  "#35759d",
  "#ffffff",
  "#7bbbe3",
  "#a3d2ee",
  "rgba(123, 187, 227, 0.14)",
  "#071520",
]);

const LIGHT_MINERAL_BLUE = fromTuple([
  "#2b668c",
  "#215373",
  "#ffffff",
  "#276084",
  "#1d4a66",
  "rgba(39, 96, 132, 0.1)",
  "#fcfbf9",
]);

export const DARK_MINERALS = {
  indigo: DARK_MINERAL_BLUE,
  blue: DARK_MINERAL_BLUE,
  sage: fromTuple([
    "#1d7653",
    "#22825c",
    "#ffffff",
    "#62c69c",
    "#8fd9b9",
    "rgba(34, 130, 92, 0.15)",
    "#061b12",
  ]),
  plum: fromTuple([
    "#a33f8a",
    "#b14896",
    "#ffffff",
    "#d992c7",
    "#e7b2d9",
    "rgba(177, 72, 150, 0.16)",
    "#210b1c",
  ]),
  violet: fromTuple([
    "#6850c8",
    "#755dd4",
    "#ffffff",
    "#b6a6f4",
    "#cfc4f8",
    "rgba(117, 93, 212, 0.16)",
    "#150e29",
  ]),
  amber: fromTuple([
    "#d99726",
    "#e4a63a",
    "#171104",
    "#e8b962",
    "#f2cf8c",
    "rgba(217, 151, 38, 0.15)",
    "#1c1304",
  ]),
  rose: fromTuple([
    "#bd3346",
    "#cc3b4f",
    "#ffffff",
    "#f0929c",
    "#f6b5bc",
    "rgba(204, 59, 79, 0.16)",
    "#24080c",
  ]),
  teal: fromTuple([
    "#10746c",
    "#148078",
    "#ffffff",
    "#5ec7be",
    "#8fdad3",
    "rgba(20, 128, 120, 0.15)",
    "#061917",
  ]),
  terracotta: fromTuple([
    "#bd4620",
    "#cb4e26",
    "#ffffff",
    "#eb9475",
    "#f4b59e",
    "rgba(203, 78, 38, 0.16)",
    "#220c05",
  ]),
  cerulean: fromTuple([
    "#0e7291",
    "#137e9f",
    "#ffffff",
    "#5ec2e3",
    "#90d6ee",
    "rgba(19, 126, 159, 0.16)",
    "#061921",
  ]),
} as const;

export const LIGHT_MINERALS = {
  indigo: LIGHT_MINERAL_BLUE,
  blue: LIGHT_MINERAL_BLUE,
  sage: fromTuple([
    "#1d7a55",
    "#166546",
    "#ffffff",
    "#176345",
    "#114e36",
    "rgba(29, 122, 85, 0.1)",
    "#ffffff",
  ]),
  plum: fromTuple([
    "#8e3176",
    "#782663",
    "#ffffff",
    "#772562",
    "#5e1c4d",
    "rgba(142, 49, 118, 0.1)",
    "#ffffff",
  ]),
  violet: fromTuple([
    "#634bc2",
    "#523ca8",
    "#ffffff",
    "#503aa4",
    "#3e2b85",
    "rgba(99, 75, 194, 0.1)",
    "#ffffff",
  ]),
  amber: fromTuple([
    "#c07a0b",
    "#af6d07",
    "#140d02",
    "#7f4d06",
    "#663c04",
    "rgba(192, 122, 11, 0.12)",
    "#ffffff",
  ]),
  rose: fromTuple([
    "#be3044",
    "#a42537",
    "#ffffff",
    "#9e2335",
    "#801a29",
    "rgba(190, 48, 68, 0.1)",
    "#ffffff",
  ]),
  teal: fromTuple([
    "#117870",
    "#0d635c",
    "#ffffff",
    "#0e615a",
    "#0a4d47",
    "rgba(17, 120, 112, 0.1)",
    "#ffffff",
  ]),
  terracotta: fromTuple([
    "#c24822",
    "#a93c1a",
    "#ffffff",
    "#9d3919",
    "#802c12",
    "rgba(194, 72, 34, 0.1)",
    "#ffffff",
  ]),
  cerulean: fromTuple([
    "#0d7494",
    "#09607c",
    "#ffffff",
    "#0b5e79",
    "#084a60",
    "rgba(13, 116, 148, 0.1)",
    "#ffffff",
  ]),
} as const;
