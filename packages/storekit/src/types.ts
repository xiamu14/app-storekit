export type Commit<T> = {
  id: string;
  ts: number;
  data: T;
};

export type StoreKitItem<T> = {
  id: string;
  name?: string;
  data: T;
  createdTs: number;
  updatedTs: number;
  commits: Commit<T>[];
};

export type StoreKitConfig = {
  maxItems?: number;
  maxCommitsPerItem?: number;
  log?: boolean;
};

export type StoreKitListener<T> = (
  item: StoreKitItem<T>,
  action: Action
) => void;

export type Action = "create" | "update" | "remove" | "rollback";
