"use client"
import { useState, type ReactNode } from 'react'
import { AlertCircle, ArrowUpRight, Camera, Phone, Shield } from 'lucide-react'
import { photoProblem, type Profile } from '@/lib/demos/nerve-dept-ops'
import { toast } from '../../../main/host'
import { Badge, L, cx } from '../../../main/ui'
import { editOps, useOps } from '../store'
import { Avatar } from './Avatar'
import { ROLE } from './menu'

const INP = `${L.input} @max-3xl:!h-11`
const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-[6px] bg-(--nv-canvas) border border-(--nv-border) px-3.5 py-3 min-w-0"><p className={cx(L.eyebrow, 'mb-1')}>{label}</p><p className="text-[13px] font-medium truncate text-(--nv-ink)">{value || '-'}</p></div>
)
const Labelled = ({ label, children }: { label: ReactNode; children: ReactNode }) => <label className="block"><span className={L.label}>{label}</span>{children}</label>

function ProfileCard() {
  const profile = useOps(s => s.data.profile)
  const [draft, setDraft] = useState<Profile | null>(null)
  const pickPhoto = (file: File | undefined) => {
    if (!file) return
    const problem = photoProblem([file]) ?? (file.size > 3 * 1024 * 1024 ? 'Image must be under 3 MB.' : null)
    if (problem) return toast.error(problem)
    editOps(d => ({ ...d, profile: { ...d.profile, photo: URL.createObjectURL(file) } }))
    toast.success('Profile photo updated for this demo.')
  }
  const save = () => {
    if (!draft?.full_name.trim()) return toast.error('Enter your name.')
    editOps(d => ({ ...d, profile: { ...d.profile, full_name: draft.full_name.trim(), department: draft.department.trim(), phone: draft.phone.trim() } }))
    toast.success('Profile updated!')
    setDraft(null)
  }
  return (
    <div className={cx(L.card, 'p-4 space-y-4')}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 @max-3xl:gap-7 min-w-0">
          <div className="relative shrink-0">
            <Avatar className="w-14 h-14 text-[18px]" />
            <label className="absolute -bottom-1 -right-1 w-7 h-7 @max-3xl:w-10 @max-3xl:h-10 @max-3xl:-bottom-4 @max-3xl:-right-5 rounded-full bg-(--nv-surface) border border-(--nv-border) flex items-center justify-center cursor-pointer hover:bg-(--nv-canvas) focus-within:ring-2 focus-within:ring-(--nerve-primary)" title="Change photo">
              <Camera className="w-3.5 h-3.5 text-(--nv-sub)" strokeWidth={1.75} />
              <input type="file" accept="image/*" aria-label="Change photo" className="sr-only" onChange={e => pickPhoto(e.target.files?.[0])} />
            </label>
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-(--nv-ink)">{profile.full_name}</p>
            <p className="text-[13px] text-(--nv-sub) truncate">{profile.email}</p>
            <p className="text-[12px] text-(--nv-faint) mt-1">Click the camera icon to change your photo</p>
          </div>
        </div>
        <button type="button" onClick={() => setDraft(draft ? null : profile)} className={cx(L.btn, L.btnSecondary, '@max-3xl:!h-10')}>{draft ? 'Cancel' : <><ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} /> Edit Profile</>}</button>
      </div>
      {draft ? (
        <>
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
            <Labelled label="Full Name"><input value={draft.full_name} onChange={e => setDraft({ ...draft, full_name: e.target.value })} className={INP} placeholder="Your full name" /></Labelled>
            <Labelled label="Designation / Role"><input value={draft.department} onChange={e => setDraft({ ...draft, department: e.target.value })} className={INP} placeholder="e.g. Brand Operations" /></Labelled>
            <Labelled label="Email Address"><span className="relative block"><input value={profile.email} readOnly className={cx(INP, '!bg-(--nv-canvas) cursor-not-allowed !text-(--nv-faint) !pr-28')} /><Badge hue="amber" className="absolute right-2 inset-y-0 my-auto !h-5 !text-[11px]">Contact admin</Badge></span></Labelled>
            <Labelled label={<span className="flex items-center gap-1"><Phone className="w-3 h-3" strokeWidth={1.75} /> Phone Number</span>}><input type="tel" value={draft.phone} onChange={e => setDraft({ ...draft, phone: e.target.value })} className={INP} /></Labelled>
          </div>
          <button type="button" onClick={save} className={cx(L.btn, L.btnPrimary, '@max-3xl:!h-10')}>Save Changes</button>
        </>
      ) : (
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
          <Fact label="Full Name" value={profile.full_name} /><Fact label="Designation / Role" value={profile.department} /><Fact label="Email Address" value={profile.email} /><Fact label="Phone Number" value={profile.phone} />
        </div>
      )}
    </div>
  )
}

