// Indian Standard Time date as YYYY-MM-DD, offset in days.
export function istDate(offset = 0) {
  return new Date(Date.now() + 5.5 * 3600e3 + offset * 864e5).toISOString().slice(0, 10);
}

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export const sum = (xs: { amount?: any }[] | null | undefined) =>
  (xs ?? []).reduce((s, x) => s + Number(x.amount), 0);

export async function getSetting(sb: any, key: string, fallback: number) {
  const { data } = await sb.from("settings").select("value").eq("key", key).maybeSingle();
  return data ? Number(data.value) : fallback;
}
