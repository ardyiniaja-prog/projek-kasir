import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { one } from "./db";
import type { Role, SessionUser } from "./types";

const COOKIE_NAME = "pos_session";
const MAX_AGE_SECONDS = 60 * 60 * 12;

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET belum diisi (minimal 16 karakter). Lihat .env.example.");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ name: user.name, email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return {
      id: payload.sub,
      name: String(payload.name ?? ""),
      email: String(payload.email ?? ""),
      role: (payload.role === "admin" ? "admin" : "cashier") as Role,
    };
  } catch {
    return null;
  }
});

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (roles && !roles.includes(session.role)) {
    redirect(session.role === "admin" ? "/admin" : "/kasir");
  }
  return session;
}

/** Cek ulang ke database: akun masih aktif? (dipakai pada operasi sensitif) */
export async function requireActiveUser(roles?: Role[]): Promise<SessionUser> {
  const session = await requireUser(roles);
  const row = await one<{ is_active: boolean }>(`select is_active from public.users where id = $1`, [session.id]);
  if (!row?.is_active) {
    await destroySession();
    redirect("/login");
  }
  return session;
}

export function isAdmin(session: SessionUser | null) {
  return session?.role === "admin";
}
