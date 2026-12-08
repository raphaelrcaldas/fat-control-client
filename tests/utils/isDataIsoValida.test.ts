import { describe, expect, it } from "vitest";
import { isDataIsoValida } from "utils/dateHandler";

describe("isDataIsoValida", () => {
   it.each(["2026-03-15", "1900-01-01", "2024-02-29"])("aceita %s", (raw) => {
      expect(isDataIsoValida(raw)).toBe(true);
   });

   it.each([
      "",
      "2026-3-15",
      "15/03/2026",
      "2026-02-30",
      "2025-02-29",
      "2026-13-01",
      "0002-06-01",
      "1899-12-31",
   ])("recusa %j", (raw) => {
      expect(isDataIsoValida(raw)).toBe(false);
   });
});
