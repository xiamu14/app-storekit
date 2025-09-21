import { type Action, type StoreKitItem } from "../types";

export function logger<T>(
  action: Action,
  name: string,
  payload: StoreKitItem<T> | string
) {
  const ts = new Date().toISOString();
  if (action === "remove") {
    console.log(`[${ts}] [${name}] [${payload}] (remove) - (memory)`);
  } else {
    const item = payload as StoreKitItem<T>;
    console.log(
      `[StoreKit] [${ts}] [${name}] [${item.id}] ${JSON.stringify(
        item.data
      )} (${action}) - lastCommit=${
        item.commits[item.commits.length - 1]?.id ?? "-"
      }) - (memory)`
    );
  }
}
