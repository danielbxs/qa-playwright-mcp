import { Router } from "express";
import { authenticateAccount, createAccount } from "./accounts.js";
import {
  createSession,
  endSession,
  getSessionAccount,
  getSessionToken,
  SESSION_COOKIE,
  SESSION_LIFETIME_MS,
} from "./sessions.js";

const router = Router();
export { router as authRouter };

const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

router.post("/register", async (req, res) => {
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    res.status(400).json({ error: "Name, email, and password are required." });
    return;
  }

  const fields = body as Record<string, unknown>;
  const { name, email, password } = fields;

  if (typeof name !== "string" || name.trim() === "") {
    res.status(400).json({ error: "Name is required.", field: "name" });
    return;
  }

  if (!/^\p{L}[\p{L}\p{M}]*(?: \p{L}[\p{L}\p{M}]*)*$/u.test(name.trim())) {
    res.status(400).json({ error: "Name can contain letters and spaces only.", field: "name" });
    return;
  }

  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim())) {
    res.status(400).json({ error: "Enter a valid email address.", field: "email" });
    return;
  }

  if (
    typeof password !== "string" ||
    Array.from(password).length < 8 ||
    Array.from(password).length > 128
  ) {
    res.status(400).json({ error: "Password must be 8 to 128 characters.", field: "password" });
    return;
  }

  if (password.trim() === "") {
    res.status(400).json({ error: "Password must contain a non-space character.", field: "password" });
    return;
  }

  const account = await createAccount({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  });

  if (account === null) {
    res.status(409).json({ error: "Email address is already in use.", field: "email" });
    return;
  }

  res.status(201).json(account);
});

router.post("/signin", async (req, res) => {
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const fields = body as Record<string, unknown>;
  const { email, password } = fields;

  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim())) {
    res.status(400).json({ error: "Enter a valid email address.", field: "email" });
    return;
  }

  if (typeof password !== "string" || password === "") {
    res.status(400).json({ error: "Password is required.", field: "password" });
    return;
  }

  const account = await authenticateAccount(email.trim().toLowerCase(), password);

  if (account === null) {
    res.status(401).json({ error: "Incorrect email or password." });
    return;
  }

  const token = createSession(account.id);
  res.cookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions,
    maxAge: SESSION_LIFETIME_MS,
  });
  res.status(200).json({ account });
});
router.post("/signout", (req, res) => {
  const token = getSessionToken(req.headers.cookie);

  if (!token || !endSession(token)) {
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
    res.status(401).json({ error: "No valid session." });
    return;
  }

  res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
  res.status(200).json({ message: "Signed out." });
});

router.get("/me", (req, res) => {
  const token = getSessionToken(req.headers.cookie);
  const account = token ? getSessionAccount(token) : null;

  if (account === null) {
    res.status(401).json({ error: "No valid session." });
    return;
  }

  res.status(200).json({ account });
});
