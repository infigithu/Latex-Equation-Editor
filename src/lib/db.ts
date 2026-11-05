import { openDB, type DBSchema } from "idb";

export interface SavedEquation {
  id: string;
  latex: string;
  title: string;
  tags: string[];
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
}
interface Schema extends DBSchema {
  equations: { key: string; value: SavedEquation; indexes: { "by-updated": number } };
}

const dbp = () =>
  openDB<Schema>("latex-equation-editor", 1, {
    upgrade(db) {
      const s = db.createObjectStore("equations", { keyPath: "id" });
      s.createIndex("by-updated", "updatedAt");
    },
  });

const uid = () => crypto.randomUUID();

export async function listEquations(): Promise<SavedEquation[]> {
  const all = await (await dbp()).getAll("equations");
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}
export async function getEquation(id: string) {
  return (await dbp()).get("equations", id);
}
export async function saveEquation(
  input: Partial<SavedEquation> & { latex: string },
): Promise<SavedEquation> {
  const db = await dbp();
  const existing = input.id ? await db.get("equations", input.id) : undefined;
  const now = Date.now();
  const rec: SavedEquation = {
    id: existing?.id ?? input.id ?? uid(),
    latex: input.latex,
    title: input.title ?? existing?.title ?? "",
    tags: input.tags ?? existing?.tags ?? [],
    favorite: input.favorite ?? existing?.favorite ?? false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.put("equations", rec);
  return rec;
}
export async function deleteEquation(id: string) {
  await (await dbp()).delete("equations", id);
}
export async function duplicateEquation(id: string) {
  const e = await getEquation(id);
  if (!e) return;
  return saveEquation({ latex: e.latex, title: e.title ? `${e.title} (copy)` : "", tags: e.tags, id: uid() });
}

export async function exportAll(): Promise<string> {
  return JSON.stringify({ app: "latex-equation-editor", version: 1, equations: await listEquations() }, null, 2);
}
export async function importAll(json: string): Promise<number> {
  const data = JSON.parse(json);
  const items: SavedEquation[] = Array.isArray(data) ? data : data.equations;
  if (!Array.isArray(items)) throw new Error("Unrecognised file");
  const db = await dbp();
  let n = 0;
  for (const e of items) {
    if (typeof e?.latex !== "string") continue;
    await db.put("equations", {
      id: typeof e.id === "string" ? e.id : uid(),
      latex: e.latex,
      title: e.title ?? "",
      tags: Array.isArray(e.tags) ? e.tags : [],
      favorite: !!e.favorite,
      createdAt: e.createdAt ?? Date.now(),
      updatedAt: e.updatedAt ?? Date.now(),
    });
    n++;
  }
  return n;
}
