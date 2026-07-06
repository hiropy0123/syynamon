import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { darkTheme, lightTheme, dataColors } from "@/styles/tokens";

const css = readFileSync(
  path.resolve(__dirname, "../../src/app/globals.css"),
  "utf-8",
);

describe("globals.css と tokens.ts の整合性", () => {
  it("ダークテーマの全トークンが CSS に定義されている", () => {
    for (const [name, value] of Object.entries(darkTheme)) {
      expect(css).toContain(`${name}: ${value};`);
    }
  });

  it("ライトテーマの全トークンが CSS に定義されている", () => {
    for (const [name, value] of Object.entries(lightTheme)) {
      expect(css).toContain(`${name}: ${value};`);
    }
  });

  it("データカラーの全トークンが CSS に定義されている", () => {
    for (const [name, value] of Object.entries(dataColors)) {
      expect(css).toContain(`${name}: ${value};`);
    }
  });

  it("旧 prefers-color-scheme メディアクエリが撤去されている", () => {
    expect(css).not.toContain("prefers-color-scheme: dark");
  });
});
