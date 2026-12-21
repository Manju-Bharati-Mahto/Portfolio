"use client";
import { useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, Check, ImagePlus, RotateCcw, Trash2, Upload } from 'lucide-react'
import { publicUrl, setStyle as storeStyle, type QrCode } from '@/lib/demos/nerve-dept-content-qrrules'
import { DEFAULT_STYLE, LOGO_MAX, LOGO_MIN, renderStyledSvg, sanitizeStyle, styleOf, type EyeStyle, type ModuleStyle, type QrStyle } from '@/lib/demos/nerve-dept-content-qrstyle'
import { useStep } from '../hooks'
import { logoFrom, svgSrc } from './artwork'
import { CHECKS, Choice, Switch, cap } from './bits'

const PRESETS: { name: string; style: Partial<QrStyle> }[] = [
  { name: 'Classic', style: { dark: '#000000', light: '#ffffff', gradient: null, moduleStyle: 'square', eyeStyle: 'square', eyeColor: null } },
  { name: 'Riverside navy', style: { dark: '#0b2a5b', light: '#ffffff', gradient: null, moduleStyle: 'rounded', eyeStyle: 'rounded', eyeColor: '#c2410c' } },
  { name: 'Sunset', style: { gradient: { type: 'linear', from: '#9d174d', to: '#c2410c', angle: 45 }, moduleStyle: 'rounded', eyeStyle: 'rounded', eyeColor: null, light: '#ffffff' } },
  { name: 'Ocean dots', style: { gradient: { type: 'radial', from: '#0c4a6e', to: '#0f766e', angle: 0 }, moduleStyle: 'dots', eyeStyle: 'circle', eyeColor: null, light: '#ffffff' } },
  { name: 'Royal', style: { gradient: { type: 'linear', from: '#312e81', to: '#6d28d9', angle: 135 }, moduleStyle: 'dots', eyeStyle: 'rounded', eyeColor: '#1e1b4b', light: '#ffffff' } },
  { name: 'Forest', style: { dark: '#14532d', light: '#f7fee7', gradient: null, moduleStyle: 'rounded', eyeStyle: 'circle', eyeColor: null } },
]

const CAPTIONS = ['Scan me', 'Scan to apply', 'Scan for details', 'Scan to register']

/** A design in a few words, for the audit log. */
const describe = (s: QrStyle) => [
  s.moduleStyle !== 'square' && `${s.moduleStyle} modules`, s.eyeStyle !== 'square' && `${s.eyeStyle} corners`, s.gradient ? `${s.gradient.type} gradient` : `colour ${s.dark.toUpperCase()}`,
  s.eyeColor && 'custom corner colour', s.logo && 'logo', s.frame && `frame "${s.frame.text}"`,
].filter(Boolean).join(' · ')

