"use server";

import { redirect } from "next/navigation";
import { one, query, logActivity } from "@/lib/db";
import { createSession, destroySession, verifyPassword } from "@/lib/auth";

export type LoginState = { error?: string };

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;

function tooManyAttempts(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Email dan kata sandi wajib diisi." };
  if (password.length < 6) return { error: "Kata sandi minimal 6 karakter." };
  if (tooManyAttempts(email)) {
    return { error: "Terlalu banyak percobaan. Tunggu 10 menit lalu coba lagi." };
  }

  const user = await one<{
    id: string;
    name: string;
    email: string;
    role: "admin" | "cashier";
    password_hash: string;
    is_active: boolean;
  }>(
    `select id, name, email, role, password_hash, is_active
       from public.users where lower(email) = $1`,
    [email]
  );

  if (!user || !user.is_active) {
    return { error: "Akun tidak ditemukan atau sudah dinonaktifkan." };
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) return { error: "Kata sandi salah. Silakan coba lagi." };

  await query(`update public.users set last_login_at = now() where id = $1`, [user.id]);
  await logActivity({ userId: user.id, action: "auth.login", entity: "user", entityId: user.id });
  await createSession({ id: user.id, name: user.name, email: user.email, role: user.role });

  redirect(user.role === "admin" ? "/admin" : "/kasir");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
