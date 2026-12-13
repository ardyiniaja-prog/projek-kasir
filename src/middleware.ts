import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "pos_session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();

  // Dua subdomain, satu aplikasi:
  //   antrian.domain.com  -> layar pelanggan (read-only)
  //   kasir.domain.com    -> meja kasir / admin
  if (pathname === "/") {
    if (host.startsWith("antrian.")) {
      return NextResponse.rewrite(new URL("/display", request.url));
    }
    if (host.startsWith("kasir.")) {
      return NextResponse.redirect(new URL("/kasir", request.url));
    }
    return NextResponse.next();
  }

  // TV pelanggan tidak boleh membuka area staf.
  if (host.startsWith("antrian.") && (pathname.startsWith("/admin") || pathname.startsWith("/kasir"))) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const isAdminArea = pathname.startsWith("/admin");
  const isKasirArea = pathname.startsWith("/kasir");
  if (!isAdminArea && !isKasirArea) return NextResponse.next();

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const loginUrl = new URL("/login", request.url);
  if (pathname !== "/login") loginUrl.searchParams.set("next", pathname);

  if (!token) return NextResponse.redirect(loginUrl);

  try {
    const secret = process.env.AUTH_SECRET;
    if (!secret) return NextResponse.redirect(loginUrl);
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] });

    if (isAdminArea && payload.role !== "admin") {
      return NextResponse.redirect(new URL("/kasir", request.url));
    }
    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(COOKIE_NAME);
    return response;
  }
}

export const config = {
  matcher: ["/", "/admin/:path*", "/kasir/:path*"],
};
