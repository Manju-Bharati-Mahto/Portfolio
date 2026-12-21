"use client";

import {useEffect,useRef,useState} from "react";
import {download,point} from "./canvasTools";

function stop(stream?:MediaStream|null){stream?.getTracks().forEach(t=>t.stop())}

export default function Snipping(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const original=useRef<HTMLCanvasElement|null>(null);
  const offset=useRef({x:0,y:0});
  const active=useRef<MediaStream|null>(null);
  const start=useRef<ReturnType<typeof point>|null>(null);
  const [message,status]=useState("Click New, then choose a tab, window or screen. Only one frame is captured.");
  const [ready,set]=useState(false);
  const [busy,wait]=useState(false);
  useEffect(()=>()=>stop(active.current),[]);
  function crop(x=0,y=0,w=original.current!.width,h=original.current!.height){
    const c=canvas.current!;
    offset.current={x,y};
    c.width=w;c.height=h;
    c.getContext("2d")!.drawImage(original.current!,x,y,w,h,0,0,w,h);
    status(w+" × "+h+" px. Drag to crop or save the image.");
  }
  async function capture(){
    if(!navigator.mediaDevices?.getDisplayMedia){status("Screen capture needs a supported desktop browser on localhost or HTTPS.");return}
    wait(true);
    try{
      const stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
      if(!canvas.current){stop(stream);return}
      active.current=stream;
      const video=document.createElement("video");
      video.muted=true;video.srcObject=stream;
      await video.play();
      if(!canvas.current)return;
      const frame=document.createElement("canvas");
      frame.width=video.videoWidth;frame.height=video.videoHeight;
      frame.getContext("2d")!.drawImage(video,0,0);
      original.current=frame;
      set(true);crop();
    }catch{status("Capture cancelled or unavailable. Choose New to try again.")}
    finally{stop(active.current);active.current=null;wait(false)}
  }
  return <div className="flex h-full flex-col bg-[#eef4fb]">
    <div className="accessory-tools">
      <button className="btn btn-default" disabled={busy} onClick={capture}>New</button>
      <button className="btn" disabled={!ready} onClick={()=>crop()}>Reset crop</button>
      <button className="btn" disabled={!ready} onClick={()=>download(canvas.current!,"Snip")}>Save PNG</button>
    </div>
    <p className="p-3" role="status">{message}</p>
    <div className="min-h-0 flex-1 overflow-auto p-2">
      <canvas ref={canvas} hidden={!ready} className="w-full touch-none cursor-crosshair shadow" aria-label="Drag to crop"
        onPointerDown={e=>{if(!e.isPrimary)return; e.currentTarget.setPointerCapture(e.pointerId);start.current=point(e)}}
        onPointerMove={e=>{
          if(!start.current||!e.isPrimary)return;
          const a=start.current,p=point(e),c=e.currentTarget,ctx=c.getContext("2d")!;
          ctx.drawImage(original.current!,-offset.current.x,-offset.current.y);
          ctx.strokeStyle="#e22121";ctx.lineWidth=Math.max(2,c.width/c.clientWidth*2);ctx.strokeRect(a.x,a.y,p.x-a.x,p.y-a.y);
        }}
        onPointerUp={e=>{
          if(!start.current||!e.isPrimary)return;
          const a=start.current,p=point(e),w=Math.abs(p.x-a.x),h=Math.abs(p.y-a.y);
          start.current=null;
          if(w>1&&h>1)crop(offset.current.x+Math.min(a.x,p.x),offset.current.y+Math.min(a.y,p.y),w,h);
          else crop(offset.current.x,offset.current.y,e.currentTarget.width,e.currentTarget.height);
        }} onPointerCancel={()=>{start.current=null;crop()}}/>
    </div>
  </div>
}
