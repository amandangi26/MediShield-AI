// Shared by server and client. All clinical timestamps are shown in IST so that
// the record cards, the embedded summaries and the chatbot citations agree.
export const CLINIC_TIME_ZONE = "Asia/Kolkata";

/** "YYYY-MM-DD HH:MM" in clinic time. */
export function formatTimestamp(input: string | Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(input));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

/** "2 h 15 min ago" — used in AI prompts and alert messages. */
export function timeAgo(input: string | Date, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - new Date(input).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min ago` : `${hours} h ago`;
}

export function maskAadhaar(last4: string): string {
  return `XXXX-XXXX-${last4}`;
}

/** Pulls a UHID such as MS-2026-1042 out of scanned or typed text. */
export function extractUhid(text: string): string | null {
  const match = text.toUpperCase().match(/MS-\d{4}-\d{4}/);
  return match ? match[0] : null;
}

/** Turns "dose_mg" / "heart_rate" into "Dose mg" / "Heart rate". */
export function humanizeKey(key: string): string {
  const spaced = key.replace(/_/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
