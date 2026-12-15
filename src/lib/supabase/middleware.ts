import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (items) => {
          items.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          items.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isLegacyPlayerPortal =
    pathname.startsWith("/meu-grupo/") && pathname !== "/meu-grupo/";
  const isInvite = pathname.startsWith("/convite/");
  const isAccountActivation = pathname.startsWith("/ativar-conta/");
  const isAdminInvite = pathname.startsWith("/convite-admin/");
  const isPublicGameInvite = pathname.startsWith("/confirmar-jogo/");
  const isAuth =
    pathname.startsWith("/login") ||
    pathname.startsWith("/cadastro") ||
    pathname.startsWith("/recuperar-senha") ||
    pathname.startsWith("/auth");

  if (isInvite || isAccountActivation || isAdminInvite || isPublicGameInvite || isLegacyPlayerPortal) return response;

  if (!user && !isAuth) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const isPlayer = user?.user_metadata?.account_type === "player";
  const canOpenPlayerArea = async () => {
    if (!user) return false;
    const { data, error } = await supabase.rpc("get_my_player_portal");
    return !error && Boolean(data?.[0]?.available);
  };
  const mustChangePassword = Boolean(
    user?.user_metadata?.must_change_password
  );

  if (user && mustChangePassword && pathname !== "/nova-senha") {
    return NextResponse.redirect(new URL("/nova-senha", request.url));
  }

  if (user && isAuth) {
    const hasPlayerProfile = isPlayer || await canOpenPlayerArea();
    return NextResponse.redirect(
      new URL(hasPlayerProfile ? "/meu-grupo" : "/dashboard", request.url)
    );
  }

  if (user && isPlayer && pathname !== "/meu-grupo" && pathname !== "/nova-senha") {
    return NextResponse.redirect(new URL("/meu-grupo", request.url));
  }

  if (user && !isPlayer && pathname === "/meu-grupo" && !(await canOpenPlayerArea())) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}
