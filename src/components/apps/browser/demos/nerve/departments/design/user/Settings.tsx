"use client";
import { useState } from "react";
import { AlertCircle, Camera, Shield } from "lucide-react";
import { roleName } from "@/lib/demos/nerve-dept-design";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { Avatar, C, Field, useMe, useNames } from "../bits";
import { pickedImage } from "../files";
import { change } from "../store";

const Fact = ({ label, value }: { label: string; value: string }) => <div className="min-w-0 rounded-xl border border-gray-100 bg-gray-50 p-3"><p className="mb-0.5 text-xs font-bold text-(--bp-600)">{label}</p><p className="break-words text-sm font-semibold text-(--bp-700)">{value || "Not added"}</p></div>;

export function ProfileForm() {
  const me = useMe();
  const [draft, setDraft] = useState<{ full_name: string; department: string; phone: string } | null>(null);
  const save = (patch: Partial<typeof me>, message: string) => change((d) => ({ ...d, people: d.people.map((p) => (p.id === me.id ? { ...p, ...patch } : p)) }), message);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-5">
          <div className="relative shrink-0">
            <Avatar person={me} size={80} />
            <label title="Change photo" className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-(--nv-surface) shadow-sm focus-within:outline-2 hover:bg-green-50 @max-3xl:h-10 @max-3xl:w-10">
              <Camera className="h-3.5 w-3.5 text-(--bp-700)" /><span className="sr-only">Change photo</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const url = pickedImage(e.target.files?.[0], 3); e.target.value = ""; if (url) save({ avatar_url: url }, "Profile photo updated. It stays in this page only."); }} />
            </label>
          </div>
          <div className="min-w-0"><p className="font-bold text-(--bp-700)">{me.full_name}</p><p className="truncate text-sm font-semibold text-(--bp-600)">{me.email}</p><p className="mt-1 text-xs text-gray-500">Use the camera button to change your photo</p></div>
        </div>
        {draft ? <button type="button" onClick={() => setDraft(null)} className={C.plain}>Cancel</button>
          : <button type="button" onClick={() => setDraft({ full_name: me.full_name, department: me.department, phone: me.phone })} className={cx(C.plain, "!border-2 !border-(--bp-700) !text-(--bp-700)")}>Edit Profile</button>}
      </div>
      {!draft ? (
        <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2"><Fact label="Full name" value={me.full_name} /><Fact label="Designation" value={me.department} /><Fact label="Email address" value={me.email} /><Fact label="Phone number" value={me.phone} /></div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!draft.full_name.trim()) return say("Enter your full name.", true); save({ full_name: draft.full_name.trim(), department: draft.department.trim(), phone: draft.phone.trim() }, "Profile updated."); setDraft(null); }}>
          <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
            <Field label="Full name"><input autoFocus value={draft.full_name} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} className={C.input} /></Field>
            <Field label="Designation"><input value={draft.department} onChange={(e) => setDraft({ ...draft, department: e.target.value })} placeholder="e.g. Graphic Designer" className={C.input} /></Field>
            <Field label="Email address (only the admin can change it)"><input value={me.email} readOnly disabled className={C.input} /></Field>
            <Field label="Phone number"><input type="tel" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className={C.input} /></Field>
          </div>
          <button type="submit" className={C.main}>Save Changes</button>
        </form>
      )}
    </div>
  );
}

export function PasswordForm() {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const apart = !!first && !!second && first !== second;
  return (
    <form className="space-y-5" onSubmit={(e) => {
      e.preventDefault();
      if (first.length < 8) return say("Use at least 8 characters.", true);
      setFirst(""); setSecond("");
      say("Password checked. The demo login keeps its own password, so nothing was changed.");
    }}>
      <div><h3 className="flex items-center gap-2 text-sm font-extrabold text-(--bp-700)"><Shield className="h-4 w-4" /> Change Password</h3><p className={cx(C.note, "mt-0.5")}>Use at least 8 characters with a mix of letters and numbers.</p></div>
      <div className="space-y-3">
        <Field label="New password"><input type="password" autoComplete="new-password" value={first} onChange={(e) => setFirst(e.target.value)} placeholder="Min. 8 characters" className={C.input} /></Field>
        <Field label="Confirm new password"><input type="password" autoComplete="new-password" value={second} onChange={(e) => setSecond(e.target.value)} placeholder="Repeat new password" className={C.input} /></Field>
        {apart && <p className="flex items-center gap-1 text-xs text-red-600"><AlertCircle className="h-3 w-3" /> Passwords do not match</p>}
      </div>
      <button type="submit" disabled={!first || !second || apart} className={C.main}><Shield className="h-4 w-4" /> Update Password</button>
    </form>
  );
}

export default function Settings() {
  const me = useMe();
  const { name } = useNames();
  const [part, setPart] = useState<"Profile" | "Security" | "Team">("Profile");
  return (
    <div className="max-w-2xl space-y-6">
      <div><h1 className={C.h1}>Settings</h1><p className="mt-0.5 text-sm font-semibold text-(--bp-600)">Manage your profile and account preferences.</p></div>
      <div role="tablist" className="flex gap-1 rounded-xl bg-gray-100 p-1">
        {(["Profile", "Security", "Team"] as const).map((s) => <button key={s} type="button" role="tab" aria-selected={part === s} onClick={() => setPart(s)} className={cx("flex-1 rounded-lg py-2 text-sm font-semibold @max-3xl:min-h-10", part === s ? "bg-(--nv-surface) text-gray-800 shadow-sm" : "text-gray-600 hover:text-gray-800")}>{s}</button>)}
      </div>
      <section className={cx(C.card, "p-4 @2xl:p-6")}>
        {part === "Profile" && <ProfileForm />}
        {part === "Security" && <PasswordForm />}
        {part === "Team" && (
          <div className="space-y-4">
            <h3 className="text-sm font-extrabold text-(--bp-700)">Team Information</h3>
            <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2"><Fact label="Team" value="Design Team" /><Fact label="Role" value={roleName(me.role)} /><Fact label="Designation" value={me.department} /><Fact label="Team lead" value={me.managed_by ? name(me.managed_by) : "Reports to the admin"} /></div>
            <div className="rounded-xl border border-green-100 bg-green-50 p-4">
              <p className="mb-1 text-xs font-semibold text-green-800">Team Permissions</p>
              <ul className="list-inside list-disc space-y-1 text-xs text-green-700"><li>Submit daily work reports</li><li>Upload and browse the design gallery</li><li>Submit a monthly self appraisal</li><li>Mark team members when peer marking is on</li></ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
