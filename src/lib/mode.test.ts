import { describe, expect, it } from "vitest";
import { safeNext, yolda } from "./mode";

describe("safeNext", () => {
  it("site içi yolları korur", () => {
    expect(safeNext("/?canli=mavi-balina")).toBe("/?canli=mavi-balina");
    expect(safeNext("/giris")).toBe("/giris");
  });

  it("açık yönlendirmeleri reddeder", () => {
    expect(safeNext("//evil.example/steal")).toBe("/");
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext("/\\evil.example")).toBe("/");
    expect(safeNext(undefined)).toBe("/");
    expect(safeNext(42)).toBe("/");
  });
});

describe("yolda", () => {
  it("önek yokken yolları aynen bırakır", () => {
    // Test ortamında NEXT_PUBLIC_TINIOS_BASE tanımlı değildir.
    expect(yolda("/giris")).toBe("/giris");
    expect(yolda("https://example.com/x")).toBe("https://example.com/x");
  });
});
