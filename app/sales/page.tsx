import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase-server";
import { istDate, inr, getSetting } from "@/lib/util";
import { Bars } from "@/components/Bars";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
    else if (c !== "\r") cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

function toIso(s: string): string | null {
  const t = s.trim();
  const a = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (a) return `${a[1]}-${a[2]}-${a[3]}`;
  const b = t.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (b) return `${b[3]}-${b[2].padStart(2, "0")}-${b[1].padStart(2, "0")}`;
  return null;
}

const pick = (header: string[], names: string[]) => {
  for (const n of names) {
    const i = header.findIndex((h) => h.includes(n));
    if (i >= 0) return i;
  }
  return -1;
};

async function uploadPos(fd: FormData) {
  "use server";
  const file = fd.get("file") as File | null;
  if (!file || file.size === 0) return;
  const sb = supabaseServer();
  const { data: up } = await sb.from("uploads").insert({ filename: file.name, status: "processing" }).select("id").single();
  if (!up) return;

  const rows = parseCsv(await file.text());
  const header = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
  const di = pick(header, ["date"]);
  const bi = pick(header, ["bill", "invoice", "order"]);
  const ai = pick(header, ["net", "total", "amount"]);
  if (di < 0 || bi < 0 || ai < 0) {
    await sb.from("uploads").update({ status: "failed", errors: "Could not find date, bill and amount columns" }).eq("id", up.id);
    revalidatePath("/sales");
    return;
  }

  let skipped = 0, dupInFile = 0;
  const seen = new Set<string>();
  const data = rows.slice(1).flatMap((r) => {
    const date = toIso(r[di] ?? "");
    const bill = (r[bi] ?? "").trim();
    const amount = Number(String(r[ai] ?? "").replace(/[^0-9.-]/g, ""));
    if (!date || !bill || !Number.isFinite(amount)) { skipped++; return []; }
    const key = `${date}|${bill}|${amount}`;
    if (seen.has(key)) { dupInFile++; return []; }
    seen.add(key);
    return [{ upload_id: up.id, sale_date: date, bill_no: bill, amount }];
  });

  let saved = 0, failed = "";
  for (let i = 0; i < data.length; i += 500) {
    const { data: ins, error } = await sb
      .from("sales")
      .upsert(data.slice(i, i + 500), { onConflict: "sale_date,bill_no,amount", ignoreDuplicates: true })
      .select("id");
    if (error) { failed = error.message; break; }
    saved += ins?.length ?? 0;
  }

  const dates = data.map((d) => d.sale_date).sort();
  await sb.from("uploads").update({
    status: failed ? "failed" : "ok",
    rows_saved: saved,
    from_date: dates[0] ?? null,
    to_date: dates.at(-1) ?? null,
    errors: failed || `${skipped} blank/total rows skipped, ${dupInFile + data.length - saved} duplicates ignored`,
  }).eq("id", up.id);
  revalidatePath("/");
  revalidatePath("/sales");
}

async function setTarget(fd: FormData) {
  "use server";
  await supabaseServer().from("settings").upsert({ key: "sales_target_month", value: String(Number(fd.get("target"))) });
  revalidatePath("/sales");
  revalidatePath("/");
}

export default async function SalesPage() {
  const sb = supabaseServer();
  const yesterday = istDate(-1);
  const dom = Number(istDate().slice(8));
  const monthStart = istDate(-(dom - 1));

  const [{ data: rows }, { data: last }, target] = await Promise.all([
    sb.from("sales").select("sale_date,amount").gte("sale_date", istDate(-30)).lte("sale_date", yesterday),
    sb.from("uploads").select("filename,status,errors,uploaded_at,to_date").order("uploaded_at", { ascending: false }).limit(1).maybeSingle(),
    getSetting(sb, "sales_target_month", 300000),
  ]);

  const all = (rows ?? []) as any[];
  const stat = (from: string) => {
    const r = all.filter((x) => x.sale_date >= from);
    const total = r.reduce((s, x) => s + Number(x.amount), 0);
    return { total, count: r.length, avg: r.length ? total / r.length : 0 };
  };
  const mtd = stat(monthStart);
  const targetPct = target ? Math.min(100, (mtd.total / target) * 100) : 0;

  const days = Array.from({ length: 14 }, (_, i) => istDate(-(14 - i)));
  const chart = days.map((d) => ({
    label: d.slice(8),
    value: all.filter((r) => r.sale_date === d).reduce((s, r) => s + Number(r.amount), 0),
  }));

  const periods: [string, ReturnType<typeof stat>][] = [
    ["Yesterday", stat(yesterday)],
    ["Last 7 days", stat(istDate(-7))],
    ["Last 30 days", stat(istDate(-30))],
  ];

  return (
    <>
      <h1>Sales</h1>
      {last ? (
        <div className={`banner ${last.status === "ok" ? "ok" : "bad"}`}>
          Last upload: {last.filename} on {new Date(last.uploaded_at).toLocaleDateString("en-IN")} · {last.status}
          {last.to_date ? ` · data up to ${last.to_date}` : ""}
          {last.errors ? <div className="muted">{last.errors}</div> : null}
        </div>
      ) : (
        <div className="banner">No POS upload yet.</div>
      )}

      <div className="grid">
        {periods.map(([label, s]) => (
          <div className="card stat" key={label}>
            <div className="muted">{label}</div>
            <div className="big">{inr(s.total)}</div>
            <div className="muted">{s.count} bills · avg {inr(s.avg)}</div>
          </div>
        ))}
      </div>

      <section className="card">
        <h2>Month to date vs target</h2>
        <div className="big">{inr(mtd.total)} <span className="muted">of {inr(target)}</span></div>
        <div className="progress"><div style={{ width: `${targetPct}%` }} /></div>
        <form action={setTarget} className="row">
          <input name="target" type="number" step="1000" defaultValue={target} />
          <button>Save target</button>
        </form>
      </section>

      <section className="card">
        <h2>Last 14 days</h2>
        <Bars items={chart} />
      </section>

      <section className="card">
        <h2>Upload POS export (CSV)</h2>
        <p className="muted">Save the Excel export as CSV first. Needs date, bill number and amount columns.</p>
        <form action={uploadPos} className="row">
          <input type="file" name="file" accept=".csv" required />
          <button>Upload</button>
        </form>
      </section>
    </>
  );
}
