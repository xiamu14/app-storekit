### 项目介绍

这是一个前端应用数据管理工具，支持 react 和 react-native 的用于管理网页和 APP 在前端的应用数据。数据可以在应用生命周期里随时访问，具有 CRUD 的能力。详细功能如下:

1. 数据全局可访问，局部可删除（可随路由手动清理）
2. 数据具有 CRUD 能力
3. 数据可通过 plugin 增加 LRU 基本功能
4. 数据可通过 plugin 增加 本地持久化的功能，以及一键从本地数据恢复应用数据状态的能力
5. 数据基本字段包含:

   ```ts
   type DataItem<T> = {
     name: string; // 用于分类，标识数据组
     id: string; // 数据的唯一标识，可指定，默认是 NanoID
     commit: string; // 提交版本，不同时期的数据版本，用于恢复功能
     data: T; // 数据具体内容
     createdTs: number;
     updatedTs: number;
   };
   ```

6. 数据组使用数据保存在数据集合，一个数据可以包含多个 id 的数据组， 每个 id 的数据同时可能保存多个 commit 版本（使用队列，恢复时先进先出）。
7. 每次 commit 更新功能支持 replace（替换当前最新的数据） 和 push （队列里添加最新的 commit 数据）功能
8. 数据可通过 plugin 使用 valtio 连接 react ，将 dataItem 数据变成响应式渲染 UI 的数据
9. 数据可通过 plugin 实时同步到 packages/web-dev 的本地站点显示应用数据变化和持久化数据内容
10. valtio 接入，支持细粒度的更新，做到 按字段级别订阅，比如 item.name 或 item.data.xxx 变化时才触发组件更新，而不是整个 item 更新。
11. StoreKit + proxyState 上增加 微批量更新（batched updates）和事件去抖动 功能。核心思想是：
    • 批量事件：在短时间内多次 update / remove / rollback 不立即触发订阅。
    • 延迟通知：使用一个微任务或短延迟（如 Promise.resolve() 或 setTimeout 0ms）合并事件。
    • 字段级依赖保持不变，只是减少通知次数，提高高频更新性能。
    示例：
    ```ts
    // 假设批量更新10个 item
    for (let i = 0; i < 10; i++) {
      productStore.update({ id: `p${i}`, data: { name: `商品${i}` } });
    }
    // 只有一次微任务后通知所有订阅者，避免10次渲染
    ```

特点:
Dataset 核心功能应该独立于任何前端框架，只负责数据管理、版本控制、LRU、持久化等核心逻辑；而 Valtio 只是做渲染层的响应式桥接。这样可以保证 Dataset 是 纯逻辑层，可复用性更高，也便于测试。\

Demo 示例：

```tsx
import React from "react";
import { StoreKit } from "./storekit/StoreKit";
import { proxyState } from "./storekit/proxyState";
import { devtools } from "./storekit/devtoolsPlugin";

// 定义数据类型
type Product = {
  name: string;
  cover: string;
};

// 1️⃣ 创建 store
const productStore = StoreKit.create<Product>({
  maxItems: 200,
  maxCommitsPerItem: 8,
  log: true,
});

// 2️⃣ 注册 devtools 插件（Web / React Native 通用）
StoreKit.registerPlugin(devtools());

// 3️⃣ 生成 reactive proxyState
const productState = proxyState(productStore);

export const App: React.FC = () => {
  const [_, forceUpdate] = React.useReducer((x) => x + 1, 0);

  // 强制刷新用于 demo，通常 Valtio useSnapshot 更方便
  React.useEffect(() => {
    const unsubscribe = productStore.subscribe(() => {
      forceUpdate();
    });
    return unsubscribe;
  }, []);

  const addProduct = () => {
    const id = "p" + Math.floor(Math.random() * 1000);
    productStore.update({
      id,
      data: { name: "Product " + id, cover: "cover.png" },
    });
  };

  const updateProduct = (id: string) => {
    const item = productStore.get(id);
    if (!item) return;
    productStore.update({
      id,
      data: { ...item.data, name: item.data.name + " (Updated)" },
    });
  };

  const rollbackProduct = (id: string) => {
    const item = productStore.get(id);
    if (!item || item.commits.length === 0) return;
    const lastCommit = item.commits[item.commits.length - 1];
    productStore.rollback(id, lastCommit.id);
  };

  const removeProduct = (id: string) => {
    productStore.remove(id);
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>StoreKit Product Demo</h2>
      <button onClick={addProduct}>Add Product</button>
      <div style={{ marginTop: 20 }}>
        {productStore.getAll().map((item) => (
          <div
            key={item.id}
            style={{ marginBottom: 10, border: "1px solid #ccc", padding: 10 }}
          >
            <div>
              <strong>ID:</strong> {item.id} | <strong>Name:</strong>{" "}
              {item.data.name} | <strong>Cover:</strong> {item.data.cover}
            </div>
            <div>
              <button onClick={() => updateProduct(item.id)}>Update</button>
              <button onClick={() => rollbackProduct(item.id)}>Rollback</button>
              <button onClick={() => removeProduct(item.id)}>Remove</button>
            </div>
            <div>
              <strong>Commits:</strong>{" "}
              {item.commits.map((c) => c.id).join(", ") || "-"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
```

#### devtools plugin

插件应该仅在 **dev** 下导入使用。用于收集 data 变更，并同步到 web-dev (通过 socket.io)

```ts

```

#### web-dev

1. 字段筛选显示： name，id，(action)
2. 日志显示格式 `[2025-09-21 20:15:30] [product] [p1] { name:"iPhone 16 Pro" } (update) - (commitId: xxxx) - (memory)`

### TODO 任务

- 实现 web-dev 里 socket.io 创建 websocket 服务。web-dev 仅用于本地调试，不需要部署（已完成）
- 实现 storekit/src/plugin/devtools.ts 里连接 socket, 并实时发送 data 变化（已完成）
- 实现 web-dev 里页面展示所有接收到的 data 变化日志，可以对 name，id 等字段进行筛选显示（已完成）
- 实现 另一栏显示所有的 persist 数据及内容（已完成）
