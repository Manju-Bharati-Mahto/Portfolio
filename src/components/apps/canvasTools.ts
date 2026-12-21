import type {PointerEvent} from "react";

export function point(e:PointerEvent<HTMLCanvasElement>) {
  const c=e.currentTarget,r=c.getBoundingClientRect();
  return {x:Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*c.width),
    y:Math.round(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*c.height)};
}

export function download(c:HTMLCanvasElement,name:string){
  c.toBlob(blob=>{
    if(!blob)return;
    const link=document.createElement("a");
    link.download=name+".png";
    link.href=URL.createObjectURL(blob);
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  });
}
