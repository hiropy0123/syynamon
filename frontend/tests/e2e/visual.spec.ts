import { expect, test } from "@playwright/test";

/**
 * 主要ページのビジュアル確認用スクリーンショットを撮る。
 * 結果ページはバックエンドのジョブが必要なため対象外(手動 QA)。
 */
const pages = [
  { path: "/", name: "landing" },
  { path: "/analyze", name: "analyze" },
] as const;

for (const { path, name } of pages) {
  for (const theme of ["dark", "light"] as const) {
    test(`${name} (${theme})`, async ({ page }) => {
      // ThemeToggle は既定の system テーマで prefers-color-scheme に従い
      // data-theme を上書きするため、OS 設定をエミュレートして一致させる
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(path);
      await page.evaluate(
        (t) => document.documentElement.setAttribute("data-theme", t),
        theme,
      );
      // ダーク既定の確認: 属性が反映されていること
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      // transition-colors(150ms)完了を待ってから撮影する
      await page.waitForTimeout(300);
      await page.screenshot({
        path: `test-results/screenshots/${name}-${theme}.png`,
        fullPage: true,
      });
    });
  }
}
