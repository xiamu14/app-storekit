export class LRU<K, V> {
  private maxSize: number;
  private map: Map<K, { value: V; ts: number }> = new Map();

  constructor(maxSize: number) {
    this.maxSize = maxSize;
  }

  get(key: K): V | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;
    entry.ts = Date.now();
    this.map.set(key, entry);
    return entry.value;
  }

  set(key: K, value: V) {
    this.map.set(key, { value, ts: Date.now() });
    if (this.map.size > this.maxSize) {
      const sortedEntries = [...this.map.entries()].sort(
        (a, b) => a[1].ts - b[1].ts
      );
      if (sortedEntries.length > 0 && sortedEntries[0] !== undefined) {
        const oldest = sortedEntries[0][0];
        this.map.delete(oldest);
      }
    }
  }

  delete(key: K) {
    this.map.delete(key);
  }

  values(): V[] {
    return Array.from(this.map.values()).map((e) => e.value);
  }
}
