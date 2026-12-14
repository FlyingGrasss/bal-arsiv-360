"use client";

import { useSearchParams } from "next/navigation";

import { MemoryForm } from "@/components/album/MemoryForm";

export function NewMemoryPageClient() {
  const searchParams = useSearchParams();
  return <MemoryForm initialPhotoId={searchParams.get("photo")} />;
}
