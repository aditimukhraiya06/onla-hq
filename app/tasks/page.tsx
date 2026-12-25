import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase-server";

const CATS: [string, string][] = [
  ["opening", "🌅 Opening"],
  ["handover", "🔄 Handover"],
  ["closing", "🌙 Closing"],
  ["cleaning", "🧽 Cleaning"],
  ["general", "📌 General"],
];

async function addTask(fd: FormData) {
  "use server";
  const title = String(fd.get("title") ?? "").trim();
  if (title) await supabaseServer().from("tasks").insert({ title, category: String(fd.get("category")) });
  revalidatePath("/tasks");
  revalidatePath("/");
}

async function toggle(fd: FormData) {
  "use server";
  const done = fd.get("done") !== "true";
  await supabaseServer().from("tasks")
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq("id", Number(fd.get("id")));
  revalidatePath("/tasks");
  revalidatePath("/");
}

export default async function TasksPage() {
  const { data, error } = await supabaseServer()
    .from("tasks").select("id,title,done,category").order("done").order("created_at");
  const tasks = (data ?? []) as any[];

  return (
    <>
      <h1>Tasks & checklists</h1>

      {error && (
        <div className="err">
          Could not load tasks: {error.message}. If this mentions a column or table, run supabase/migration-v2.sql in Supabase.
        </div>
      )}

      <form action={addTask} className="card row">
        <input name="title" placeholder="New task or checklist step" required style={{ flex: 1, minWidth: 200 }} />
        <select name="category">
          {CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button>Add task</button>
      </form>

      {CATS.map(([key, label]) => {
        const items = tasks.filter((t) => (t.category || "general") === key);
        if (!items.length) return null;
        const doneCount = items.filter((t) => t.done).length;
        const pct = (doneCount / items.length) * 100;
        return (
          <section className="card" key={key}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2>{label}</h2>
              <span className={`pill ${pct === 100 ? "g" : "a"}`}>{doneCount} of {items.length} done</span>
            </div>
            <div className="progress"><div style={{ width: `${pct}%` }} /></div>
            <ul className="list">
              {items.map((t) => (
                <li key={t.id} className={t.done ? "done" : ""}>
                  <form action={toggle}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="done" value={String(t.done)} />
                    <button className={t.done ? "ghost" : "tick"}>{t.done ? "↺" : "✓"}</button>
                  </form>
                  <span style={{ flex: 1 }}>{t.title}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {tasks.length === 0 && !error && <p className="muted center">No tasks yet. Add your first checklist step above.</p>}
    </>
  );
}
