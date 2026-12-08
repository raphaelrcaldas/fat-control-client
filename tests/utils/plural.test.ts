import { describe, expect, it } from "vitest";
import { contar, plural } from "utils/plural";

const REGISTRO = ["registro", "registros"] as const;

describe("plural", () => {
   it("só 1 usa o singular", () => {
      expect(plural(1, REGISTRO)).toBe("registro");
   });

   it("0 e os demais usam o plural", () => {
      expect(plural(0, REGISTRO)).toBe("registros");
      expect(plural(2, REGISTRO)).toBe("registros");
      expect(plural(10, REGISTRO)).toBe("registros");
   });
});

describe("contar", () => {
   it("antepõe o número ao termo concordante", () => {
      expect(contar(0, REGISTRO)).toBe("0 registros");
      expect(contar(1, REGISTRO)).toBe("1 registro");
      expect(contar(3, REGISTRO)).toBe("3 registros");
   });
});
