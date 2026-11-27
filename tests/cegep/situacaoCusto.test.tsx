// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import {
   SituacaoCustoAviso,
   textoSituacaoCusto,
} from "@/app/(home)/cegep/components/SituacaoCustoAviso";

const TEXTOS = {
   formula_anterior:
      "Calculado com fórmula anterior; será atualizado na próxima reconciliação",
   dados_alterados: "Dados da missão mudaram após o cálculo",
   estrutura_invalida: "Cache de custo inválido; acione o suporte",
} as const;

afterEach(cleanup);

describe("SituacaoCustoAviso", () => {
   it.each(Object.entries(TEXTOS))("faixa mostra o texto de %s", (s, texto) => {
      render(
         <SituacaoCustoAviso
            situacao={s as keyof typeof TEXTOS}
            variant="faixa"
         />
      );
      expect(screen.getByText(texto)).toBeTruthy();
   });

   it.each(Object.entries(TEXTOS))(
      "ícone expõe o texto de %s no title e no leitor de tela",
      (s, texto) => {
         const { container } = render(
            <SituacaoCustoAviso
               situacao={s as keyof typeof TEXTOS}
               variant="icone"
            />
         );
         expect(container.querySelector(`[title="${texto}"]`)).not.toBeNull();
         expect(screen.getByText(texto)).toBeTruthy();
      }
   );

   it.each(["faixa", "icone"] as const)(
      "não renderiza nada para ok (%s)",
      (variant) => {
         const { container } = render(
            <SituacaoCustoAviso situacao="ok" variant={variant} />
         );
         expect(container.innerHTML).toBe("");
      }
   );

   it("não renderiza nada sem situação", () => {
      const { container } = render(<SituacaoCustoAviso situacao={undefined} />);
      expect(container.innerHTML).toBe("");
   });
});

describe("textoSituacaoCusto", () => {
   it("mapeia as três situações e devolve null para ok", () => {
      expect(textoSituacaoCusto("formula_anterior")).toBe(
         TEXTOS.formula_anterior
      );
      expect(textoSituacaoCusto("dados_alterados")).toBe(
         TEXTOS.dados_alterados
      );
      expect(textoSituacaoCusto("estrutura_invalida")).toBe(
         TEXTOS.estrutura_invalida
      );
      expect(textoSituacaoCusto("ok")).toBeNull();
      expect(textoSituacaoCusto(undefined)).toBeNull();
   });
});
