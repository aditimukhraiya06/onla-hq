import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase-server";

async function addSop(fd: FormData) {
  "use server";
  const title = String(fd.get("title") ?? "").trim();
  const body = String(fd.get("body") ?? "").trim();
  if (title && body) await supabaseServer().from("sops").insert({ title, body });
  revalidatePath("/sops");
}

export default async function SopsPage() {
  const { data } = await supabaseServer().from("sops").select("id,title,body").order("created_at");
  const sops = (data ?? []) as any[];

  return (
    <>
      <h1>SOP library</h1>
      <section className="card">
        <h2>Add a procedure</h2>
        <form action={addSop} className="stack">
          <input name="title" placeholder="Title, e.g. Espresso machine start-up" required />
          <textarea name="body" rows={6} placeholder="Steps, one per line" required />
          <button>Save SOP</button>
        </form>
      </section>

      {sops.length === 0 && <p className="muted">No SOPs yet. Add your first one above.</p>}
      {sops.map((s) => (
        <details className="card" key={s.id}>
          <summary>{s.title}</summary>
          <div className="body">{s.body}</div>
        </details>
      ))}
    </>
  );
}
