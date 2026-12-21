"use client";
import { type ChangeEvent, useState } from "react";
import { AlertCircle, ArrowUpRight, Camera, Shield } from "lucide-react";
import { updateMember } from "@/lib/demos/nerve-dept-branding";
import { say } from "../../../main/store";
import { useMe } from "../host";
import { Avatar, cx, L, Segmented } from "../parts/admin";
import { act } from "../store";

type Section = "profile" | "security" | "team";
const TILE = "rounded-[6px] bg-(--nv-canvas) border border-(--nv-border) px-3.5 py-3";
/** Profile, password and team details. The admin and the member use the same page. */
export default function Account() {
  const { me, admin, lead } = useMe();
  const [section, setSection] = useState<Section>("profile");
  const [edit, setEdit] = useState<{ full_name: string; department: string; mobile: string } | null>(null);
  const [pwd, setPwd] = useState({ first: "", again: "" });
  const role = admin ? "Admin" : lead ? "Team Lead" : "Member";
  const permissions = admin ? ["Review daily reports across the team", "Score KRAs and publish final results", "Approve or reject leave requests", "Manage categories, projects and members"]
    : lead ? ["Submit daily work reports", "Run your team's Kanban board", "See your team's reports and projects", "Upload and browse the design gallery"]
    : ["Submit daily work reports", "Upload and browse the design gallery", "Submit a monthly self-appraisal", "Mark team members when the admin switches it on"];
  const photo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return say("Choose an image file.", true);
    if (file.size > 3 * 1024 * 1024) return say("The image must be under 3 MB.", true);
    act((d) => updateMember(d, me.id, { avatar_url: URL.createObjectURL(file) }), "Profile photo updated.");
  };
  const saveProfile = () => {
    if (!edit) return;
    if (edit.mobile && !/^[+\d][\d\s-]{6,}$/.test(edit.mobile)) return say("Enter a phone number, or leave it empty.", true);
    if (act((d) => updateMember(d, me.id, { ...edit, full_name: edit.full_name.trim() }), "Profile updated.")) setEdit(null);
  };
  const savePassword = () => {
    if (pwd.first.length < 8) return say("The password needs at least 8 characters.", true);
    if (pwd.first !== pwd.again) return say("The two passwords do not match.", true);
    setPwd({ first: "", again: "" });
    say("Password accepted. This demo keeps its own sign-in, so the old one still works.");
  };
  const tiles = (list: [string, string][]) => <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">{list.map(([label, value]) => <div key={label} className={TILE}><p className={cx(L.eyebrow, "mb-1")}>{label}</p><p className="text-[13px] font-medium truncate text-(--nv-ink)">{value || "Not set"}</p></div>)}</div>;
  return (
    <div className="space-y-4">
      <Segmented<Section> round={false} className="max-w-md" ariaLabel="Account" value={section} onChange={setSection} options={[{ id: "profile", label: "Profile" }, { id: "security", label: "Security" }, { id: "team", label: "Team" }]} />
      {section === "profile" && (
        <div className={cx(L.card, "p-4 space-y-4")}>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                <Avatar url={me.avatar_url} name={me.full_name} size="xl" />
                <label className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-(--nv-surface) border border-(--nv-border) shadow-sm grid place-items-center cursor-pointer hover:bg-(--nv-canvas) focus-within:ring-2 focus-within:ring-[var(--nerve-primary)]">
                  <Camera className="w-3.5 h-3.5 text-(--nv-sub)" strokeWidth={1.75} /><span className="sr-only">Change your photo</span><input type="file" accept="image/*" className="sr-only" onChange={photo} />
                </label>
              </div>
              <div className="min-w-0"><p className="text-[14px] font-semibold text-(--nv-ink)">{me.full_name}</p><p className="text-[13px] text-(--nv-sub) truncate">{me.email}</p><p className="text-[12px] text-(--nv-sub) mt-1">Choose the camera to change your photo</p></div>
            </div>
            {edit ? <button type="button" onClick={() => setEdit(null)} className={cx(L.btn, L.btnSecondary)}>Cancel</button>
              : <button type="button" onClick={() => setEdit({ full_name: me.full_name, department: me.department, mobile: me.mobile })} className={cx(L.btn, L.btnSecondary)}><ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} /> Edit profile</button>}
          </div>
          {!edit ? tiles([["Full name", me.full_name], ["Designation", me.department], ["Email address", me.email], ["Phone number", me.mobile]]) : <>
            <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
              <label className="block"><span className={L.label}>Full name</span><input value={edit.full_name} onChange={(e) => setEdit({ ...edit, full_name: e.target.value })} className={L.input} /></label>
              <label className="block"><span className={L.label}>Designation</span><input value={edit.department} onChange={(e) => setEdit({ ...edit, department: e.target.value })} className={L.input} placeholder="For example, Graphic Designer" /></label>
              <label className="block"><span className={L.label}>Email address</span><input value={me.email} readOnly disabled className={L.input} /><span className={cx(L.hint, "block")}>The address is also your sign-in, so only an admin can change it.</span></label>
              <label className="block"><span className={L.label}>Phone number</span><input type="tel" value={edit.mobile} onChange={(e) => setEdit({ ...edit, mobile: e.target.value })} className={L.input} placeholder="+91 00000 00000" /></label>
            </div>
            <button type="button" onClick={saveProfile} className={cx(L.btn, L.btnPrimary)}>Save changes</button>
          </>}
        </div>
      )}
      {section === "security" && (
        <form className={cx(L.card, "p-4 space-y-4")} onSubmit={(e) => { e.preventDefault(); savePassword(); }}>
          <div><h3 className={L.cardTitle}><Shield className="w-4 h-4 text-(--nv-sub)" strokeWidth={1.75} /> Change password</h3><p className={cx(L.meta, "mt-0.5")}>Use at least 8 characters with a mix of letters and numbers.</p></div>
          <div className="space-y-3 max-w-md">
            <label className="block"><span className={L.label}>New password</span><input type="password" autoComplete="new-password" value={pwd.first} onChange={(e) => setPwd({ ...pwd, first: e.target.value })} className={L.input} placeholder="At least 8 characters" /></label>
            <label className="block"><span className={L.label}>Confirm new password</span><input type="password" autoComplete="new-password" value={pwd.again} onChange={(e) => setPwd({ ...pwd, again: e.target.value })} className={L.input} placeholder="Repeat the new password" /></label>
            {pwd.again && pwd.first !== pwd.again && <p className="text-[12px] text-(--nv-dc2626) flex items-center gap-1"><AlertCircle className="w-3 h-3" strokeWidth={1.75} /> The passwords do not match</p>}
          </div>
          <button type="submit" disabled={!pwd.first || pwd.first !== pwd.again} className={cx(L.btn, L.btnPrimary)}><Shield className="w-4 h-4" strokeWidth={1.75} /> Update password</button>
        </form>
      )}
      {section === "team" && (
        <div className={cx(L.card, "p-4 space-y-4")}>
          <h3 className={L.cardTitle}>Team information</h3>
          {tiles([["Team", "Branding Team"], ["Role", role], ["Designation", me.department], ["Account ID", me.id.toUpperCase()]])}
          <div className="rounded-[6px] bg-[var(--nerve-primary-soft)] border border-[var(--nerve-primary-soft-border)] p-4">
            <p className={cx(L.eyebrow, "!text-[var(--nerve-primary-text)] mb-1.5")}>Team permissions</p>
            <ul className="text-[12px] text-(--nv-body) space-y-1 list-disc list-inside">{permissions.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        </div>
      )}
    </div>
  );
}
