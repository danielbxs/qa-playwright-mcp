import { db } from "./db.js";
import { hashPassword } from "./passwords.js";

const insertAccount = db.prepare(
  "INSERT INTO accounts (name, email, password_hash, created_at) VALUES (?, ?, ?, ?) " +
    "ON CONFLICT(email) DO NOTHING",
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
