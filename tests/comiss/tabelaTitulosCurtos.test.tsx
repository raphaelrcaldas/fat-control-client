// @vitest-environment jsdom

import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import {
   ModuloComissChip,
   TipoComissChip,
} from "@/app/(home)/cegep/comiss/components/comissChips";
import { MultiSelect } from "@/components/MultiSelect";

afterEach(cleanup);

it("tipo só com ícone continua com nome", () => {
   render(
      <>
         <TipoComissChip icone periodo />
         <TipoComissChip icone periodo={false} />
      </>
   );
   expect(screen.getByTitle("Período").textContent).toBe("Período");
   expect(screen.getByTitle("Comparativo").textContent).toBe("Comparativo");
});

it("módulo curto mantém a palavra inteira para a tela grande", () => {
   render(<ModuloComissChip curto modulo={false} />);
   expect(screen.getByLabelText("Sem módulo").textContent).toBe("Não");
});

it("seletor resumido mostra o rótulo e a contagem", () => {
   const options = ["a", "b"].map((v) => ({ value: v, label: v }));
   render(
      <MultiSelect
         resumido
         placeholder="P/G"
         options={options}
         selected={["a", "b"]}
         onChange={() => {}}
      />
   );
   expect(screen.getByRole("button").textContent).toBe("P/G2");
});
