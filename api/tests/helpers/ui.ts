import { expect, type Page, type Response } from "@playwright/test";

export async function pageRegister(
  page: Page,
  name: string,
  email: string,
  password: string,
  statusCode: number,
): Promise<Response> {
  await page.goto("/auth/register");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  const registerResponsePromise = page.waitForResponse("/api/auth/register");
  await page.getByRole("button", { name: "Create account" }).click();
  const registerResponse = await registerResponsePromise;
  expect(registerResponse.status()).toBe(statusCode);
  return registerResponse;
}

export async function pageSignIn(
  page: Page,
  email: string,
  password: string,
  statusCode = 200,
): Promise<Response> {
  await page.goto("/auth/signin");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  const signInResponsePromise = page.waitForResponse("/api/auth/signin");
  await page.getByRole("button", { name: "Sign in" }).click();
  const signInResponse = await signInResponsePromise;
  expect(signInResponse.status()).toBe(statusCode);
  return signInResponse;
}
