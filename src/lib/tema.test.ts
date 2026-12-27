import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");

describe("koyu tema (globals.css)", () => {
  it("belirteçleri çevirir ve istisnaları korur", () => {
    expect(css).toContain('html[data-tema="koyu"]');
    expect(css).toContain("--color-pane: #141f19");
    expect(css).toContain("--color-ink: #e7f0e9");
    // bg-ink her temada koyu yüzey kalır (kartlar ve oynatma düğmeleri)
    expect(css).toMatch(/html\[data-tema="koyu"\] \.bg-ink \{ background-color: #10231a/);
    // koyu köklü uygulamalar pencerelerinde açık değerlere döner
    expect(css).toContain('[data-app="belgesel"]');
    expect(css).toContain('[data-app="radyo"]');
    // koyu temada .btn koyu kalır (beyaz metin üstünde görünür)
    expect(css).toMatch(/html\[data-tema="koyu"\] \.btn \{ background: #10231a/);
  });

  it("kök düzen betiği temayı açılışta uygular (giriş sayfası dahil)", () => {
    expect(layout).toContain('dataset.tema="koyu"');
  });

  it("alanlar pane belirtecini kullanır (iki temada da okunur)", () => {
    expect(css).toContain("background: var(--color-pane); padding: 8px 10px;");
  });
});
