// A small bounded cache: the least recently used entry goes first. The one owner of "bounded, worker-lived cache" (full-text papers, NCBI links).
export function createLru(max) {
  const map = new Map();
  return {
    get(key) {
      if (!map.has(key)) return undefined;
      const value = map.get(key);
      map.delete(key);
      map.set(key, value);
      return value;
    },
    has: (key) => map.has(key),
    set(key, value) {
      map.delete(key);
      map.set(key, value);
      if (map.size > max) map.delete(map.keys().next().value);
    },
    clear: () => map.clear(),
    get size() { return map.size; },
  };
}
