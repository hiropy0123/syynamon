import { describe, expect, it } from "vitest";
import {
  darkTheme,
  lightTheme,
  dataColors,
  hexToRgba,
} from "@/styles/tokens";

describe("デザイントークン", () => {
  it("ダーク/ライトのキー集合が一致する", () => {
    expect(Object.keys(lightTheme).sort()).toEqual(
      Object.keys(darkTheme).sort(),
    );
  });

  it("テーマ色は hex または rgba 形式である", () => {
    const pattern = /^(#[0-9A-F]{6}|rgba\(\d+, \d+, \d+, 0\.\d+\))$/;
    for (const value of [
      ...Object.values(darkTheme),
      ...Object.values(lightTheme),
      ...Object.values(dataColors),
    ]) {
      expect(value).toMatch(pattern);
    }
  });

  it("アクセントはシナモンアンバーである", () => {
    expect(darkTheme["--accent"]).toBe("#F59527");
    expect(lightTheme["--accent"]).toBe("#B45309");
  });

  it("hexToRgba が rgba 文字列を返す", () => {
    expect(hexToRgba("#3DD68C", 0.16)).toBe("rgba(61, 214, 140, 0.16)");
  });
});
