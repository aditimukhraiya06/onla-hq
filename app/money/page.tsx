import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase-server";
import { istDate, inr, sum, getSetting } from "@/lib/util";
import { Bars } from "@/components/Bars";

async function addExpense(fd: FormData) {
  "use server";
  await supabaseServer().from("expenses").insert({
    expense_date: String(fd.get("expense_date")),
    description: String(fd.get("description")),
    category: String(fd.get("category")),
    amount: Number(fd.get("amount")),
    method: String(fd.get("method")),
    status: String(fd.get("status")),
    paid_to: String(fd.get("paid_to")),
    notes: String(fd.get("notes")),
  });
  revalidatePath("/money");
}

async function saveReserve(fd: FormData) {
  "use server";
  const sb = supabaseServer();
  await sb.from("settings").upsert([
    { key: "reserve_balance", value: String(Number(fd.get("balance"))) },
    { key: "reserve_target", value: String(Number(fd.get("target"))) },
  ]);
  revalidatePath("/money");
  revalidatePath("/");
}

export default async function MoneyPage() {
  const sb = supabaseServer();
  const from = istDate(-30);
  const [{ data: sales }, { data: exp }, reserveBal, reserveTgt] = await Promise.all([
    sb.from("sales").select("amount").gte("sale_date", from),
    sb.from("expenses").select("id,expense_date,description,category,amount,method,status").gte("expense_date", from).order("expense_date", { ascending: false }),
    getSetting(sb, "reserve_balance", 0),
    getSetting(sb, "reserve_target", 600000),
  ]);

  const income = sum(sales as any);
  const spend = sum(exp as any);
  const net = income - spend;
  const reservePct = reserveTgt ? Math.min(100, (reserveBal / reserveTgt) * 100) : 0;

  const byCat: Record<string, number> = {};
  ((exp ?? []) as any[]).forEach((e) => {
    const k = e.category || "Other";
    byCat[k] = (byCat[k] ?? 0) + Number(e.amount);
  });
  const catItems = Object.entries(byCat).map(([label, value]) => ({ label: label.slice(0, 8), value }));

  return (
    <>
      <h1>Money</h1>
      <div className="grid">
        <div className="card stat"><div className="muted">POS sales, 30 days</div><div className="big">{inr(income)}</div></div>
        <div className="card stat"><div className="muted">Expenses, 30 days</div><div className="big">{inr(spend)}</div></div>
        <div className="card stat">
          <div className="muted">Sales minus expenses</div>
          <div className={`big ${net < 0 ? "bad" : "ok"}`}>{inr(net)}</div>
          <div className="muted">Not a bank balance</div>
        </div>
      </div>

      <section className="card">
        <h2>Emergency reserve</h2>
        <div className="big">{inr(reserveBal)} <span className="muted">of {inr(reserveTgt)}</span></div>
        <div className="progress"><div style={{ width: `${reservePct}%` }} /></div>
        <form action={saveReserve} className="row">
          <input name="balance" type="number" step="1000" defaultValue={reserveBal} placeholder="Current balance ₹" />
          <input name="target" type="number" step="1000" defaultValue={reserveTgt} placeholder="Target ₹" />
          <button>Save</button>
        </form>
      </section>

      {catItems.length > 0 && (
        <section className="card">
          <h2>Spend by category (30 days)</h2>
          <Bars items={catItems} />
        </section>
      )}

      <section className="card">
        <h2>Add expense</h2>
        <form action={addExpense} className="row">
          <input type="date" name="expense_date" defaultValue={istDate()} required />
          <input name="description" placeholder="Description" required />
          <input name="category" placeholder="Category" />
          <input name="amount" type="number" step="0.01" placeholder="Amount ₹" required />
          <select name="method"><option>cash</option><option>upi</option><option>bank</option></select>
          <select name="status"><option>Paid</option><option>Partially Paid</option><option>Unpaid</option></select>
          <input name="paid_to" placeholder="Paid to" />
          <input name="notes" placeholder="Notes" />
          <button>Save</button>
        </form>
      </section>

      <table>
        <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Method</th><th>Status</th><th>Amount</th></tr></thead>
        <tbody>
          {((exp ?? []) as any[]).map((e) => (
            <tr key={e.id}>
              <td>{e.expense_date}</td>
              <td>{e.description}</td>
              <td>{e.category}</td>
              <td>{e.method}</td>
              <td><span className={`pill ${e.status === "Paid" ? "g" : e.status === "Unpaid" ? "r" : "a"}`}>{e.status}</span></td>
              <td>{inr(Number(e.amount))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
