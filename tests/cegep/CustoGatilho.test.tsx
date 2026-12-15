// @vitest-environment jsdom

import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type {
   MissaoCustosComValores,
   MissaoCustosInvalido,
} from "services/routes/cegep/missoes";
import { CustoGatilho } from "@/app/(home)/cegep/missoes/components/custos/CustoGatilho";
import { textoSituacaoCusto } from "@/app/(home)/cegep/components/SituacaoCustoAviso";

/** `realCurrency` usa espaço não separável depois de "R$". */
const NBSP = " ";
const rs = (s: string) => s.replace(/R\$ /g, `R$${NBSP}`);
/** O compacto também prende o "mil" ao número. */
const compacto = (s: string) => s.replaceAll(" ", NBSP);

const COM_VALORES: MissaoCustosComValores = {
   situacao: "ok",
   calculado_em: "2026-11-30T18:02:00Z",
   versao_formula: 2,
   congelada: false,
   legado: false,
   total: 13354.4,
   por_situacao: [{ sit: "c", qtd: 1, total: 13354.4, acrescimo: 0 }],
   militares: [],
   pernoites: [
      {
         id: 1,
         cidade: { nome: "Recife", uf: "PE" },
         data_ini: "2026-11-13",
         data_fim: "2026-11-20",
         grupo_cid: 1,
         acrescimo: 0,
         total: 13354.4,
         combinacoes: [],
      },
   ],
};

const SEM_PERNOITES: MissaoCustosComValores = {
   ...COM_VALORES,
   total: 0,
   por_situacao: [],
   pernoites: [],
};

const INVALIDO: MissaoCustosInvalido = {
   situacao: "estrutura_invalida",
   calculado_em: null,
   versao_formula: null,
   congelada: false,
   legado: false,
   total: null,
   por_situacao: [],
   militares: [],
   pernoites: [],
};

const DADOS_ALTERADOS = textoSituacaoCusto("dados_alterados");
const FORMULA_ANTERIOR = textoSituacaoCusto("formula_anterior");
const INVALIDO_TEXTO = textoSituacaoCusto("estrutura_invalida");

afterEach(cleanup);

describe("CustoGatilho", () => {
   it("ok: valor compacto visível, cheio no nome e no title", () => {
      render(<CustoGatilho custos={COM_VALORES} />);
      const botao = screen.getByRole("button");
      expect(botao.getAttribute("aria-label")).toBe(
         rs("Custo da missão: R$ 13.354,40")
      );
      expect(botao.getAttribute("title")).toBe(rs("R$ 13.354,40"));
      expect(botao.textContent).toBe(compacto("R$ 13,4 mil"));
   });

   it.each([
      ["dados_alterados", DADOS_ALTERADOS],
      ["formula_anterior", FORMULA_ANTERIOR],
   ] as const)("%s: mantém o valor e soma a situação", (situacao, texto) => {
      render(<CustoGatilho custos={{ ...COM_VALORES, situacao }} />);
      const botao = screen.getByRole("button");
      expect(botao.getAttribute("aria-label")).toBe(
         rs(`Custo da missão: R$ 13.354,40. ${texto}`)
      );
      expect(botao.getAttribute("title")).toBe(rs(`R$ 13.354,40 — ${texto}`));
      expect(botao.textContent).toBe(compacto("R$ 13,4 mil"));
   });

   it("inválido: nenhum valor, só 'Custo indisponível'", () => {
      render(<CustoGatilho custos={INVALIDO} />);
      const botao = screen.getByRole("button");
      expect(botao.getAttribute("aria-label")).toBe(
         `Custo da missão: indisponível. ${INVALIDO_TEXTO}`
      );
      expect(botao.textContent).toBe("Custo indisponível");
      expect(botao.textContent).not.toMatch(/R\$/);
      expect(botao.getAttribute("title")).not.toMatch(/R\$/);
   });

   it("sem pernoites: R$ 0,00 normal", () => {
      render(<CustoGatilho custos={SEM_PERNOITES} />);
      const botao = screen.getByRole("button");
      expect(botao.getAttribute("aria-label")).toBe(
         rs("Custo da missão: R$ 0,00")
      );
      expect(botao.textContent).toBe(rs("R$ 0,00"));
   });

   it("o valor só aparece a partir de sm; no celular fica o ícone", () => {
      const { container } = render(<CustoGatilho custos={COM_VALORES} />);
      // O normalizador padrão do getByText troca o NBSP por espaço comum.
      const valor = screen.getByText("R$ 13,4 mil");
      expect(valor.className).toContain("hidden");
      expect(valor.className).toContain("sm:inline");
      // Selo + ícone de moeda: só o da moeda some a partir de sm.
      const icones = [...container.querySelectorAll("svg")];
      expect(icones).toHaveLength(2);
      const soCelular = icones.filter((i) =>
         i.getAttribute("class")?.includes("sm:hidden")
      );
      expect(soCelular).toHaveLength(1);
   });

   it("atualizando esmaece o botão e não o desabilita", () => {
      const onClick = vi.fn();
      const { rerender } = render(
         <CustoGatilho custos={COM_VALORES} onClick={onClick} />
      );
      const botao = screen.getByRole("button");
      expect(botao.className).not.toContain("opacity-50");
      rerender(
         <CustoGatilho custos={COM_VALORES} onClick={onClick} atualizando />
      );
      expect(botao.className).toContain("opacity-50");
      expect(botao.hasAttribute("disabled")).toBe(false);
      fireEvent.click(botao);
      expect(onClick).toHaveBeenCalledOnce();
   });

   it("repassa ref e props extras ao botão", () => {
      const ref = createRef<HTMLButtonElement>();
      const onClick = vi.fn();
      render(
         <CustoGatilho
            ref={ref}
            custos={COM_VALORES}
            aria-expanded={true}
            aria-haspopup="dialog"
            onClick={onClick}
            className="extra"
         />
      );
      const botao = screen.getByRole("button");
      expect(ref.current).toBe(botao);
      expect(botao.getAttribute("aria-expanded")).toBe("true");
      expect(botao.getAttribute("aria-haspopup")).toBe("dialog");
      expect(botao.getAttribute("type")).toBe("button");
      expect(botao.className).toContain("extra");
      expect(botao.className).toContain("min-h-[24px]");
      fireEvent.click(botao);
      expect(onClick).toHaveBeenCalledOnce();
   });
});
