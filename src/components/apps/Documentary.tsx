"use client";
import type { DocTarget } from "@/lib/types";
import { VideoLibrary } from "./VideoLibrary";

/** Belgesel uygulaması: canlı sınıflarına ayrılmış belgesel arşivi */
export function Documentary({ target }: { target: DocTarget }) {
  return <VideoLibrary target={target} />;
}
