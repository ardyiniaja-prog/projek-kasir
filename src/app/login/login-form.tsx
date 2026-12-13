"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, TriangleAlert } from "lucide-react";
import { loginAction, type LoginState } from "@/actions/auth";
import { cn } from "@/lib/cn";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-forest-700 text-[15px] font-bold text-cream shadow-soft transition-all hover:bg-forest-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-forest-600/25 disabled:opacity-60 active:scale-[0.99]"
    >
      {pending ? (
        <>
          <Loader2 size={17} className="animate-spin" /> Memeriksa akun…
        </>
      ) : (
        <>
          Masuk <ArrowRight size={17} className="transition group-hover:translate-x-0.5" />
        </>
      )}
    </button>
  );
}

export function LoginForm({ className }: { className?: string }) {
  const [state, formAction] = useActionState<LoginState, FormData>(loginAction, {});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  const fillDemo = (mail: string, pass: string) => {
    setEmail(mail);
    setPassword(pass);
  };

  return (
    <div className={className}>
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="flex items-start gap-2 rounded-xl border border-ember/20 bg-ember/[0.06] px-3.5 py-3 text-[13px] font-medium text-ember animate-rise">
          <TriangleAlert size={16} className="mt-0.5 shrink-0" />
          {state.error}
        </div>
      )}

      <label className="block">
        <span className="mb-1.5 block text-[12px] font-semibold text-forest-900">Email</span>
        <span className="relative block">
          <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted/70" />
          <input
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@mieayam.id"
            className="input h-12 pl-10"
          />
        </span>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[12px] font-semibold text-forest-900">Kata sandi</span>
        <span className="relative block">
          <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted/70" />
          <input
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            className="input h-12 pl-10 pr-11"
          />
          <button
            type="button"
            onClick={() => setShow((value) => !value)}
            aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-forest-900/5 hover:text-forest-800"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </span>
      </label>

      <div className="pt-1">
        <SubmitButton />
      </div>
    </form>

    <div className="mt-7 rounded-2xl border border-forest-900/[0.08] bg-white p-4">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-forest-700">
        <ShieldCheck size={14} /> Akun demo
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => fillDemo("admin@mieayam.id", "admin123")}
          className="group rounded-xl border border-forest-900/10 px-3 py-2 text-left transition hover:border-forest-600/40 hover:bg-forest-50"
        >
          <span className="block text-[12px] font-bold text-forest-900">Admin</span>
          <span className="block text-[11px] text-muted">admin@mieayam.id</span>
        </button>
        <button
          type="button"
          onClick={() => fillDemo("kasir@mieayam.id", "kasir123")}
          className="group rounded-xl border border-forest-900/10 px-3 py-2 text-left transition hover:border-forest-600/40 hover:bg-forest-50"
        >
          <span className="block text-[12px] font-bold text-forest-900">Kasir</span>
          <span className="block text-[11px] text-muted">kasir@mieayam.id</span>
        </button>
      </div>
      <p className="mt-2.5 text-[11px] leading-snug text-muted/80">
        Klik kartu untuk mengisi formulir. Hapus akun demo sebelum produksi.
      </p>
    </div>
    </div>
  );
}
