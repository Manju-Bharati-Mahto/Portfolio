"use client";

import { useEffect, useState } from "react";
import type {AppProps} from "@/config/apps.registry";
import {selectActiveId,useWindowStore} from "@/store/useWindowStore";

const keys = ["←","CE","C","±","√","7","8","9","÷","%","4","5","6","×","1/x","1","2","3","−","=","0",".","+"];
const initial = {display:"0",left:0,op:"",replace:true,repeat:"",rhs:0};
function calculate(s:typeof initial,k:string) {
  if(k==="C" || k==="CE" && s.display==="Error") return initial;
  if(s.display==="Error") s=initial;
  const n=Number(s.display);
  if(k==="CE")return {...s,display:"0",replace:true};
  if(k==="←")return s.replace?s:{...s,display:s.display.slice(0,-1).replace(/^-$|^$/,"0")};
  if(/^[0-9.]$/.test(k)){
    const d=s.replace?"0":s.display;
    if(d.length>=15 || k==="." && d.includes("."))return s;
    return {...s,display:(d==="0" && k!=="."?"":d)+k,replace:false,repeat:""};
  }
  const fmt=(v:number)=>Number.isFinite(v)?String(Number(v.toPrecision(14))):"Error";
  if(["±","√","1/x","%"].includes(k)){
    const v=k==="±"?-n:k==="√"?Math.sqrt(n):k==="1/x"?1/n:n*(s.op==="+"||s.op==="−"?s.left:1)/100;
    return {...s,display:fmt(v),replace:false,repeat:""};
  }
  if(s.op && s.replace && k!=="=") return {...s,op:k};
  const op=s.op || (k==="="?s.repeat:"");
  const a=s.op?s.left:n,b=s.op?n:s.rhs;
  const value=op==="+"?a+b:op==="−"?a-b:op==="×"?a*b:op==="÷"?a/b:n;
  return {...initial,display:fmt(value),left:value,op:k==="="?"":k,repeat:k==="="?op:"",rhs:b};
}
export default function Calculator({windowId}:AppProps){
  const [s,set]=useState(initial);
  const active=useWindowStore(x=>selectActiveId(x)===windowId);
  useEffect(()=>{
    if(!active)return;
    const key=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented || (e.target as HTMLElement)?.closest?.("input,textarea,[contenteditable]"))return;
      const k=({"*":"×","/":"÷","-":"−",Enter:"=",Escape:"C",Backspace:"←",Delete:"CE"} as Record<string,string>)[e.key]??e.key;
      if(keys.includes(k)){e.preventDefault();set(x=>calculate(x,k));}
    };
    document.addEventListener("keydown",key);
    return ()=>document.removeEventListener("keydown",key);
  },[active]);
  return <div className="flex h-full flex-col gap-2 bg-linear-to-b from-[#edf4fc] to-[#cdddef] p-3 text-[#112846]">
    <output className="rounded border border-[#8194ac] bg-linear-to-b from-[#e5effa] to-white px-2 text-right shadow-inner"><span className="block h-5">{s.op && s.left+" "+s.op}</span><span className="block overflow-auto text-[23px] tabular-nums">{s.display}</span></output>
    <div className="grid min-h-0 flex-1 grid-cols-5 grid-rows-5 gap-1">{keys.map(k=><button key={k} className={'calc-key '+(k==="0"?"col-span-2":k==="="?"row-span-2":"")} onClick={()=>set(x=>calculate(x,k))}>{k}</button>)}</div>
  </div>
}
