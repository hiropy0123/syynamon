import { describe, expect, it } from "vitest";
import {
  getConfidenceColor,
  getConfidenceHex,
  getConfidenceRegionColor,
} from "@/lib/utils";

describe("確信度ヘルパー", () => {
  it("しきい値でセマンティッククラスを返す", () => {
    expect(getConfidenceColor(0.9)).toBe("text-confidence-high");
    expect(getConfidenceColor(0.7)).toBe("text-confidence-high");
    expect(getConfidenceColor(0.5)).toBe("text-confidence-medium");
    expect(getConfidenceColor(0.3)).toBe("text-confidence-low");
  });

  it("確信度 hex を返す", () => {
    expect(getConfidenceHex(0.9)).toBe("#3DD68C");
    expect(getConfidenceHex(0.5)).toBe("#F5C543");
    expect(getConfidenceHex(0.1)).toBe("#F26D6D");
  });

  it("波形リージョン色は 16% 透過 rgba", () => {
    expect(getConfidenceRegionColor(0.9)).toBe("rgba(61, 214, 140, 0.16)");
    expect(getConfidenceRegionColor(0.1)).toBe("rgba(242, 109, 109, 0.16)");
  });
});
