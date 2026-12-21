// Opens a Chrome that draws on the graphics card. Needs `npm i --no-save playwright-core`.
import { chromium } from "playwright-core";

export const open = async () => {
  const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" }), args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const p = await b.newPage();
  p.setDefaultTimeout(300000);
  p.on("pageerror", (e) => console.log("ERR", e.message));
  return { b, p };
};
