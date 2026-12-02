import { type APIRequestContext, test as base } from "@playwright/test";

export const test = base.extend<{ secondContext: APIRequestContext }>({
  secondContext: async ({ playwright }, use, testInfo) => {
    const secondContext = await playwright.request.newContext({
      baseURL: testInfo.project.use.baseURL,
    });
    try {
      await use(secondContext);
    } finally {
      await secondContext.dispose();
    }
  },
});

export { expect } from "@playwright/test";
