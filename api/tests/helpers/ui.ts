import { type Page, expect } from "@playwright/test";

export async function pageSignIn(page: Page, email: string, password: string) {
  await page.goto("/auth/signin");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  const signInResponsePromise = page.waitForResponse("/api/auth/signin");
  await page.getByRole("button", { name: "Sign in" }).click();
  const signInResponse = await signInResponsePromise;
  expect(signInResponse.status()).toBe(200);
}