export default function AppearanceStudio({ qr }: { qr: QrCode }) {
  const saved = styleOf(qr.style)
  const [style, setStyle] = useState<QrStyle>(saved)
  const [logoErr, setLogoErr] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const { runQr } = useStep()
  const dirty = JSON.stringify(style) !== JSON.stringify(saved)
  const set = (patch: Partial<QrStyle>) => setStyle(s => ({ ...s, ...patch }))
  const checked = sanitizeStyle(style)
  const error = checked.ok ? null : checked.error
  const save = () => { if (checked.ok && runQr((q, s) => storeStyle(q, s, qr.id, checked.style, describe(checked.style)), 'Design saved. The link in the code is the same.')) setStyle(checked.style) }
  async function onLogo(f: File | undefined) {
    if (!f) return
    setLogoErr(null)
    try { set({ logo: await logoFrom(f) }) } catch (e) { setLogoErr(e instanceof Error ? e.message : 'Could not read that image.') }
  }
  const { gradient, frame } = style
  // While a colour can't be scanned, the last good design stays in view, faded
  const previewSrc = svgSrc(renderStyledSvg(publicUrl(qr), checked.ok ? checked.style : saved, { title: qr.title }))

  return (
    <div className="grid @5xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
      {/* Controls */}
      <div className="space-y-5">
        <Section title="Presets" hint="Start from a look, then fine-tune it.">
          <div className="grid grid-cols-3 @2xl:grid-cols-6 gap-2">
            {PRESETS.map(p => (
              <button key={p.name} type="button" onClick={() => set({ ...p.style, frame: style.frame ? { ...style.frame, color: p.style.gradient?.from ?? p.style.dark ?? style.frame.color } : null })}
                className="group rounded-xl border border-(--c-border) bg-(--c-background) p-2 text-left hover:border-indigo-300 hover:shadow-sm transition">
                <PresetSwatch style={{ ...DEFAULT_STYLE, ...p.style }} />
                <div className="mt-1.5 text-[11px] font-medium text-(--c-foreground) truncate text-center">{p.name}</div>
              </button>
            ))}
          </div>
        </Section>

        <Section title="Colours" hint="Codes must stay dark on a light background to scan.">
          <div className="mb-4"><Choice label="Fill" value={gradient ? 'gradient' : 'solid'} options={[{ id: 'solid', label: 'Solid' }, { id: 'gradient', label: 'Gradient' }]}
            onPick={v => set({ gradient: v === 'solid' ? null : gradient ?? { type: 'linear', from: style.dark, to: '#6d28d9', angle: 45 } })} /></div>

          {gradient ? (
            <div className="space-y-4">
              <div className="grid @2xl:grid-cols-3 gap-3">
                <div>
                  <FieldLabel>Type</FieldLabel>
                  <Choice label="Gradient type" value={gradient.type} options={[{ id: 'linear', label: 'Linear' }, { id: 'radial', label: 'Radial' }]} onPick={type => set({ gradient: { ...gradient, type } })} />
                </div>
                <ColorField label="From" value={gradient.from} onChange={from => set({ gradient: { ...gradient, from } })} />
                <ColorField label="To" value={gradient.to} onChange={to => set({ gradient: { ...gradient, to } })} />
              </div>
              {gradient.type === 'linear' && (
                <div>
                  <FieldLabel>Angle · {Math.round(gradient.angle)} degrees</FieldLabel>
                  <input type="range" aria-label="Angle" className="w-full accent-indigo-600" value={gradient.angle} min={0} max={360} step={5} onChange={e => set({ gradient: { ...gradient, angle: Number(e.target.value) } })} />
                </div>
              )}
              <ColorField label="Background" value={style.light} onChange={light => set({ light })} />
            </div>
          ) : (
            <div className="grid @2xl:grid-cols-2 gap-3">
              <ColorField label="Foreground" value={style.dark} onChange={dark => set({ dark })} />
              <ColorField label="Background" value={style.light} onChange={light => set({ light })} />
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-(--c-muted)/40 px-3 py-2.5">
            <div>
              <div className="text-sm text-(--c-foreground)">Custom corner colour</div>
              <div className="text-[11px] text-(--c-muted-foreground)">Colour the three corner squares separately.</div>
            </div>
            <div className="flex items-center gap-3">
              {style.eyeColor && <ColorSwatchInput label="Corner colour" value={style.eyeColor} onChange={eyeColor => set({ eyeColor })} />}
              <Switch label="Custom corner colour" on={!!style.eyeColor} onChange={on => set({ eyeColor: on ? '#c2410c' : null })} />
            </div>
          </div>
        </Section>

        <Section title="Shape">
          <div className="grid @2xl:grid-cols-2 gap-5">
            <div>
              <FieldLabel>Modules</FieldLabel>
              <Choice label="Modules" value={style.moduleStyle} options={(['square', 'rounded', 'dots'] as const).map(id => ({ id, label: cap(id), icon: <ModuleIcon kind={id} /> }))} onPick={moduleStyle => set({ moduleStyle })} />
            </div>
            <div>
              <FieldLabel>Corners</FieldLabel>
              <Choice label="Corners" value={style.eyeStyle} options={(['square', 'rounded', 'circle'] as const).map(id => ({ id, label: cap(id), icon: <EyeIcon kind={id} /> }))} onPick={eyeStyle => set({ eyeStyle })} />
            </div>
          </div>
        </Section>

        <Section title="Logo" hint="Uploaded into the code itself. A logo switches to high error-correction (H) so the code still scans.">
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden"
            onChange={e => { void onLogo(e.target.files?.[0]); e.target.value = '' }} />
          {style.logo ? (
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-lg border border-(--c-border) bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:12px_12px] flex items-center justify-center overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element -- made in this browser */}
                <img src={style.logo} alt="Logo" className="max-w-full max-h-full object-contain" />
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <FieldLabel>Size · {Math.round(style.logoSize * 100)}% of the code</FieldLabel>
                <input type="range" aria-label="Logo size" className="w-full accent-indigo-600" value={style.logoSize} min={LOGO_MIN} max={LOGO_MAX} step={0.01} onChange={e => set({ logoSize: Number(e.target.value) })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <button type="button" onClick={() => fileRef.current?.click()} className="text-xs px-2.5 py-1.5 rounded-lg border border-(--c-border) hover:bg-(--c-accent) inline-flex items-center gap-1"><Upload className="w-3.5 h-3.5" /> Replace</button>
                <button type="button" onClick={() => set({ logo: null })} className="text-xs px-2.5 py-1.5 rounded-lg border border-(--c-border) hover:bg-(--c-accent) text-rose-600 inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Remove</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); void onLogo(e.dataTransfer.files?.[0]) }}
              className="w-full rounded-xl border-2 border-dashed border-(--c-border) hover:border-indigo-300 hover:bg-indigo-50 transition py-7 flex flex-col items-center gap-2 text-(--c-muted-foreground)">
              <ImagePlus className="w-6 h-6" />
              <span className="text-sm"><b className="text-(--c-foreground)">Upload a logo</b> or drop an image here</span>
              <span className="text-[11px]">PNG, JPG, WebP or SVG · resized automatically</span>
            </button>
          )}
          {logoErr && <p className="text-xs text-rose-600 mt-2">{logoErr}</p>}
        </Section>

        <Section title="Frame" hint="A caption band under the code, outside the scan area.">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-(--c-foreground)">Add a caption frame</span>
            <Switch label="Add a caption frame" on={!!frame} onChange={on => set({ frame: on ? { text: 'Scan me', color: gradient?.from ?? style.dark } : null })} />
          </div>
          {frame && (
            <div className="mt-4 space-y-3">
              <div className="grid @2xl:grid-cols-[1fr_auto] gap-3 items-end">
                <div>
                  <FieldLabel>Caption</FieldLabel>
                  <input className="hub-input" maxLength={24} aria-label="Caption" value={frame.text}
                    onChange={e => set({ frame: { ...frame, text: e.target.value } })} />
                </div>
                <ColorField label="Frame colour" value={frame.color} onChange={color => set({ frame: { ...frame, color } })} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CAPTIONS.map(c => (
                  <button key={c} type="button" onClick={() => set({ frame: { ...frame, text: c } })}
                    className={`text-[11px] px-2.5 py-1 rounded-full border transition ${frame.text === c ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-(--c-border) text-(--c-muted-foreground) hover:border-indigo-300'}`}>{c}</button>
                ))}
              </div>
            </div>
          )}
        </Section>
      </div>

            <div className="@5xl:sticky @5xl:top-4 space-y-3">
        <div className="hub-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] uppercase tracking-wider text-(--c-muted-foreground)">Live preview</span>
            {dirty ? <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Unsaved</span>
              : <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 inline-flex items-center gap-1"><Check className="w-3 h-3" />Saved</span>}
          </div>
          <div className={`rounded-xl ${CHECKS} p-5 flex items-center justify-center min-h-[280px] transition-opacity ${error ? 'opacity-40' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- made in this browser */}
            <img src={previewSrc} alt="QR preview" className="w-full max-w-[260px] h-auto drop-shadow-sm" />
          </div>
          {error && (
            <div className="mt-3 flex gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> <span>{error}</span>
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={save} disabled={!dirty || !!error}
              className="flex-1 text-sm py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:opacity-90 disabled:opacity-40 inline-flex items-center justify-center gap-1.5">
              <Check className="w-4 h-4" /> Save design
            </button>
            <button type="button" onClick={() => setStyle(saved)} disabled={!dirty}
              className="text-sm px-3 py-2.5 rounded-lg border border-(--c-border) hover:bg-(--c-accent) disabled:opacity-40" title="Discard changes" aria-label="Discard changes">
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-(--c-muted-foreground) mt-3 leading-relaxed">
            Every design encodes the same link, so changing the design never changes where the code goes.
          </p>
        </div>
      </div>
    </div>
  )
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="hub-card p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-(--c-foreground)">{title}</h3>
        {hint && <p className="text-[11px] text-(--c-muted-foreground) mt-0.5">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <div className="text-[11px] font-medium uppercase tracking-wider text-(--c-muted-foreground) mb-2">{children}</div>
}

function ColorSwatchInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="relative w-10 h-10 rounded-lg border border-(--c-border) overflow-hidden cursor-pointer shrink-0" style={{ background: value }}>
      <input type="color" value={value} onChange={e => onChange(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" aria-label={`Pick ${label.toLowerCase()}`} />
    </label>
  )
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  // Half-typed codes stay in the box until they are a colour
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <ColorSwatchInput label={label} value={value} onChange={onChange} />
        <input className="hub-input font-mono text-xs uppercase" value={typed ?? value} onBlur={() => setTyped(null)} maxLength={7} aria-label={`${label} hex`}
          onChange={e => { const full = /^#[0-9a-f]{6}$/i.test(e.target.value); setTyped(full ? null : e.target.value); if (full) onChange(e.target.value.toLowerCase()) }} />
      </div>
    </div>
  )
}

function PresetSwatch({ style }: { style: QrStyle }) {
  const ink = style.gradient ? `linear-gradient(${style.gradient.angle}deg, ${style.gradient.from}, ${style.gradient.to})` : style.dark
  const r = style.moduleStyle === 'dots' ? '50%' : style.moduleStyle === 'rounded' ? '30%' : '0'
  const cells = [1, 0, 1, 0, 1, 1, 1, 1, 0]
  return (
    <div className="w-12 h-12 mx-auto rounded-lg p-1.5 grid grid-cols-3 gap-[3px]" style={{ background: style.light, border: '1px solid rgba(0,0,0,.06)' }}>
      {cells.map((on, i) => <span key={i} style={{ background: on ? ink : 'transparent', borderRadius: r }} />)}
    </div>
  )
}

function ModuleIcon({ kind }: { kind: ModuleStyle }) {
  const cells = [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]
  return (
    <svg width="22" height="22" viewBox="0 0 3 3" aria-hidden="true">
      {cells.map(([x, y]) => kind === 'dots'
        ? <circle key={`${x}${y}`} cx={x + 0.5} cy={y + 0.5} r={0.42} fill="currentColor" />
        : <rect key={`${x}${y}`} x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} rx={kind === 'rounded' ? 0.3 : 0} fill="currentColor" />)}
    </svg>
  )
}

function EyeIcon({ kind }: { kind: EyeStyle }) {
  return (
    <svg width="22" height="22" viewBox="0 0 7 7" aria-hidden="true">
      {kind === 'circle' ? (<>
        <circle cx="3.5" cy="3.5" r="3.5" fill="currentColor" /><circle cx="3.5" cy="3.5" r="2.5" fill="white" /><circle cx="3.5" cy="3.5" r="1.5" fill="currentColor" />
      </>) : (<>
        <rect width="7" height="7" rx={kind === 'rounded' ? 2 : 0} fill="currentColor" />
        <rect x="1" y="1" width="5" height="5" rx={kind === 'rounded' ? 1.4 : 0} fill="white" />
        <rect x="2" y="2" width="3" height="3" rx={kind === 'rounded' ? 0.9 : 0} fill="currentColor" />
      </>)}
    </svg>
  )
}
