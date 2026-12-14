// The test catalog's reader: the test-file definition, the listing of test files, the format of TEST-CATALOG.md, and
// the resolution of each test file to its folder line with every problem. The rules and messages are those of the
// AutoByteus product's own catalog check; this repository's check (test-catalog.test.js) owns the root, the folders
// to skip and the assertion. Pure functions apart from listTestFiles and statIn, which read the tree under `root`.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** @typedef {{ id: string, title: string, line: number, proves?: string, neededWhen?: string, code?: string, folders?: boolean }} Group */
/** @typedef {{ path: string, group: string, line: number }} Line */
/** @typedef {{ line: number, file?: string, message: string }} Problem */
/** @typedef {'dir' | 'file' | null} PathKind */

/** @param {string} name */
const SKIPPED_FOLDER = (name) => name.startsWith('.') || name === 'node_modules' || name === 'tickets';

/**
 * A test file: `*.test.*` or `*.spec.*` (`js`, `jsx`, `ts`, `tsx`, `mjs`, `mts`), outside dot-folders and every
 * `node_modules` and `tickets` folder.
 * @param {string} path
 * @returns {boolean}
 */
export function isTestFile(path) {
  const parts = path.split('/');
  if (parts.slice(0, -1).some(SKIPPED_FOLDER)) return false;
  return /\.(test|spec)\.(js|jsx|ts|tsx|mjs|mts)$/.test(path);
}

/**
 * Every test file under `root`, repository-relative with `/`, sorted. The walk does not follow symbolic links, and skips
 * dot-folders, every `node_modules` and `tickets` folder, and the repository-relative folders in `skip`.
 * @param {string} root
 * @param {readonly string[]} [skip]
 * @returns {string[]}
 */
export function listTestFiles(root, skip = []) {
  const skipped = new Set(skip.map((s) => s.replace(/\/$/, '')));
  /** @type {string[]} */
  const files = [];
  /** @param {string} dir */
  const walk = (dir) => {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!SKIPPED_FOLDER(entry.name) && !skipped.has(path)) walk(path);
      } else if (entry.isFile() && isTestFile(path)) {
        files.push(path);
      }
    }
  };
  walk('');
  return files.sort();
}

/**
 * A `statPath` for resolve(): 'dir', 'file' or null for a repository-relative path under `root`.
 * @param {string} root
 * @returns {(path: string) => PathKind}
 */
export function statIn(root) {
  return (path) => {
    try {
      return statSync(join(root, path)).isDirectory() ? 'dir' : 'file';
    } catch {
      return null;
    }
  };
}

const GROUP_HEADING = /^### `([^`]*)`: (.+)$/;
const FIELD = /^- (Proves|Needed when|Code|Folders):\s*(.*)$/;
/** @type {[keyof Group, string][]} */
const REQUIRED = [['proves', 'Proves'], ['neededWhen', 'Needed when'], ['code', 'Code'], ['folders', 'Folders']];

/**
 * Reads the `## Groups` section: each group is a `` ### `<id>`: <title> `` heading followed by `- Proves:`,
 * `- Needed when:`, `- Code:` and `- Folders:` with one `` - `<folder>/` `` item per folder line.
 * Returns the groups, the lines (path, group, catalog line number) and every problem that needs no file listing.
 * @param {string} text
 * @returns {{ groups: Group[], lines: Line[], problems: Problem[] }}
 */
