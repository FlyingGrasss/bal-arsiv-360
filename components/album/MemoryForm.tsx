"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ImagePlus, Search, Send, X } from "lucide-react";

import { AlbumHeader } from "@/components/album/AlbumHeader";
import { albumCatalog } from "@/lib/album-catalog";
import {
  MAX_IMAGE_BYTES,
  MAX_PHOTO_DATE_LENGTH,
  MAX_PHOTO_DETAILS_LENGTH,
  MAX_PHOTO_PLACE_LENGTH,
  validateMemoryInput,
} from "@/lib/album";
import { compressImage } from "@/lib/compress-image";
import { locations } from "@/lib/tour-data";

// Some stops are still named by number only; those mean nothing to a visitor.
const placeNames = [...new Set(locations.map((location) => location.name.tr))].filter(
  (name) => !/^\d+$/.test(name),
);

function displayPhotoTitle(title: string) {
  const clean = title.replace(/_/g, " ").trim();
  if (!clean || /^MG\s*\d+/i.test(clean) || /^tara\d+/i.test(clean) || /^scan\d+/i.test(clean)) {
    return "BAL Arşivi";
  }
  return clean;
}

export function MemoryForm({ initialPhotoId = null }: { initialPhotoId?: string | null }) {
  const photos = useMemo(() => albumCatalog, []);
  const initialPhoto = initialPhotoId
    ? photos.find((entry) => entry.id === initialPhotoId) ?? null
    : null;
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(
    initialPhoto?.id ?? null,
  );
  const [showPicker, setShowPicker] = useState(!initialPhoto);
  const [photoSearch, setPhotoSearch] = useState("");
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
  const selectedPhoto = selectedPhotoId
    ? photos.find((entry) => entry.id === selectedPhotoId) ?? null
    : null;
  const filteredPhotos = useMemo(() => {
    const query = photoSearch.trim().toLocaleLowerCase("tr");
    if (!query) return photos;
    return photos.filter(
      (entry) =>
        entry.title.toLocaleLowerCase("tr").includes(query) ||
        entry.id.toLocaleLowerCase("tr").includes(query),
    );
  }, [photoSearch, photos]);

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

  const choosePhoto = (photoId: string) => {
    clearFile();
    setSelectedPhotoId(photoId);
    setShowPicker(false);
    setError(null);
  };

  const chooseUpload = () => {
    setSelectedPhotoId(null);
    setShowPicker(false);
    setError(null);
    window.setTimeout(() => fileInputRef.current?.click(), 0);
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
    setSelectedPhotoId(null);
    setShowPicker(false);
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
    if (!selectedPhotoId && !file) {
      setError("Albümden bir fotoğraf seçin veya kendi fotoğrafınızı yükleyin.");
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
      if (selectedPhotoId && !uploadFile) {
        form.set("photoId", selectedPhotoId);
        form.delete("image");
      } else if (uploadFile) {
        form.delete("photoId");
        form.set("image", uploadFile);
      } else {
        form.delete("photoId");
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs uppercase tracking-[0.14em] text-paper-dim">
                Hangi fotoğraf?
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowPicker(current => !current)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3 text-xs text-paper-dim transition-colors hover:border-accent hover:text-paper"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  Albümden fotoğraf seç
                </button>
                <button
                  type="button"
                  onClick={chooseUpload}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3 text-xs text-paper-dim transition-colors hover:border-accent hover:text-paper"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Kendi fotoğrafımı yükle
                </button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => handleFileChange(event.target.files?.[0])}
            />

            {selectedPhoto && !file && (
              <div className="mt-3 flex gap-4 rounded-2xl border border-accent/40 bg-ink-soft p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedPhoto.thumb}
                  alt={selectedPhoto.title}
                  className="h-24 w-32 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-accent">
                    Seçilen fotoğraf
                  </p>
                  <p className="mt-1 truncate font-serif text-lg text-paper">
                    {displayPhotoTitle(selectedPhoto.title)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedPhotoId(null)}
                    className="mt-2 inline-flex items-center gap-1 text-xs text-muted underline-offset-4 hover:text-paper hover:underline"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Seçimi kaldır
                  </button>
                </div>
              </div>
            )}

            {file && preview && (
              <div className="mt-3 overflow-hidden rounded-2xl border border-accent/40 bg-ink-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="Yüklenecek fotoğrafın önizlemesi"
                  className="max-h-64 w-full object-contain"
                />
                <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs text-paper-dim">
                  <span className="truncate">{file.name}</span>
                  <button type="button" onClick={clearFile} className="text-muted hover:text-paper">
                    Kaldır
                  </button>
                </div>
                <fieldset className="space-y-4 border-t border-line p-4">
                  <legend className="sr-only">Fotoğraf bilgileri</legend>
                  <p className="text-sm text-paper-dim">
                    Fotoğraf hakkında bildiklerini ekle. Bilmediğin alanları boş bırakabilirsin.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs uppercase tracking-[0.14em] text-paper-dim">
                        Nerede çekildi?
                      </span>
                      <input
                        name="photoPlace"
                        list="photo-places"
                        maxLength={MAX_PHOTO_PLACE_LENGTH}
                        autoComplete="off"
                        className="mt-2 h-11 w-full rounded-xl border border-line bg-ink px-3 text-sm text-paper outline-none transition-colors placeholder:text-muted focus:border-accent"
                        placeholder="Örn. Konferans Salonu"
                      />
                      <datalist id="photo-places">
                        {placeNames.map((place) => (
                          <option key={place} value={place} />
                        ))}
                      </datalist>
                    </label>
                    <label className="block">
                      <span className="text-xs uppercase tracking-[0.14em] text-paper-dim">
                        Ne zaman çekildi?
                      </span>
                      <input
                        name="photoDate"
                        maxLength={MAX_PHOTO_DATE_LENGTH}
                        autoComplete="off"
                        className="mt-2 h-11 w-full rounded-xl border border-line bg-ink px-3 text-sm text-paper outline-none transition-colors placeholder:text-muted focus:border-accent"
                        placeholder="Örn. 1987 baharı"
                      />
                    </label>
                  </div>
                  <label className="block">
                    <span className="text-xs uppercase tracking-[0.14em] text-paper-dim">
                      Diğer ayrıntılar
                    </span>
                    <textarea
                      name="photoDetails"
                      rows={3}
                      maxLength={MAX_PHOTO_DETAILS_LENGTH}
                      className="mt-2 w-full resize-y rounded-xl border border-line bg-ink p-3 text-sm leading-relaxed text-paper outline-none transition-colors placeholder:text-muted focus:border-accent"
                      placeholder="Örn. hangi etkinlikte çekildiği, kimin çektiği"
                    />
                  </label>
                </fieldset>
              </div>
            )}

            {showPicker && (
              <div className="mt-3 rounded-2xl border border-line bg-ink-soft p-3">
                <label className="block">
                  <span className="sr-only">Albümde ara</span>
                  <input
                    value={photoSearch}
                    onChange={(event) => setPhotoSearch(event.target.value)}
                    placeholder="Fotoğraf ara: derslik, tören, koru…"
                    className="h-10 w-full rounded-xl border border-line bg-ink px-3 text-sm text-paper outline-none placeholder:text-muted focus:border-accent"
                  />
                </label>
                <div className="mt-3 grid max-h-72 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
                  {filteredPhotos.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => choosePhoto(photo.id)}
                      className={`group overflow-hidden rounded-xl border text-left transition-colors ${
                        selectedPhotoId === photo.id
                          ? "border-accent"
                          : "border-line hover:border-accent/70"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.thumb}
                        alt=""
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <span className="block truncate px-2 py-1.5 text-[10px] text-paper-dim group-hover:text-paper">
                        {displayPhotoTitle(photo.title)}
                      </span>
                    </button>
                  ))}
                </div>
                {filteredPhotos.length === 0 && (
                  <p className="mt-3 text-xs text-muted">Eşleşen fotoğraf yok.</p>
                )}
              </div>
            )}

            <p className="mt-2 text-[11px] text-muted">
              Albümden bir fotoğraf seçebilir veya kendi fotoğrafını yükleyebilirsin. Yükleme
              JPEG, PNG veya WebP; en fazla 4 MB.
            </p>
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
