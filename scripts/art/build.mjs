// node build.mjs <public folder> <sheets.ts> [only,…] : renders everything the games use.
import fs from "node:fs";import {open} from "./gpu.mjs";import {serve} from "./server.mjs";const site=await serve();
const[pub,ts,only]=process.argv.slice(2);const out=pub+"/games/";fs.mkdirSync(out+"icons",{recursive:true});
const N=180,SHEETS={guest:[6,.9],cakes:[8,.9],tiles:[5,.9],use:[6,.9],pieces:[5,.9,"board"],mines:[2,.9],mahjong:[2,.92],bats:[2,.9]};
const page=async()=>{const o=await open();await o.p.goto(site.url);return o};
const write=(f,b64)=>{fs.writeFileSync(out+f,Buffer.from(b64,"base64"));console.log(f,(b64.length*.75/1024|0)+"KB")};
const want=x=>!only||only.split(",").includes(x);const lines={};
const sheet=async(name)=>{const[cols,q,set=name]=SHEETS[name];const{b,p}=await page();const r=await p.evaluate(async([set,cols,n,q,go])=>{const s=(await import("/sets.js")).SETS[set]();const names=Object.keys(s.items);return{names,w:s.w,h:s.h,img:go&&await s.sheet(names,cols,n,q)}},[set,cols,N,q,want(name)]);if(r.img)write(name+".webp",r.img);lines[name]=`  ${name}: { w: ${r.w}, h: ${r.h}, cols: ${cols}, names: ${JSON.stringify(r.names)} },`;await b.close()};
const icons=async()=>{if(!want("icons"))return;const{b,p}=await page();const r=await p.evaluate(async n=>{const s=(await import("/sets.js")).SETS.icons();const o={};for(const k in s.items)o[k]=await s.shoot(k,n);return o},N);for(const k in r)write(`icons/${k}.webp`,r[k]);await b.close()};
const scene=async(x)=>{if(!want(x)&&!want("scenes"))return;const{b,p}=await page();write(x+".webp",await p.evaluate(async([x,n])=>(await import("/scenes.js")).SCENES[x](n,1),[x,x==="town"?320:200]));await b.close()};
await Promise.all([...Object.keys(SHEETS).slice(0,3).map(sheet),icons()]);await Promise.all(Object.keys(SHEETS).slice(3).map(sheet));
await Promise.all(["town","bakery","classroom"].map(scene));await Promise.all(["town-pairs","town-dress","town-cakes","stage","curtain"].map(scene));await Promise.all(["belt","backgammon","checkers"].map(scene));
fs.writeFileSync(ts,`/** Where each picture sits in its sheet. Written by scripts/art/build.mjs. */\nexport const SHEETS = {\n${Object.keys(SHEETS).map(k=>lines[k]).join("\n")}\n} as const;\nexport type Sheet = keyof typeof SHEETS;\n`);
site.close();
