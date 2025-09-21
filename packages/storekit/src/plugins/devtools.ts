import { StoreKit } from "../StoreKit";
import type { Action } from "../types";
import { io, Socket } from "socket.io-client";

type LogEntry<T> = {
  ts: string;
  action: Action;
  storeName: string;
  id: string;
  data: T;
  commitId?: string;
  storage: "memory" | "persist";
};

export function devtools(options?: {
  storeName?: string;
  socketUrl?: string;
  enabled?: boolean;
}) {
  const {
    storeName = "StoreKit",
    enabled = true
  } = options || {};

  if (!enabled || typeof window === "undefined") {
    return () => {};
  }

  let socket: Socket | null = null;

  const connect = () => {
    try {
      // 尝试连接到多个可能的端口
      const tryPorts = [3001, 3002, 3003, 3004, 3005];
      let connectionAttempt = 0;

      const tryConnect = () => {
        if (connectionAttempt >= tryPorts.length) {
          console.warn("Could not connect to StoreKit devtools server");
          return;
        }

        const port = tryPorts[connectionAttempt];
        const socketConnection = io(`http://localhost:${port}`, {
          transports: ["websocket", "polling"],
          timeout: 3000
        });

        let connectionSuccessful = false;

        socketConnection.on("connect", () => {
          connectionSuccessful = true;
          console.log(`Connected to StoreKit devtools on port ${port}`);
          socket = socketConnection;
        });

        socketConnection.on("disconnect", () => {
          console.log("Disconnected from StoreKit devtools");
        });

        socketConnection.on("connect_error", () => {
          if (!connectionSuccessful) {
            console.log(`Port ${port} failed, trying next port...`);
            socketConnection.disconnect();
            connectionAttempt++;
            setTimeout(tryConnect, 500);
          }
        });
      };

      tryConnect();

    } catch (error) {
      console.warn("Failed to initialize StoreKit devtools:", error);
    }
  };

  const sendLog = <T extends object>(entry: LogEntry<T>) => {
    if (socket && socket.connected) {
      socket.emit("log-entry", entry);
    }
  };

  const sendPersistData = (item: any) => {
    if (socket && socket.connected) {
      socket.emit("persist-update", {
        id: item.id,
        name: item.name,
        data: item.data,
        createdTs: item.createdTs,
        updatedTs: item.updatedTs
      });
    }
  };

  const removePersistData = (id: string) => {
    if (socket && socket.connected) {
      socket.emit("persist-remove", id);
    }
  };

  // 连接到 socket 服务器
  connect();

  return (store: any) => {
    store.subscribe((item: any, action: Action) => {
      if (!item) return;

      const lastCommitId = item.commits && item.commits.length > 0
        ? item.commits[item.commits.length - 1]?.id
        : undefined;

      // 发送日志
      sendLog({
        ts: new Date().toISOString(),
        action,
        storeName,
        id: item.id,
        data: item.data,
        commitId: lastCommitId,
        storage: "memory",
      });

      // 如果数据被持久化（检查 localStorage），也发送持久化数据信息
      if (typeof window !== "undefined") {
        try {
          const stored = localStorage.getItem("storekit-persist");
          if (stored) {
            const persistedItems = JSON.parse(stored);
            const persistedItem = persistedItems.find((p: any) => p.id === item.id);

            if (action === "remove") {
              removePersistData(item.id);
            } else if (persistedItem) {
              sendPersistData(persistedItem);
            }
          }
        } catch (error) {
          // 忽略持久化数据同步错误
        }
      }
    });
  };
}
