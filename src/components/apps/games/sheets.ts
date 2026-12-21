/** Where each picture sits in its sheet. Written by scripts/art/build.mjs. */
export const SHEETS = {
  guest: { w: 420, h: 500, cols: 6, names: ["body","noeyes","nonose","nomouth","clothes-0","clothes-1","clothes-2","clothes-3","clothes-4","eyes-0","eyes-1","eyes-2","eyes-3","eyes-4","nose-0","nose-1","nose-2","nose-3","nose-4","mouth-0","mouth-1","mouth-2","mouth-3","mouth-4","hat-0","hat-1","hat-2","hat-3","hat-4"] },
  cakes: { w: 320, h: 320, cols: 8, names: ["plate","tin-0","glaze-0","sugar-0","batter-0-0","batter-0-1","batter-0-2","filling-0-0","filling-0-1","filling-0-2","icing-0-0","icing-0-1","icing-0-2","tin-1","glaze-1","sugar-1","batter-1-0","batter-1-1","batter-1-2","filling-1-0","filling-1-1","filling-1-2","icing-1-0","icing-1-1","icing-1-2","tin-2","glaze-2","sugar-2","batter-2-0","batter-2-1","batter-2-2","filling-2-0","filling-2-1","filling-2-2","icing-2-0","icing-2-1","icing-2-2","topping-0","topping-1","topping-2"] },
  tiles: { w: 176, h: 176, cols: 5, names: ["cherry","star","crown","flower","moon","heart","gem","cupcake","key","leaf","balloon","bow","jester","peek","clock","batter","chef","back","front"] },
  use: { w: 136, h: 136, cols: 6, names: ["pan-0","batter-0","filling-0","icing-0","topping-0","pan-1","batter-1","filling-1","icing-1","topping-1","pan-2","batter-2","filling-2","icing-2","topping-2","finish-0","finish-1","box"] },
  pieces: { w: 168, h: 168, cols: 5, names: ["man-red","man-white","king-red","king-white","man-brown"] },
  mines: { w: 96, h: 96, cols: 2, names: ["mine","flag"] },
  mahjong: { w: 196, h: 252, cols: 2, names: ["tile","tile-on"] },
  bats: { w: 300, h: 420, cols: 2, names: ["red","black"] },
} as const;
export type Sheet = keyof typeof SHEETS;
