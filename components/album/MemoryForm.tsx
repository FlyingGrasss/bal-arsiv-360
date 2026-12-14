"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ImagePlus, Send, X } from "lucide-react";

import { AlbumHeader } from "@/components/album/AlbumHeader";
import { MAX_IMAGE_BYTES, validateMemoryInput } from "@/lib/album";
import { compressImage } from "@/lib/compress-image";

export function MemoryForm() {
  const [name, setName] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const messageLength = useMemo(() => message.trim().length, [message]);

  const clearFile = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreview(null);
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (next: File | undefined) => {
    setError(null);
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreview(null);
    if (!next) {
      setFile(null);
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type)) {
      setError("Fotoğraf JPEG, PNG veya WebP olmalı.");
      setFile(null);
      return;
    }
    if (next.size > MAX_IMAGE_BYTES) {
      setError("Fotoğraf en fazla 4 MB olabilir.");
      setFile(null);
      return;
    }
    const url = URL.createObjectURL(next);
    previewUrlRef.current = url;
    setPreview(url);
    setFile(next);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError(null);

    const parsed = validateMemoryInput({ name, graduationYear, message });
    if (!parsed.value) {
      setFieldErrors(parsed.errors);
      return;
    }
    if (!consent) {
      setError("Anının yayınlanması için izin kutusunu işaretleyin.");
      return;
    }
    setFieldErrors({});
    setSubmitting(true);

    try {
      let uploadFile = file;
      if (uploadFile) {
        try {
          uploadFile = await compressImage(uploadFile);
        } catch {
          uploadFile = file;
        }
      }

      const form = new FormData(formElement);
      form.set("name", parsed.value.name);
      if (parsed.value.graduationYear) {
        form.set("graduationYear", String(parsed.value.graduationYear));
      } else {
        form.delete("graduationYear");
      }
      form.set("message", parsed.value.message);
      form.set("consent", "on");
      if (uploadFile) {
        form.set("image", uploadFile);
      } else {
        form.delete("image");
      }

      const response = await fetch("/api/album", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) {
        if (data?.fields) setFieldErrors(data.fields);
        throw new Error(data?.error ?? "Anı gönderilemedi.");
      }
      setDone(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Anı gönderilemedi.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <main className="min-h-screen bg-ink px-5 py-6 text-paper sm:px-8 sm:py-8">
        <div className="mx-auto max-w-3xl">
          <AlbumHeader showCta={false} />
          <section className="mt-12 rounded-2xl border border-line bg-ink-soft p-8 text-center sm:p-12">
            <p className="text-[11px] uppercase tracking-[0.2em] text-accent">Teşekkürler</p>
            <h1 className="mt-3 font-serif text-3xl text-paper">Anın bize ulaştı.</h1>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-paper-dim">
              Gönderiyi kontrol ettikten sonra albümde herkesin görebileceği şekilde
              yayınlayacağız.
            </p>
            <Link
              href="/album"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-ink transition-colors hover:bg-accent-strong"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Albüme dön
            </Link>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-ink px-5 py-6 text-paper sm:px-8 sm:py-8">
      <div className="mx-auto max-w-3xl">
        <AlbumHeader showCta={false} />
        <section className="border-b border-line py-9">
          <p className="text-[11px] uppercase tracking-[0.2em] text-accent">BAL Anı Albümü</p>
          <h1 className="mt-3 font-serif text-3xl leading-tight text-paper sm:text-4xl">
            Bir anı bırak
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-paper-dim">
            Eski bir fotoğraf, bir hikâye veya birkaç cümle. Gönderin önce kontrol
            edilecek, uygun görüldüğünde albümde yayınlanacak.
          </p>
        </section>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
          <div className="grid gap-5 sm:grid-cols-[1.4fr_0.6fr]">
            <label className="block">
              <span className="text-xs uppercase tracking-[0.14em] text-paper-dim">
                Ad soyad
              </span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                autoComplete="name"
                className="mt-2 h-11 w-full rounded-xl border border-line bg-ink-soft px-3 text-sm text-paper outline-none transition-colors placeholder:text-muted focus:border-accent"
                placeholder="Örn. Ayşe Yılmaz"
              />
              {fieldErrors.name && (
                <p className="mt-1.5 text-xs text-red-300">{fieldErrors.name}</p>
              )}
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-[0.14em] text-paper-dim">
                Mezuniyet yılı
              </span>
              <input
                value={graduationYear}
                onChange={(event) => setGraduationYear(event.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                maxLength={4}
                className="mt-2 h-11 w-full rounded-xl border border-line bg-ink-soft px-3 text-sm text-paper outline-none transition-colors placeholder:text-muted focus:border-accent"
                placeholder="Örn. 1987"
              />
              {fieldErrors.graduationYear && (
                <p className="mt-1.5 text-xs text-red-300">{fieldErrors.graduationYear}</p>
              )}
            </label>
          </div>

          <label className="block">
            <span className="flex items-baseline justify-between text-xs uppercase tracking-[0.14em] text-paper-dim">
              <span>Anın</span>
              <span className="normal-case tracking-normal text-muted">
                {messageLength}/1800
              </span>
            </span>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value.slice(0, 1800))}
              rows={7}
              className="mt-2 w-full resize-y rounded-xl border border-line bg-ink-soft p-3 text-sm leading-relaxed text-paper outline-none transition-colors placeholder:text-muted focus:border-accent"
              placeholder="O günden aklında kalanı anlat…"
            />
            {fieldErrors.message && (
              <p className="mt-1.5 text-xs text-red-300">{fieldErrors.message}</p>
            )}
          </label>

          <div>
            <span className="text-xs uppercase tracking-[0.14em] text-paper-dim">
              Fotoğraf (isteğe bağlı)
            </span>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => handleFileChange(event.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-sm text-paper-dim transition-colors hover:border-accent hover:text-paper"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                Fotoğraf seç
              </button>
              {file && (
                <span className="inline-flex items-center gap-2 rounded-full bg-ink-soft px-3 py-1.5 text-xs text-paper-dim">
                  {file.name}
                  <button
                    type="button"
                    onClick={clearFile}
                    aria-label="Fotoğrafı kaldır"
                    className="rounded-full p-0.5 text-muted hover:text-paper"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              )}
            </div>
            <p className="mt-2 text-[11px] text-muted">
              JPEG, PNG veya WebP; en fazla 4 MB. Yüklemeden önce otomatik küçültülür.
            </p>
            {preview && (
              <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-ink-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="Seçilen fotoğrafın önizlemesi"
                  className="max-h-72 w-full object-contain"
                />
              </div>
            )}
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-line bg-ink-soft p-4 text-sm text-paper-dim">
            <input
              type="checkbox"
              name="consent"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#d09a5e]"
            />
            <span>
              Bu anının ve fotoğrafın kontrol edildikten sonra albümde herkesin
              görebileceği şekilde yayınlanmasını onaylıyorum.
            </span>
          </label>

          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
            onChange={() => {}}
          />

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-ink transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Gönderiliyor…" : "Gönder"}
            </button>
            <Link
              href="/album"
              className="text-xs text-muted underline-offset-4 hover:text-paper hover:underline"
            >
              Vazgeç
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
