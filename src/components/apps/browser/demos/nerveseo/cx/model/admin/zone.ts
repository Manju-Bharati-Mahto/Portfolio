export function zoneOk(zone: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return !!zone;
  } catch {
    return false;
  }
}
export const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
