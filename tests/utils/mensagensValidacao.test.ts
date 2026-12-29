import { expect, it } from "vitest";
import { translatePydanticMessage } from "utils/apiErrors";

it.each([
   ["Field required", "obrigatório"],
   ["Value should have at least 1 item after validation, not 0", "obrigatório"],
   ["Input should be 0.5, 1, 1.5 or 2", "deve ser 0,5, 1, 1,5 ou 2"],
   ["Input should be greater than or equal to 0", "deve ser ≥ 0"],
   [
      "Value error, Fechamento anterior à abertura",
      "Fechamento anterior à abertura",
   ],
])("%s", (original, traduzida) => {
   expect(translatePydanticMessage(original)).toBe(traduzida);
});
