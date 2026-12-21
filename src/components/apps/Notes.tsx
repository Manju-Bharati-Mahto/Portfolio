"use client";

import { useState } from "react";

const shades = ["#fff18c","#bcf4ac","#bbe5ff","#ffc9dd","#ddcbff"];
const key = "portfolio.sticky.v1";
const blank = () => ({text:"", color:0});

export default function Notes() {
  const [notes,update] = useState(() => {
    try {
      const items = JSON.parse(localStorage.getItem(key) ?? "null");
      if (Array.isArray(items) && items.length && items.every(n => typeof n?.text==="string" && shades[n.color])) return items as ReturnType<typeof blank>[];
    } catch { /* Storage unavailable */ }
    return [blank()];
  });
  const [i,select] = useState(0);
  const [saved,status] = useState(true);
  const note = notes[i];
  function set(notes:ReturnType<typeof blank>[]) {
    update(notes);
    try { localStorage.setItem(key,JSON.stringify(notes)); status(true); }
    catch { status(false); }
  }
  const change = (patch:Partial<typeof note>) => set(notes.map((n,j)=>j===i?{...n,...patch}:n));
  return <div className="flex h-full flex-col text-[#3d3523]" style={{background:shades[note.color]}}>
    <div className="flex items-center gap-2 bg-black/5 px-2 py-1">
      <button className="item px-2 text-xl" aria-label="New note" onClick={()=>{select(notes.length);set([...notes,blank()])}}>+</button>
      <button className="item px-2" disabled={!i} onClick={()=>select(i-1)} aria-label="Previous note">◀</button>
      {i+1} / {notes.length}
      <button className="item px-2" disabled={i===notes.length-1} onClick={()=>select(i+1)} aria-label="Next note">▶</button>
      <button className="item ml-auto px-2" onClick={()=>{
        if(note.text && !window.confirm("Delete this note?"))return;
        select(Math.max(0,i-1));set(notes.length===1?[blank()]:notes.filter((_,j)=>i!==j));
      }}>Delete</button>
    </div>
    <textarea key={i} autoFocus aria-label="Note" placeholder="Write a note…" className="min-h-0 flex-1 resize-none bg-transparent p-4 text-[19px] outline-none" style={{fontFamily:'"Segoe Print","Comic Sans MS",cursive'}} value={note.text} onChange={e=>change({text:e.target.value})}/>
    <div className="flex gap-2 p-2">{shades.map((color,j)=><button key={color} aria-label={["Yellow","Green","Blue","Pink","Purple"][j]} aria-pressed={note.color===j} className="size-5 rounded-full border border-black/30 aria-pressed:ring-1" style={{background:color}} onClick={()=>change({color:j})}/>)}{!saved && <span>Not saved</span>}</div>
  </div>
}
