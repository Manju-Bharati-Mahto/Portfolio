/** Windows collection with responsive Harmony artwork and three vector scenes. */
export const drawnWallpapers = [
  { id: "harmony", name: "Harmony" },
  { id: "aurora", name: "Aurora" },
  { id: "hills", name: "Green Hills" },
  { id: "dusk", name: "Dusk" },
] as const;

/** Photos in public/wallpapers, each public domain or CC0. Sources are in public/wallpapers/CREDITS.txt. */
export const photoWallpapers = [
  { id: "lake", name: "Mountain Lake" },
  { id: "waterfall", name: "Waterfall" },
  { id: "forest", name: "Forest Ferns" },
  { id: "pines", name: "Spruce Forest" },
  { id: "lavender", name: "Lavender" },
  { id: "tulips", name: "Tulips" },
  { id: "autumn", name: "Autumn Leaves" },
  { id: "coast", name: "Coastline" },
  { id: "desert", name: "Desert Dawn" },
  { id: "redrocks", name: "Red Rocks" },
  { id: "canyon", name: "Canyon Light" },
  { id: "northern", name: "Northern Lights" },
] as const;

export type DrawnId = (typeof drawnWallpapers)[number]["id"];
export type PhotoId = (typeof photoWallpapers)[number]["id"];
export type WallpaperId = DrawnId | PhotoId;

export const wallpaperGroups: { label: string; items: readonly { id: WallpaperId; name: string }[] }[] = [
  { label: "Windows", items: drawnWallpapers },
  { label: "Nature", items: photoWallpapers },
];
export const wallpapers = wallpaperGroups.flatMap((g) => g.items);

/** The sixteen colours from the Windows 7 Window Color panel, each with its own default intensity. */
export const tints: { name: string; color: string; intensity: number }[] = [
  { name: "Sky", color: "#74b8fc", intensity: 42 },
  { name: "Twilight", color: "#0046ad", intensity: 66 },
  { name: "Sea", color: "#32cdcd", intensity: 50 },
  { name: "Leaf", color: "#14a600", intensity: 40 },
  { name: "Lime", color: "#97d937", intensity: 40 },
  { name: "Sun", color: "#fadc0e", intensity: 33 },
  { name: "Pumpkin", color: "#ff9c00", intensity: 50 },
  { name: "Ruby", color: "#ce0f0f", intensity: 66 },
  { name: "Fuchsia", color: "#ff0099", intensity: 40 },
  { name: "Blush", color: "#fcc7f8", intensity: 44 },
  { name: "Violet", color: "#6e3ba1", intensity: 52 },
  { name: "Lavender", color: "#8d5a94", intensity: 32 },
  { name: "Taupe", color: "#98844c", intensity: 40 },
  { name: "Chocolate", color: "#4f1b1b", intensity: 66 },
  { name: "Slate", color: "#555555", intensity: 50 },
  { name: "Frost", color: "#fcfcfc", intensity: 33 },
];
