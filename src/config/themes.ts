export type WallpaperId = "harmony" | "aurora" | "hills" | "dusk";

export const wallpapers: { id: WallpaperId; name: string }[] = [
  { id: "harmony", name: "Harmony" },
  { id: "aurora", name: "Aurora" },
  { id: "hills", name: "Green Hills" },
  { id: "dusk", name: "Dusk" },
];

/** Names follow the original Window Color palette. */
export const tints: { name: string; color: string }[] = [
  { name: "Sky", color: "#6fb2e8" },
  { name: "Twilight", color: "#0b4fc4" },
  { name: "Sea", color: "#2fc4c0" },
  { name: "Leaf", color: "#2f9e38" },
  { name: "Sun", color: "#f2c21a" },
  { name: "Pumpkin", color: "#ff8a1e" },
  { name: "Ruby", color: "#c8102e" },
  { name: "Fuchsia", color: "#e0249a" },
  { name: "Violet", color: "#7a3fd0" },
  { name: "Chocolate", color: "#5a3426" },
  { name: "Slate", color: "#5c6670" },
  { name: "Frost", color: "#f4f8fb" },
];
