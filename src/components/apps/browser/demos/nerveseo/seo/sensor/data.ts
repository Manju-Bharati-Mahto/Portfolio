import { database } from "@/lib/demos/nerveseo-format";
import type { SeoData } from "@/lib/demos/nerveseo-data";
import { daysAgo, type Project } from "@/lib/demos/nerveseo-projects";
import { marketOverview, personalVolatility } from "@/lib/demos/nerveseo-sensor-data";
import type { SensorMini } from "../dashboard/home-widgets";

/** What the small SERP Sensor card on Home shows. */
export function sensorMini(data: SeoData, project: Project | undefined): SensorMini {
  const db = database(project?.country ?? "IN").code;
  const device = project?.device ?? "desktop";
  const m = marketOverview(db, device);
  const own = personalVolatility(data);
  return {
    db,
    device,
    market: { score: m.today.score, change: m.change, series: m.series.map((d) => d.score), fetchedAt: daysAgo(0, 6) },
    marketAvailable: true,
    personal: own && { score: own.today, change: own.change, series: own.series.slice(-30).map((d) => d.score), keywords: own.keywords, source: "dataforseo" },
    ptHref: project ? `/position-tracking?project=${project.id}` : "/position-tracking",
  };
}
