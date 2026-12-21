import type { StreamDef } from "@/lib/demos/nerveseo-cx-listening-seed";
import { AppError, edit, get, logged, newId, nowIso, run } from "../../data/common";
import { slice } from "../../data/listening";

export const saveBoardAction = async (_brand: string, input: { name: string; streams: (Omit<StreamDef, "id"> & { id?: string })[] }, id?: string) =>
  run(() => {
    const name = input.name.trim().slice(0, 60);
    if (!name) throw new AppError("Name the board.");
    if (!input.streams.length) throw new AppError("Add a stream.");
    if (input.streams.some((s) => !s.name.trim())) throw new AppError("Name every stream.");
    const { boards } = get().listening;
    if (!id && boards.length >= 20) throw new AppError("A brand can have up to 20 boards.");
    const board = { id: id ?? newId(), name, streams: input.streams.slice(0, 8).map((s) => ({ ...s, id: s.id || newId(), name: s.name.trim().slice(0, 40), q: s.q?.trim() || undefined })), created_at: boards.find((b) => b.id === id)?.created_at ?? nowIso() };
    edit((d) => logged(slice(d, { boards: id ? boards.map((b) => (b.id === id ? board : b)) : [...boards, board] }), "Listening", id ? "Changed a stream board" : "Created a stream board", name, `/cx/command/streams?board=${board.id}`));
    return { id: board.id };
  });
export const deleteBoardAction = async (_brand: string, id: string) =>
  run(() => {
    edit((d) => logged(slice(d, { boards: d.listening.boards.filter((b) => b.id !== id) }), "Listening", "Deleted a stream board", d.listening.boards.find((b) => b.id === id)?.name, "/cx/command/streams"));
    return null;
  });
/** The wall's colours are kept while the demo is open. */
export const wallThemeAction = (wallTheme: string) => edit((d) => slice(d, { wallTheme }));