export function parseCatalog(text) {
  /** @type {Group[]} */
  const groups = [];
  /** @type {Line[]} */
  const lines = [];
  /** @type {Problem[]} */
  const problems = [];
  const rows = text.split('\n');
  const start = rows.findIndex((r) => r.trim() === '## Groups');
  if (start < 0) return { groups, lines, problems: [{ line: 0, message: 'the catalog has no "## Groups" section' }] };
  /** @type {Group | null} */
  let group = null;
  let inFolders = false;
  const seen = new Set();
  const finish = () => {
    if (!group) return;
    for (const [key, label] of REQUIRED) {
      if (!group[key]) problems.push({ line: group.line, message: `group \`${group.id}\` has no "- ${label}:"` });
    }
    const id = group.id;
    if (group.folders && !lines.some((l) => l.group === id)) problems.push({ line: group.line, message: `group \`${id}\` has no folder line` });
  };
  for (let i = start + 1; i < rows.length; i++) {
    const row = rows[i];
    const n = i + 1;
    if (/^## /.test(row)) break;
    if (/^### /.test(row)) {
      finish();
      const m = row.match(GROUP_HEADING);
      inFolders = false;
      if (!m) {
        group = null;
        problems.push({ line: n, message: `cannot read the group heading "${row}"; expected ### \`<id>\`: <title>` });
        continue;
      }
      const [, id, title] = m;
      if (!/^[a-z0-9-]+$/.test(id)) problems.push({ line: n, message: `group id \`${id}\` may hold only a-z, 0-9 and -` });
      if (seen.has(id)) problems.push({ line: n, message: `group id \`${id}\` is defined twice` });
      seen.add(id);
      group = { id, title, line: n };
      groups.push(group);
      continue;
    }
    if (row.trim() === '') continue;
    const field = row.match(FIELD);
    if (field) {
      inFolders = field[1] === 'Folders';
      if (!group) {
        problems.push({ line: n, message: `"${row}" belongs to no defined group` });
        continue;
      }
      if (field[1] === 'Folders') group.folders = true;
      else if (field[1] === 'Proves') group.proves = field[2].trim();
      else if (field[1] === 'Needed when') group.neededWhen = field[2].trim();
      else group.code = field[2].trim();
      continue;
    }
    const item = row.match(/^\s+- `([^`]+)`\s*$/);
    if (item && inFolders) {
      if (!group) problems.push({ line: n, message: `folder line \`${item[1]}\` belongs to no defined group` });
      else lines.push({ path: item[1], group: group.id, line: n });
      continue;
    }
    if (inFolders) problems.push({ line: n, message: `cannot read the folder line "${row}"; expected   - \`<folder>/\`` });
    else if (!group) problems.push({ line: n, message: `cannot read "${row}"` });
    // other prose inside a group (a continuation of its description) is allowed
  }
  finish();
  return { groups, lines, problems };
}

/**
 * Resolves each test file to the one folder line whose folder holds it. `statPath(path)` answers 'dir', 'file' or null.
 * Problems: a line that names a missing folder or a file, does not end in `/`, repeats another, lies inside another
 * line's folder or covers no test file; a test file that no line covers.
 * @param {Line[]} lines
 * @param {string[]} files
 * @param {(path: string) => PathKind} statPath
 * @returns {{ lineOf: Map<string, Line>, problems: Problem[] }}
 */
export function resolve(lines, files, statPath) {
  /** @type {Problem[]} */
  const problems = [];
  /** @type {Map<string, Line>} */
  const byPath = new Map();
  for (const l of lines) {
    const kind = statPath(l.path.replace(/\/$/, ''));
    if (kind === 'file') problems.push({ line: l.line, message: `\`${l.path}\` names a file, not a folder` });
    else if (kind !== 'dir') problems.push({ line: l.line, message: `\`${l.path}\` is not an existing folder` });
    else if (!l.path.endsWith('/')) problems.push({ line: l.line, message: `\`${l.path}\` must end with /` });
    const earlier = byPath.get(l.path);
    if (earlier) problems.push({ line: l.line, message: `\`${l.path}\` repeats line ${earlier.line}` });
    else byPath.set(l.path, l);
  }
  /** @param {string} p */
  const folderOf = (p) => (p.endsWith('/') ? p : `${p}/`);
  const lineByFolder = new Map([...byPath.values()].map((l) => [folderOf(l.path), l]));
  for (const l of byPath.values()) {
    for (let d = folderOf(l.path).replace(/[^/]*\/$/, ''); d; d = d.replace(/[^/]*\/$/, '')) {
      const outer = lineByFolder.get(d);
      if (outer) {
        problems.push({ line: l.line, message: `\`${l.path}\` lies inside line ${outer.line} (\`${outer.path}\`); lines never nest` });
        break;
      }
    }
  }
  /** @type {Map<string, Line>} */
  const lineOf = new Map();
  /** @type {Set<Line>} */
  const used = new Set();
  for (const f of files) {
    /** @type {Line | null} */
    let hit = null;
    for (let d = f.replace(/[^/]*$/, ''); d && !hit; d = d.replace(/[^/]*\/$/, '')) hit = lineByFolder.get(d) ?? null;
    if (!hit) {
      problems.push({ line: 0, file: f, message: `test file \`${f}\` is in no folder line's folder; put it in its group's folder or add a line` });
      continue;
    }
    lineOf.set(f, hit);
    used.add(hit);
  }
  for (const l of byPath.values()) {
    if (!used.has(l) && statPath(l.path.replace(/\/$/, '')) === 'dir') problems.push({ line: l.line, message: `\`${l.path}\` covers no test file` });
  }
  return { lineOf, problems };
}

