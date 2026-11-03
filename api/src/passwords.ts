import { randomBytes, scrypt } from "node:crypto";

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = randomBytes(16);

    scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }

      resolve("scrypt$" + salt.toString("hex") + "$" + derivedKey.toString("hex"));
    });
  });
}
