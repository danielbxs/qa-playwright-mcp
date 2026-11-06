import { db } from "../db.js";
import { hashPassword, verifyPassword } from "./passwords.js";

const insertAccount = db.prepare(
  "INSERT INTO accounts (name, email, password_hash, created_at) VALUES (?, ?, ?, ?) " +
    "ON CONFLICT(email) DO NOTHING",
);
const findAccountByEmail = db.prepare(
  "SELECT id, name, email, password_hash FROM accounts WHERE email = ?",
);

export type NewAccount = {
  name: string;
  email: string;
  password: string;
};

export async function createAccount(input: NewAccount) {
  const passwordHash = await hashPassword(input.password);
  const result = insertAccount.run(
    input.name,
    input.email,
    passwordHash,
    new Date().toISOString(),
  );

  if (Number(result.changes) === 0) {
    return null;
  }

  return {
    id: Number(result.lastInsertRowid),
    name: input.name,
    email: input.email,
  };
}

export async function authenticateAccount(email: string, password: string) {
  const row = findAccountByEmail.get(email);

  if (!row || !(await verifyPassword(password, String(row.password_hash)))) {
    return null;
  }

  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
  };
}
