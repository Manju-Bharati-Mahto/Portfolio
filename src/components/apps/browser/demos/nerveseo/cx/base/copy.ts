import { say } from "../data/common";
import { ORIGIN } from "../model/inbox/links";

/** Copies text and says so. Some browsers refuse, and then the visitor is told. */
export async function copyText(text: string, done = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    say(done);
    return true;
  } catch {
    say("The browser did not allow copying. Select the text and copy it.", true);
    return false;
  }
}
export const copyLink = (path: string) => copyText(path.startsWith("/") ? `${ORIGIN}${path}` : path, "Link copied");
