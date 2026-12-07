import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
const find = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? find(d + "/" + e.name) : [d + "/" + e.name]));
for (const f of find(process.argv[2]).filter((f) => /(app|platform)\.sqlite$/.test(f))) {
  const db = new DatabaseSync(f, { readOnly: true });
  const tabs = db.prepare("select name from sqlite_master where type='table'").all().map((r) => r.name);
  console.log(f.split("/").slice(-1)[0], tabs.join(","));
  for (const t of tabs.filter((t) => /search|binding/.test(t) && !/lead|company|draft|profile|query|source/.test(t))) {
    const cols = db.prepare(`pragma table_info(${t})`).all().map((c) => c.name);
    console.log(" table", t, cols.join(","));
    for (const r of db.prepare(`select * from ${t}`).all()) console.log("  ", JSON.stringify(r, (k, v) => (typeof v === "string" && v.length > 70 ? v.slice(0, 70) + "…" : v)).slice(0, 300));
  }
}
