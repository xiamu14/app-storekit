// StoreKitInstance.ts
import type {
  StoreKitItem,
  StoreKitConfig,
  StoreKitListener,
  Action,
} from "./types";
import { LRU } from "./lru";
import { commitQueue } from "./commits";
import { logger } from "./utils/logger";

export class StoreKitInstance<T extends object> {
  private items: Record<string, StoreKitItem<T>> = {};
  private lru: LRU<string, StoreKitItem<T>>;
  private listeners: StoreKitListener<T>[] = [];
  private maxCommits: number;
  private log: boolean;

  private pendingNotifications: Set<StoreKitItem<T>> = new Set();
  private notifyScheduled = false;

  constructor(config: StoreKitConfig = {}) {
    this.lru = new LRU<string, StoreKitItem<T>>(config.maxItems || 100);
    this.maxCommits = config.maxCommitsPerItem || 10;
    this.log = config.log || false;
  }

  subscribe(listener: StoreKitListener<T>) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private scheduleNotify(item: StoreKitItem<T>, action: Action) {
    this.pendingNotifications.add(item);
    if (!this.notifyScheduled) {
      this.notifyScheduled = true;
      Promise.resolve().then(() => {
        this.pendingNotifications.forEach((i) => {
          this.listeners.forEach((l) => l(i, action));
          if (this.log) logger(action, "StoreKit", i);
        });
        this.pendingNotifications.clear();
        this.notifyScheduled = false;
      });
    }
  }

  get(id: string) {
    return this.items[id];
  }

  getAll() {
    return this.lru.values();
  }

  update(item: Omit<StoreKitItem<T>, "createdTs" | "updatedTs" | "commits">) {
    const existing = this.items[item.id];
    const now = Date.now();
    const commits = commitQueue(
      existing?.commits || [],
      existing ? existing.data : undefined,
      this.maxCommits
    );
    const newItem: StoreKitItem<T> = {
      ...item,
      createdTs: existing?.createdTs || now,
      updatedTs: now,
      commits,
    };
    this.items[item.id] = newItem;
    this.lru.set(item.id, newItem);
    this.scheduleNotify(newItem, "update");
  }

  remove(id: string) {
    const item = this.items[id];
    delete this.items[id];
    this.lru.delete(id);
    if (item) this.scheduleNotify(item, "remove");
  }

  rollback(id: string, commitId: string) {
    const item = this.items[id];
    if (!item) return;
    const commit = item.commits.find((c) => c.id === commitId);
    if (!commit) return;
    const newItem: StoreKitItem<T> = {
      ...item,
      data: commit.data,
      updatedTs: Date.now(),
      commits: item.commits,
    };
    this.items[id] = newItem;
    this.lru.set(id, newItem);
    this.scheduleNotify(newItem, "rollback");
  }
}
