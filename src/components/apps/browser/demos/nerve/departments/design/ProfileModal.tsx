"use client";
import { useState } from "react";
import { Choice, Dialog, useMe } from "./bits";
import { PasswordForm, ProfileForm } from "./user/Settings";

export default function ProfileModal({ onClose }: { onClose: () => void }) {
  const me = useMe();
  const [part, setPart] = useState<"profile" | "security">("profile");
  return (
    <Dialog title="My Profile" sub={me.email} onClose={onClose} width="max-w-2xl">
      <div className="space-y-5">
        <Choice label="Part of the profile" value={part} onChange={setPart} options={[["profile", "Profile"], ["security", "Security"]]} />
        {part === "profile" ? <ProfileForm /> : <PasswordForm />}
      </div>
    </Dialog>
  );
}
