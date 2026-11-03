import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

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

export function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [algorithm, saltHex, expectedHex] = storedHash.split("$");

  if (algorithm !== "scrypt" || !saltHex || !expectedHex) {
    return Promise.resolve(false);
  }

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(expectedHex, "hex");

  if (salt.length !== 16 || expected.length !== 64) {
    return Promise.resolve(false);
  }

  return new Promise((resolve, reject) => {
    scrypt(password, salt, expected.length, (error, actual) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(timingSafeEqual(actual, expected));
    });
  });
}
