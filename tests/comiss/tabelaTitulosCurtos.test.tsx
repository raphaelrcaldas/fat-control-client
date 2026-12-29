// @vitest-environment jsdom

import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import {
   ModuloComiss,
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
   render(<ModuloComiss modulo={false} />);
   const [visivel, lido] = screen.getByTitle("Sem módulo").children;
   expect(visivel.getAttribute("aria-hidden")).toBe("true");
   expect(visivel.textContent).toBe("Não");
   expect(lido.textContent).toBe("Sem módulo");
});

it("módulo por extenso diz na leitura se tem", () => {
   render(<ModuloComiss porExtenso modulo />);
   const [visivel, lido] = screen.getByTitle("Com módulo").children;
   expect(visivel.textContent).toBe("Módulo");
   expect(lido.textContent).toBe("Com módulo");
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
