import Link from "next/link";
import { supabaseServer } from "@/lib/supabase-server";
import { istDate, inr, getSetting } from "@/lib/util";

export default async function Home() {
  const sb = supabaseServer();
  const hour = new Date(Date.now() + 5.5 * 3600e3).getUTCHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const yesterday = istDate(-1);

  const [{ data: last }, { data: recent }, { count: open }, reserveBal, reserveTgt] = await Promise.all([
    sb.from("uploads").select("filename,uploaded_at,status").order("uploaded_at", { ascending: false }).limit(1).maybeSingle(),
    sb.from("sales").select("sale_date,amount").gte("sale_date", istDate(-30)).lte("sale_date", yesterday),
    sb.from("tasks").select("id", { count: "exact", head: true }).eq("done", false),
    getSetting(sb, "reserve_balance", 0),
    getSetting(sb, "reserve_target", 600000),
  ]);

  const perDay: Record<string, number> = {};
  (recent ?? []).forEach((r: any) => (perDay[r.sale_date] = (perDay[r.sale_date] ?? 0) + Number(r.amount)));
  const yest = perDay[yesterday] ?? 0;
  const best = Math.max(0, ...Object.values(perDay));
  const newBest = yest > 0 && yest >= best;
  const reservePct = reserveTgt ? Math.min(100, (reserveBal / reserveTgt) * 100) : 0;

  return (
    <>
      <div className="card hero">
        <div className="muted">{greet} ☕</div>
        <div className="big">Yesterday: {inr(yest)}</div>
        <div className="muted">{newBest ? "🎉 New best day in the last 30 days!" : "Here is how the café did yesterday."}</div>
      </div>

      <div className="grid">
        <div className="card stat">
          <div className="muted">Emergency reserve</div>
          <div className="big">{inr(reserveBal)}</div>
          <div className="progress"><div style={{ width: `${reservePct}%` }} /></div>
          <div className="muted">{reservePct.toFixed(0)}% of {inr(reserveTgt)}</div>
        </div>
        <div className="card stat">
          <div className="muted">Open tasks</div>
          <div className={`big ${open ? "warn" : "ok"}`}>{open ?? 0}</div>
          <div className="muted">{open ? "Waiting to be completed" : "All done"}</div>
        </div>
        <div className="card stat">
          <div className="muted">Last POS upload</div>
          <div className="big" style={{ fontSize: "1.1rem" }}>
            {last ? new Date(last.uploaded_at).toLocaleDateString("en-IN") : "None yet"}
          </div>
          <div className={last?.status === "ok" ? "ok" : "muted"}>{last ? last.status : "Upload a CSV on Sales"}</div>
        </div>
      </div>

      <div className="grid">
        <Link href="/sales" className="card"><strong>📈 Sales</strong><div className="muted">Dashboard and uploads</div></Link>
        <Link href="/money" className="card"><strong>💰 Money</strong><div className="muted">Expenses and reserve</div></Link>
        <Link href="/recipes" className="card"><strong>🧾 Recipes</strong><div className="muted">Cost and margin</div></Link>
        <Link href="/tasks" className="card"><strong>✅ Tasks</strong><div className="muted">Opening, closing, cleaning</div></Link>
        <Link href="/sops" className="card"><strong>📚 SOPs</strong><div className="muted">Staff playbook</div></Link>
        <Link href="/qr" className="card"><strong>📱 Menu QR</strong><div className="muted">Print for tables</div></Link>
      </div>
    </>
  );
}
