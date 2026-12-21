import { uid } from "../../../session";
import { act, edit, now } from "../store";
import { removeFavorite, toggleFavorite, type FavoriteInput } from "@/lib/demos/nerveseo-keywords-lists";

export const toggleFavoriteAction = (input: FavoriteInput) =>
  act(() => {
    const { data, saved } = toggleFavorite(now().keywords, uid(), input);
    edit((d) => ({ ...d, keywords: data }));
    return { saved };
  });

export const removeFavoriteAction = (id: string) =>
  act(() => {
    edit((d) => ({ ...d, keywords: removeFavorite(d.keywords, id) }));
    return null;
  });
