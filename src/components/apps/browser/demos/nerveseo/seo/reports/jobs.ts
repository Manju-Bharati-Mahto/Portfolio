import { marketOverview, SENSOR_PANEL } from "@/lib/demos/nerveseo-sensor-data";
import type { JobHandlers } from "../job-types";

/** The daily look at the market panel. Its results are the same for the whole day, so a second look finds nothing new. */
export const reportsJobs: JobHandlers = {
  "sensor.snapshot": (projectId) => ({
    kind: "sensor.snapshot",
    projectId,
    total: SENSOR_PANEL.length,
    seconds: 4,
    message: (done) => `Fetching Google results for “${SENSOR_PANEL[Math.min(done, SENSOR_PANEL.length - 1)]}”`,
    doneMessage: "20 panel searches checked",
    finish: (d) => {
      marketOverview("IN", "desktop");
      return d;
    },
  }),
};
