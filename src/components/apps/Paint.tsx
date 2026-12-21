"use client";

import {useRef,useState,type PointerEvent} from "react";
import {download,point} from "./canvasTools";

const colors=["#111111","#767676","#9b1515","#ed1c24","#ff8500","#ffe100","#25ae45","#00a2e8","#3654cb","#9436ac","#ffffff","#c3c3c3","#b97a57","#ffaec9","#ffc90e","#efe4b0","#b5e61d","#99d9ea","#7092be","#c8bfe7"];
type Position=ReturnType<typeof point>;
export default function Paint(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const drag=useRef<{id:number;start:Position;last:Position}|null>(null);
  const past=useRef<ImageData[]>([]);
  const [tool,choose]=useState("Brush");
  const [color,tint]=useState(colors[0]);
  const [width,size]=useState(5);
  const [count,historySize]=useState(0);
  const context=()=>canvas.current!.getContext("2d",{willReadFrequently:true})!;
  const remember=()=>{
    const c=context();
    past.current.push(c.getImageData(0,0,c.canvas.width,c.canvas.height));
    if(past.current.length>16)past.current.shift();
    historySize(past.current.length);
  };
  const clear=()=>{
    const c=context();
    c.fillStyle="white";
    c.fillRect(0,0,c.canvas.width,c.canvas.height);
  };
  const draw=(e:PointerEvent<HTMLCanvasElement>)=>{
    const d=drag.current;
    if(!d||d.id!==e.pointerId)return;
    const c=context(),p=point(e),free=tool==="Brush"||tool==="Eraser";
    if(!free)c.putImageData(past.current.at(-1)!,0,0);
    c.lineCap="round";c.lineJoin="round";c.lineWidth=width;c.strokeStyle=tool==="Eraser"?"white":color;
    const {x,y}=free?d.last:d.start;
    c.beginPath();
    if(tool==="Rectangle")c.rect(x,y,p.x-x,p.y-y);
    else if(tool==="Oval")c.ellipse((x+p.x)/2,(y+p.y)/2,Math.abs(x-p.x)/2,Math.abs(y-p.y)/2,0,0,Math.PI*2);
    else {c.moveTo(x,y);c.lineTo(p.x,p.y);}
    c.stroke();d.last=p;
  };
  const init=useRef(false);
  return <div className="flex h-full flex-col bg-[#cdddef]">
    <div className="accessory-tools">
      <button className="btn" onClick={()=>{remember();clear()}}>Clear</button>
      <button className="btn" disabled={!count} onClick={()=>{context().putImageData(past.current.pop()!,0,0);historySize(past.current.length)}}>Undo</button>
      <button className="btn btn-default" onClick={()=>download(canvas.current!,"Painting")}>Save PNG</button>
      {["Brush","Eraser","Line","Rectangle","Oval"].map(t=><button className="item p-1" aria-pressed={tool===t} key={t} onClick={()=>choose(t)}>{t}</button>)}
      <select aria-label="Brush size" value={width} onChange={e=>size(Number(e.target.value))}>{[1,3,5,9,16,28].map(n=><option key={n} value={n}>{n} px</option>)}</select>
      <input className="size-9" type="color" value={color} aria-label="Custom color" onChange={e=>tint(e.target.value)}/>
      <div className="grid grid-cols-10 gap-0.5">{colors.map(v=><button key={v} title={v} aria-label={v} aria-pressed={v===color} className="size-4 border border-black/30 aria-pressed:ring-1" style={{backgroundColor:v}} onClick={()=>{tint(v);if(tool==="Eraser")choose("Brush")}}/>)}</div>
    </div>
    <div className="min-h-0 flex-1 overflow-auto p-2">
      <canvas ref={node=>{canvas.current=node;if(node&&!init.current){clear();init.current=true}}} width="1000" height="650" aria-label="Drawing surface" className="block h-auto w-full touch-none cursor-crosshair bg-white shadow-md"
        onPointerDown={e=>{if(drag.current||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);remember();drag.current={id:e.pointerId,start:point(e),last:point(e)};draw(e)}}
        onPointerMove={draw} onPointerUp={e=>{draw(e);if(drag.current?.id===e.pointerId)drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}/>
    </div>
    <div className="status-bar"><span>{tool}</span><span>1000 × 650 px</span></div>
  </div>
}
