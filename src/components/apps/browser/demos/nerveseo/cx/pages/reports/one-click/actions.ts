import { AppError, get, run } from "../../../data/common";
import { reportContext, type SP } from "../../../model/reports/data";
import { FILTER_PARAMS } from "../../../model/reports/filters";
import { buildOneClick } from "../../../model/reports/one-click";
import { isChoice } from "../../../model/reports/one-click-model";

/** Builds the workbook for a report and the filters in the address. */
export const oneClickReportAction = (report: string, filters: Record<string, string>) =>
  run(() => {
    if (!isChoice(report)) throw new AppError("Pick a report.");
    const sp: SP = {};
    for (const k of FILTER_PARAMS) if (filters[k]) sp[k] = filters[k];
    const file = buildOneClick(reportContext(get(), sp), report);
    if (file.empty) throw new AppError("No data for this scope and period. Widen the date range or scope.");
    return { name: file.name, sheets: file.sheets, blob: new Blob([file.data], { type: file.mime }) };
  });
