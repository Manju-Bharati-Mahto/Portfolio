/** What can be done to a post on its own network, from here. */
export type Support = { like: boolean; reply: boolean; why?: string };
export function engageSupport(t: { network: string; id?: string }): Support {
  if (t.network === "facebook" || t.network === "linkedin" || t.network === "youtube" || t.network === "x") return { like: true, reply: true };
  if (t.network === "instagram") return { like: false, reply: false, why: "Instagram's API does not let apps like posts or comments. Reply from the inbox instead." };
  return { like: false, reply: false, why: "Liking from the platform is not available for this network." };
}
