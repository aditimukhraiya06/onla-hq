import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase-server";
import LoginForm from "@/components/LoginForm";

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  async function login(fd: FormData) {
    "use server";
    const { error } = await supabaseServer().auth.signInWithPassword({
      email: String(fd.get("email")).trim(),
      password: String(fd.get("password")),
    });
    if (error) redirect("/login?error=1");
    redirect("/");
  }

  const failed = !!searchParams.error;
  return (
    <div className="login-page">
      <span className="blob b1" />
      <span className="blob b2" />
      <div className="login-card">
        <div className="center">
          <span className="cup">☕</span>
          <h1>ONLA HQ</h1>
          <p className="muted">Your café, in one place.</p>
        </div>
        {failed && <div className="err">Wrong email or password. Please try again.</div>}
        <LoginForm action={login} shake={failed} />
      </div>
    </div>
  );
}
