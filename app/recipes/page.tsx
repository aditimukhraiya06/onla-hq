import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase-server";
import { inr } from "@/lib/util";

async function addIngredient(fd: FormData) {
  "use server";
  await supabaseServer().from("ingredients").insert({
    name: String(fd.get("name")), unit: String(fd.get("unit")),
    price: Number(fd.get("price")), qty: Number(fd.get("qty")),
  });
  revalidatePath("/recipes");
}
async function updatePrice(fd: FormData) {
  "use server";
  await supabaseServer().from("ingredients")
    .update({ price: Number(fd.get("price")), updated_at: new Date().toISOString() })
    .eq("id", Number(fd.get("id")));
  revalidatePath("/recipes");
}
async function addRecipe(fd: FormData) {
  "use server";
  await supabaseServer().from("recipes").insert({
    name: String(fd.get("name")),
    selling_price: Number(fd.get("selling_price")),
    packaging_cost: Number(fd.get("packaging_cost") || 0),
  });
  revalidatePath("/recipes");
}
async function addItem(fd: FormData) {
  "use server";
  await supabaseServer().from("recipe_items").insert({
    recipe_id: Number(fd.get("recipe_id")),
    ingredient_id: Number(fd.get("ingredient_id")),
    used_qty: Number(fd.get("used_qty")),
  });
  revalidatePath("/recipes");
}

export default async function RecipesPage() {
  const sb = supabaseServer();
  const [{ data: ings }, { data: recs }, { data: items }] = await Promise.all([
    sb.from("ingredients").select("id,name,unit,price,qty").order("name"),
    sb.from("recipes").select("id,name,selling_price,packaging_cost").order("name"),
    sb.from("recipe_items").select("recipe_id,ingredient_id,used_qty"),
  ]);
  const ingredients = (ings ?? []) as any[];
  const recipes = (recs ?? []) as any[];
  const lines = (items ?? []) as any[];
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));
  const unitCost = (id: number) => {
    const i = ingMap.get(id);
    return i ? Number(i.price) / Number(i.qty) : 0;
  };

  return (
    <>
      <h1>Recipes & costing</h1>

      <section className="card">
        <h2>Ingredients</h2>
        <form action={addIngredient} className="row">
          <input name="name" placeholder="Name" required />
          <input name="unit" placeholder="Unit (g, ml, piece)" required />
          <input name="qty" type="number" step="any" placeholder="Pack qty" required />
          <input name="price" type="number" step="0.01" placeholder="Pack price ₹" required />
          <button>Add</button>
        </form>
        <table>
          <thead><tr><th>Ingredient</th><th>Pack</th><th>Price</th><th>Cost per unit</th><th>Update price</th></tr></thead>
          <tbody>
            {ingredients.map((i) => (
              <tr key={i.id}>
                <td>{i.name}</td>
                <td>{i.qty} {i.unit}</td>
                <td>{inr(Number(i.price))}</td>
                <td>₹{unitCost(i.id).toFixed(2)} / {i.unit}</td>
                <td>
                  <form action={updatePrice} className="row">
                    <input type="hidden" name="id" value={i.id} />
                    <input name="price" type="number" step="0.01" placeholder="New ₹" style={{ width: 90 }} />
                    <button className="link">Save</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Recipes</h2>
        <form action={addRecipe} className="row">
          <input name="name" placeholder="Menu item" required />
          <input name="selling_price" type="number" step="0.01" placeholder="Selling price ₹" required />
          <input name="packaging_cost" type="number" step="0.01" placeholder="Packaging ₹" />
          <button>Add recipe</button>
        </form>
        <form action={addItem} className="row">
          <select name="recipe_id" required>
            {recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <select name="ingredient_id" required>
            {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
          </select>
          <input name="used_qty" type="number" step="any" placeholder="Qty used" required />
          <button>Add to recipe</button>
        </form>
      </section>

      {recipes.map((r) => {
        const mine = lines.filter((x) => x.recipe_id === r.id);
        const cost = Number(r.packaging_cost || 0) + mine.reduce((s, x) => s + Number(x.used_qty) * unitCost(x.ingredient_id), 0);
        const price = Number(r.selling_price);
        const margin = price - cost;
        const mpct = price ? (margin / price) * 100 : 0;
        const cls = mpct >= 60 ? "g" : mpct >= 40 ? "a" : "r";
        return (
          <div className="card" key={r.id}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>{r.name}</strong>
              <span className={`pill ${cls}`}>Margin {mpct.toFixed(0)}%</span>
            </div>
            <div className="muted">
              Price {inr(price)} · Cost ₹{cost.toFixed(2)} · Margin ₹{margin.toFixed(2)} · Food cost {price ? ((cost / price) * 100).toFixed(1) : "0"}%
            </div>
            <div className="muted">
              {mine.length
                ? mine.map((x) => `${ingMap.get(x.ingredient_id)?.name ?? "?"} ${x.used_qty}`).join(", ")
                : <span className="bad">No ingredients yet, cost not calculated</span>}
            </div>
          </div>
        );
      })}
    </>
  );
}
