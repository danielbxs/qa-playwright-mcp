import { type APIRequestContext, test as base } from "@playwright/test";

export const test = base.extend<{ apiContext: APIRequestContext }>({
  apiContext: async ({ playwright }, use) => {
    const apiContext = await playwright.request.newContext({
      baseURL: "http://127.0.0.1:3001",
    });

    try {
      await use(apiContext);
    } finally {
      await apiContext.dispose();
    }
  },
});

export { expect } from "@playwright/test";
