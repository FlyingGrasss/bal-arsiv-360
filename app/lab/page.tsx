import type { Metadata } from "next";
import { Lab } from "@/components/lab/Lab";

export const metadata: Metadata = {
  title: "BAL Arşiv 360 — Laboratuvar",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LabPage() {
  return <Lab />;
}
