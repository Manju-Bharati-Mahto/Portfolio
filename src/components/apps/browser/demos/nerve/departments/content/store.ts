import { seedContent } from "@/lib/demos/nerve-dept-content-seed";
import { createDemo } from "../../../session";

/** Everything the Content department and the QR codes remember. Both logins share it. */
export const useContent = createDemo(() => seedContent(new Date()));
