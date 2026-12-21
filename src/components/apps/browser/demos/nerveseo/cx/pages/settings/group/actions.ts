import { AppError, run } from "../../../data/common";
import { isEmail, settle, withSettings } from "../../../data/settings";
import { zoneOk } from "../../../model/admin/zone";

type GroupInput = { name: string; domain: string; country: string; language: string; timezone: string; logo: string; description: string; industry: string; supportEmail: string };

export const saveGroupDetailsAction = (_brand: string, input: GroupInput) =>
  run(() => {
    const name = input.name.trim().replace(/\s+/g, " ").slice(0, 80);
    const domain = input.domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    const email = input.supportEmail.trim();
    if (!name) throw new AppError("Enter the brand name.");
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) throw new AppError("Enter a domain like example.com.");
    if (!zoneOk(input.timezone)) throw new AppError("Unknown timezone.");
    if (email && !isEmail(email)) throw new AppError("Enter a valid support email.");
    settle("group.update", name, (d) => withSettings({ ...d, brand: { ...d.brand, name, domain, timezone: input.timezone } }, {
      hours: { ...d.settings.hours, timezone: input.timezone },
      group: { ...d.settings.group, country: input.country, language: input.language, logo: input.logo, description: input.description.trim(), industry: input.industry.trim(), supportEmail: email, updatedAt: new Date().toISOString() },
    }));
    return null;
  });
