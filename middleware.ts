import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isLogin = path.startsWith("/login");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return isLogin ? NextResponse.next() : NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    let res = NextResponse.next({ request: req });
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) =>
          list.forEach(({ name, value, options }) => {
            res = NextResponse.next({ request: req });
            res.cookies.set(name, value, options);
          }),
      },
    });
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user && !isLogin) return NextResponse.redirect(new URL("/login", req.url));
    if (user && isLogin) return NextResponse.redirect(new URL("/", req.url));
    return res;
  } catch {
    return isLogin ? NextResponse.next() : NextResponse.redirect(new URL("/login", req.url));
  }
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|sw.js|manifest.webmanifest|icon-192|icon-512).*)"],
};
