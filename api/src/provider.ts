import { TZDate } from "@date-fns/tz";
import { addDays, startOfDay } from "date-fns";

const configuredTimeZone = process.env.PROVIDER_TIME_ZONE ?? "UTC";

try {
  new Intl.DateTimeFormat("en-US", { timeZone: configuredTimeZone });
} catch {
  throw new Error(`Invalid PROVIDER_TIME_ZONE: ${configuredTimeZone}`);
}

export const PROVIDER_TIME_ZONE = configuredTimeZone;

export function formatProviderDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function nextProviderDate(now = Date.now()): string {
  const tomorrow = addDays(startOfDay(new TZDate(now, PROVIDER_TIME_ZONE)), 1);
  return formatProviderDate(tomorrow);
}
