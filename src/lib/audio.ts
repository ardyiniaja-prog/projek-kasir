"use client";

let context: AudioContext | null = null;

function getContext() {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  return context;
}

/** Harus dipanggil dari interaksi pengguna (klik) agar audio diizinkan browser. */
export async function unlockAudio() {
  const ctx = getContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") await ctx.resume();
  try {
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {}
  return ctx.state === "running";
}

function tone(ctx: AudioContext, frequency: number, start: number, duration: number, gainValue = 0.16) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + start);
  gain.gain.setValueAtTime(0, ctx.currentTime + start);
  gain.gain.linearRampToValueAtTime(gainValue, ctx.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(ctx.currentTime + start);
  oscillator.stop(ctx.currentTime + start + duration + 0.05);
}

/** Denting dua nada, bersih dan tidak tajam. */
export function playChime() {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  tone(ctx, 880, 0, 0.9);
  tone(ctx, 660, 0.22, 1.2, 0.13);
  tone(ctx, 1320, 0.22, 1.4, 0.05);
}

const DIGITS = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"];

export function spellQueue(number: number) {
  const digits = String(number).padStart(3, "0").split("").map((d) => DIGITS[Number(d)]);
  return `A, ${digits.join(" ")}`;
}

/** Pengumuman suara Bahasa Indonesia (jika voice tersedia di perangkat). */
export function announceQueue(number: number) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const text = `Nomor antrean ${spellQueue(number)}, silakan menuju kasir.`;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "id-ID";
  utterance.rate = 0.92;
  utterance.pitch = 1;
  const voices = window.speechSynthesis.getVoices();
  const indonesian = voices.find((voice) => voice.lang?.toLowerCase().startsWith("id"));
  if (indonesian) utterance.voice = indonesian;
  window.speechSynthesis.speak(utterance);
}
