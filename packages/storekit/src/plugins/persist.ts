import type { StoreKitInstance } from "../StoreKitInstance";

// web 下的持久化插件
export function PersistPlugin<T extends object>(options?: {
  storageKey?: string;
}) {
  const {
    storageKey = "storekit-persist"
  } = options || {};

  return (store: StoreKitInstance<T>) => {
    // 加载已持久化的数据
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        try {
          const items = JSON.parse(stored) as Array<any>;
          items.forEach((item) => {
            store.update(item);
          });
        } catch (error) {
          console.warn("Failed to load persisted data:", error);
        }
      }
    }

    // 监听数据变化并持久化
    store.subscribe((item, action) => {
      if (typeof window === "undefined") return;

      const allItems = store.getAll();

      try {
        // 保存到 localStorage
        localStorage.setItem(storageKey, JSON.stringify(allItems));
      } catch (error) {
        console.warn("Failed to persist data:", error);
      }
    });
  };
}

// TODO: react-native 下的持久化插件 react-native-mmkv
