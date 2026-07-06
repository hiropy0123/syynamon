import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/Button";
import { MicroLabel } from "@/components/ui/MicroLabel";
import { StatTile } from "@/components/ui/StatTile";

describe("UI プリミティブ", () => {
  it("MicroLabel がモノスペース大文字で描画される", () => {
    render(<MicroLabel>Key</MicroLabel>);
    const el = screen.getByText("Key");
    expect(el.className).toContain("font-mono");
    expect(el.className).toContain("uppercase");
  });

  it("StatTile がラベルと値を表示する", () => {
    render(<StatTile label="BPM" value={128} sublabel="4/4" />);
    expect(screen.getByText("BPM")).toBeInTheDocument();
    expect(screen.getByText("128")).toBeInTheDocument();
    expect(screen.getByText("4/4")).toBeInTheDocument();
  });

  it("Button の primary バリアントがアクセント背景を持つ", () => {
    render(<Button>解析</Button>);
    expect(screen.getByRole("button").className).toContain("bg-accent");
  });

  it("Button の variant/size が切り替わる", () => {
    render(
      <Button variant="outline" size="sm">
        補正
      </Button>,
    );
    const el = screen.getByRole("button", { name: "補正" });
    expect(el.className).toContain("border-hairline");
    expect(el.className).toContain("h-8");
  });
});
