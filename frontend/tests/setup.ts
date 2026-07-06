import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// vitest globals 無効環境では RTL の自動 cleanup が効かないため明示する
afterEach(() => {
  cleanup();
});
