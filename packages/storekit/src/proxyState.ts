import { proxy } from "valtio";
import type { StoreKitItem } from "./types";
import type { StoreKitInstance } from "./StoreKitInstance";

export function proxyState<T extends object>(store: StoreKitInstance<T>) {
  const itemsProxy = new Map<string, any>();
  const state = proxy({ items: {} as Record<string, any> });

  function getOrCreateProxy(item: StoreKitItem<T>) {
    if (!itemsProxy.has(item.id)) {
      const p = proxy({ ...item, data: proxy({ ...item.data }) });
      itemsProxy.set(item.id, p);
      state.items[item.id] = p;
    }
    return itemsProxy.get(item.id);
  }

  store.subscribe((item, action) => {
    if (action === "remove") {
      delete state.items[item.id];
      itemsProxy.delete(item.id);
    } else {
      const p = getOrCreateProxy(item);
      Object.assign(p, { ...item, data: p.data });
      Object.assign(p.data, item.data); // 字段级更新
    }
  });

  return state;
}
