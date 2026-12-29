import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function AlbumHeader({
  showBack = true,
  showCta = true,
}: {
  showBack?: boolean;
  showCta?: boolean;
}) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line pb-5">
      <Link href="/" className="inline-flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/bal-logo.webp" alt="" width={40} height={40} className="h-10 w-10 shrink-0" />
        <span className="font-serif text-base leading-tight tracking-tight text-paper sm:text-lg">
          BAL Arşiv 360
        </span>
      </Link>
      <div className="flex items-center gap-2 text-xs">
        {showBack && (
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3 text-paper-dim transition-colors hover:border-accent hover:text-paper"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Tura dön
          </Link>
        )}
        {showCta && (
          <Link
            href="/album/yeni"
            className="inline-flex h-9 items-center rounded-full bg-accent px-4 font-medium text-ink transition-colors hover:bg-accent-strong"
          >
            Anı bırak
          </Link>
        )}
      </div>
    </header>
  );
}
