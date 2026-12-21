import { AppError, get, newId, run } from "../../../data/common";
import { found, need, put, settle, tweak, withSettings } from "../../../data/settings";
import { fieldKey, parseClassificationCsv, parseFieldsCsv, parseOptionsCsv, type ClassificationNode, type FieldDef, type FieldInput } from "../../../model/admin/pure/fields";

type ClassInput = { id?: string; parentId: string | null; label: string; sentiment: ClassificationNode["sentiment"]; hidden: boolean };
/** A label and everything under it. */
function branch(nodes: ClassificationNode[], id: string): Set<string> {
  const ids = new Set([id]);
  for (let before = 0; before !== ids.size; ) {
    before = ids.size;
    for (const n of nodes) if (n.parentId && ids.has(n.parentId)) ids.add(n.id);
  }
  return ids;
}
function placeClass(nodes: ClassificationNode[], c: ClassInput): { nodes: ClassificationNode[]; id: string } {
  const label = need(c.label, "Enter a label.", 100);
  const parent = c.parentId ? found(nodes.find((n) => n.id === c.parentId), "Parent not found.") : null;
  if (parent && parent.level >= 3) throw new AppError("Classifications go three levels deep (parent → child → sub-child).");
  if (c.id) {
    const old = found(nodes.find((n) => n.id === c.id), "Classification not found.");
    const next = nodes.map((n) => (n.id === old.id ? { ...n, label, sentiment: c.sentiment, hidden: c.hidden } : n));
    // Hiding a branch hides what is under it from agents too
    const under = c.hidden ? branch(nodes, old.id) : new Set<string>();
    return { id: old.id, nodes: next.map((n) => (under.has(n.id) ? { ...n, hidden: true } : n)) };
  }
  const id = newId();
  return { id, nodes: [...nodes, { id, parentId: c.parentId, label, level: (parent?.level ?? 0) + 1, sentiment: c.sentiment, hidden: c.hidden }] };
}

export const saveClassificationAction = (_brand: string, c: ClassInput) =>
  run(() => {
    const r = placeClass(get().settings.classes, c);
    settle(c.id ? "classification.update" : "classification.create", c.label.trim(), (d) => withSettings(d, { classes: r.nodes }));
    return r.id;
  });
export const deleteClassificationAction = (_brand: string, id: string) =>
  run(() => {
    const nodes = get().settings.classes, gone = branch(nodes, id), label = found(nodes.find((n) => n.id === id), "Classification not found.").label;
    settle("classification.delete", label, (d) => ({ ...withSettings(d, { classes: d.settings.classes.filter((n) => !gone.has(n.id)) }), tickets: d.tickets.map((t) => (t.classification && gone.has(t.classification) ? { ...t, classification: null } : t)) }));
    return null;
  });
export const importClassificationsAction = (_brand: string, text: string) =>
  run(() => {
    const rows = parseClassificationCsv(text);
    if (!rows.length) throw new AppError("No rows found. Use the columns Level 1, Level 2, Level 3, Sentiment, Hidden.");
    let nodes = get().settings.classes, created = 0;
    for (const r of rows) {
      let parent: string | null = null;
      for (const [i, label] of r.path.entries()) {
        const last = i === r.path.length - 1, same = nodes.find((n) => n.parentId === parent && n.label.toLowerCase() === label.toLowerCase());
        if (same) {
          if (last && (r.sentiment || r.hidden)) nodes = nodes.map((n) => (n.id === same.id ? { ...n, sentiment: r.sentiment ?? n.sentiment, hidden: r.hidden } : n));
          parent = same.id;
          continue;
        }
        const added = placeClass(nodes, { parentId: parent, label, sentiment: last ? r.sentiment : null, hidden: last && r.hidden });
        nodes = added.nodes;
        parent = added.id;
        created++;
      }
    }
    settle("classification.import", "Classification", (d) => withSettings(d, { classes: nodes }), `${rows.length} rows`);
    return { rows: rows.length, created };
  });

function placeField(list: FieldDef[], f: FieldInput): { list: FieldDef[]; id: string } {
  const label = need(f.label, "Give the field a label.", 80);
  if (f.validation?.regex) {
    try { new RegExp(f.validation.regex); } catch { throw new AppError("The validation pattern is not a valid regular expression."); }
  }
  const options = [...new Set(f.options.map((o) => o.trim()).filter(Boolean))];
  if ((f.type === "select" || f.type === "multiselect") && !options.length && f.group !== "system") throw new AppError("Add at least one option to a picklist.");
  const v = f.validation, validation = v && (v.regex || v.minLength != null || v.maxLength != null) ? v : null;
  const old = list.find((x) => x.id === f.id), id = old?.id ?? newId();
  let key = old?.key ?? fieldKey(f.key || label);
  if (!old && list.some((x) => x.scope === f.scope && x.key === key)) key = `${key}_${id.slice(0, 4)}`;
  return { id, list: put(list, { ...f, id, key, label, options, validation, order: old?.order ?? Math.max(0, ...list.map((x) => x.order)) + 1 }) };
}
export const saveFieldAction = (_brand: string, f: FieldInput) =>
  run(() => {
    const r = placeField(get().settings.fields, f);
    settle(f.id ? "field.update" : "field.create", f.label.trim(), (d) => withSettings(d, { fields: r.list }));
    return r.id;
  });
export const deleteFieldAction = (_brand: string, id: string) =>
  run(() => {
    const f = found(get().settings.fields.find((x) => x.id === id), "Field not found.");
    if (f.group === "system") throw new AppError("System picklists can't be deleted.");
    settle("field.delete", f.label, (d) => withSettings(d, { fields: d.settings.fields.filter((x) => x.id !== id) }));
    return null;
  });
export const importFieldsAction = (_brand: string, text: string) =>
  run(() => {
    const rows = parseFieldsCsv(text);
    if (!rows.length) throw new AppError("No rows found. Export the fields to see the columns.");
    let list = get().settings.fields, saved = 0;
    const errors: string[] = [];
    for (const r of rows) {
      try {
        list = placeField(list, { ...r, id: list.find((x) => x.key === r.key && x.scope === r.scope)?.id }).list;
        saved++;
      } catch (e) {
        if (!(e instanceof AppError)) throw e;
        errors.push(`${r.label}: ${e.message}`);
      }
    }
    settle("field.import", "Fields", (d) => withSettings(d, { fields: list }), `${saved} saved`);
    return { saved, errors };
  });

export const setOptionsAction = (_brand: string, id: string, options: string[]) =>
  run(() => {
    const next = [...new Set(options.map((o) => o.trim()).filter(Boolean))].slice(0, 5000);
    const f = found(get().settings.fields.find((x) => x.id === id), "Field not found.");
    settle("field.options", f.label, (d) => withSettings(d, { fields: d.settings.fields.map((x) => (x.id === id ? { ...x, options: next } : x)) }), `${next.length} options`);
    return next.length;
  });
export const importOptionsAction = (_brand: string, id: string, text: string, mode: "replace" | "append") =>
  run(() => {
    const old = found(get().settings.fields.find((x) => x.id === id), "Field not found.").options;
    const next = [...new Set([...(mode === "append" ? old : []), ...parseOptionsCsv(text)])].slice(0, 5000);
    tweak((s) => ({ fields: s.fields.map((x) => (x.id === id ? { ...x, options: next } : x)) }));
    return next.length;
  });
