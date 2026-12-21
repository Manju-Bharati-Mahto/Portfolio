"use client";
import { useState } from "react";
import { DEPARTMENTS } from "@/lib/demos/nerve-main";
import { DESK_ROLE_LABEL } from "@/lib/demos/nerve-dept-content";
import { say } from "../../../main/store";
import { L, Modal, cx } from "../../../main/ui";
import { useData, useMe, useStep } from "../hooks";

/** The signed-in person's own details. */
export default function ProfileModal({ onClose }: { onClose: () => void }) {
  const me = useMe();
  const person = useData().people.find((p) => p.id === me.id)!;
  const [name, setName] = useState(person.full_name);
  const [mobile, setMobile] = useState(person.mobile ?? "");
  const [department, setDepartment] = useState(person.department);
  const { run } = useStep();
  const save = () => {
    if (run((d, s) => ({ ...d, people: d.people.map((p) => (p.id === me.id ? { ...p, full_name: name.trim(), mobile: mobile.trim() || null, department, updated_at: s.now } : p)) }), "Profile saved.")) onClose();
  };
  return (
    <Modal title="My Profile" subtitle={`${DESK_ROLE_LABEL[me.desk_role]} · Content Team`} onClose={onClose} size="sm"
      footer={<><button type="button" className={cx(L.btn, L.btnSecondary, "@max-3xl:!h-10")} onClick={onClose}>Cancel</button><button type="button" className={cx(L.btn, L.btnPrimary, "@max-3xl:!h-10")} disabled={name.trim().length < 2} onClick={save}>Save</button></>}>
      <div className="space-y-3">
        <label className="block"><span className={L.label}>Full name</span><input className={cx(L.input, "@max-3xl:!h-10")} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block"><span className={L.label}>Email</span><input className={cx(L.input, "@max-3xl:!h-10")} value={person.email} disabled /></label>
        <label className="block"><span className={L.label}>Mobile</span><input className={cx(L.input, "@max-3xl:!h-10")} type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Add a number" /></label>
        <label className="block"><span className={L.label}>Department</span>
          <select className={cx(L.select, "@max-3xl:!h-10")} value={department} onChange={(e) => setDepartment(e.target.value)}>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
        </label>
        <button type="button" className={cx(L.btn, L.btnGhost, "!px-0 @max-3xl:!h-10")} onClick={() => say("The demo logins keep their password, so this one can't be changed.")}>Change password</button>
      </div>
    </Modal>
  );
}
