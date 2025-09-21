import { StoreKitInstance } from "./StoreKitInstance";

export class StoreKit {
  private static stores: StoreKitInstance<any>[] = [];
  private static plugins: ((store: StoreKitInstance<any>) => void)[] = [];

  /** 创建一个新的 StoreKit 实例，并自动注册插件 */
  static create<T extends object>(config: any = {}): StoreKitInstance<T> {
    const store = new StoreKitInstance<T>(config);
    this.stores.push(store);
    // 注册已注册的插件
    this.plugins.forEach((plugin) => plugin(store));
    return store;
  }

  /** 批量注册插件 */
  static registerPlugin(
    plugins:
      | ((store: StoreKitInstance<any>) => void)[]
      | ((store: StoreKitInstance<any>) => void)
  ) {
    if (!Array.isArray(plugins)) plugins = [plugins];
    this.plugins.push(...plugins);
    // 已存在的 store 也立即执行插件
    this.stores.forEach((store) => {
      plugins.forEach((plugin) => plugin(store));
    });
  }

  /** 获取全部 store */
  static getStores() {
    return this.stores;
  }
}