function SecurityCard() {
  const [first, setFirst] = useState('')
  const [again, setAgain] = useState('')
  const differ = !!first && !!again && first !== again
  const save = () => {
    if (first.length < 8) return toast.error('Minimum 8 characters required.')
    toast.success('Password change accepted. The demo login keeps its usual password.')
    setFirst('')
    setAgain('')
  }
  return (
    <div className={cx(L.card, 'p-4 space-y-4')}>
      <div><h3 className={L.cardTitle}><Shield className="w-4 h-4 text-(--nv-sub)" strokeWidth={1.75} /> Change Password</h3><p className={cx(L.meta, 'mt-0.5')}>Use at least 8 characters with a mix of letters and numbers.</p></div>
      <div className="space-y-3 max-w-md">
        <Labelled label="New Password"><input type="password" autoComplete="new-password" value={first} onChange={e => setFirst(e.target.value)} className={INP} placeholder="Min. 8 characters" /></Labelled>
        <Labelled label="Confirm New Password"><input type="password" autoComplete="new-password" value={again} onChange={e => setAgain(e.target.value)} className={INP} placeholder="Repeat new password" /></Labelled>
        {differ && <p className="text-[12px] text-(--nv-dc2626) flex items-center gap-1"><AlertCircle className="w-3 h-3" strokeWidth={1.75} /> Passwords do not match</p>}
      </div>
      <button type="button" onClick={save} disabled={!first || first !== again} className={cx(L.btn, L.btnPrimary, '@max-3xl:!h-10')}><Shield className="w-4 h-4" strokeWidth={1.75} /> Update Password</button>
    </div>
  )
}

function TeamCard() {
  const profile = useOps(s => s.data.profile)
  return (
    <div className={cx(L.card, 'p-4 space-y-4')}>
      <h3 className={L.cardTitle}>Team Information</h3>
      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3"><Fact label="Team" value="Branding Team" /><Fact label="Role" value={ROLE} /><Fact label="Department" value={profile.department} /><Fact label="Account ID" value="OPS-0001" /></div>
      <div className="rounded-[6px] bg-(--nerve-primary-soft) border border-(--nerve-primary-soft-border) p-4">
        <p className={cx(L.eyebrow, '!text-(--nerve-primary-text) mb-1.5')}>Team Permissions</p>
        <ul className="text-[12px] text-(--nv-body) space-y-1 list-disc list-inside">
          {['Track, allocate and receive every frame', 'Raise requirements and record vendor quotations', 'Approve quotations and issue work orders', 'Verify finished work and hand over deliveries'].map(t => <li key={t}>{t}</li>)}
        </ul>
      </div>
    </div>
  )
}

const SECTIONS = { Profile: ProfileCard, Security: SecurityCard, Team: TeamCard }
export default function Account() {
  const [section, setSection] = useState<keyof typeof SECTIONS>('Profile')
  const Section = SECTIONS[section]
  return (
    <div className="space-y-4">
      <div role="tablist" className="flex items-center gap-1 p-1 rounded-[6px] border border-(--nv-border) bg-(--nv-canvas) w-full max-w-md">
        {(Object.keys(SECTIONS) as (keyof typeof SECTIONS)[]).map(name => (
          <button key={name} type="button" role="tab" aria-selected={section === name} onClick={() => setSection(name)} className={cx('flex-1 h-8 @max-3xl:h-10 rounded-[5px] text-[13px] font-medium', section === name ? 'bg-(--nerve-primary) text-(--nerve-on-primary)' : 'text-(--nv-sub) hover:text-(--nv-ink) hover:bg-(--nv-surface)')}>{name}</button>
        ))}
      </div>
      <Section />
    </div>
  )
}
