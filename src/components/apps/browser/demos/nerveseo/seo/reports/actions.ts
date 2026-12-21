import { addReport, changeReport, copyReport, removeReport, type ReportInput } from "@/lib/demos/nerveseo-reports-data";
import { uid } from "../../../session";
import { act, edit, now } from "../store";

const save = (id: string, run: () => ReturnType<typeof addReport>) =>
  act(() => {
    const reports = run();
    edit((d) => ({ ...d, reports }));
    return { id };
  });

export function createReportAction(input: ReportInput) {
  const id = uid();
  return save(id, () => addReport(now().reports, now().projects, id, input));
}
export const updateReportAction = (id: string, input: ReportInput) => save(id, () => changeReport(now().reports, now().projects, id, input));
export function duplicateReportAction(id: string) {
  const copy = uid();
  return save(copy, () => copyReport(now().reports, id, copy));
}
export const deleteReportAction = (id: string) => save(id, () => removeReport(now().reports, id));
