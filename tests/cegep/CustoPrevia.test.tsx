// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type {
   CustoMilitarOut,
   CustoPernoiteResumoOut,
   MissaoCustosComValores,
   MissaoCustosInvalido,
   SitMissao,
} from "services/routes/cegep/missoes";
import { CustoPrevia } from "@/app/(home)/cegep/missoes/components/custos/CustoPrevia";
import { TEXTOS_CUSTO } from "@/app/(home)/cegep/missoes/components/custos/custosMissao";
import { textoSituacaoCusto } from "@/app/(home)/cegep/components/SituacaoCustoAviso";

afterEach(cleanup);

/** `realCurrency` usa espaço não separável depois de "R$". */
const rs = (s: string) => s.replace(/R\$ /g, "R$ ");

/**
 * Cópias do texto expostas ao leitor de tela: o `sr-only` do ícone de
 * `SituacaoCustoAviso` fica sob `aria-hidden`, para a frase visível ao lado
 * não ser lida duas vezes.
 */
const legiveis = (texto: string) =>
   screen.getAllByText(texto).filter((n) => !n.closest('[aria-hidden="true"]'));

function militar(
   user_id: number,
   p_g: string,
   nome_guerra: string,
   sit: SitMissao,
   total: number
): CustoMilitarOut {
   return {
      user_id,
      p_g,
      nome_guerra,
      sit,
      chave: `${p_g}|${sit}`,
      situacao: "ok",
      total,
      dias: 8,
      diarias: 7,
      acrescimo_missao: 0,
   };
}

const PERNOITE: CustoPernoiteResumoOut = {
   id: 1,
   cidade: { nome: "Recife", uf: "PE" },
   data_ini: "2026-11-13",
   data_fim: "2026-11-20",
   grupo_cid: 2,
   acrescimo: 0,
   total: 13354.4,
   combinacoes: [],
};

function custosOk(
   extra: Partial<MissaoCustosComValores> = {}
): MissaoCustosComValores {
   return {
      situacao: "ok",
      calculado_em: "2026-11-30T15:02:00",
      versao_formula: 2,
      congelada: false,
      legado: false,
      total: 13354.4,
      por_situacao: [
         { sit: "c", qtd: 2, total: 7410, acrescimo: 190 },
         { sit: "g", qtd: 1, total: 1197.6, acrescimo: 0 },
      ],
      militares: [
         militar(11, "2s", "brito", "c", 3705),
         militar(12, "2s", "cunha", "c", 3705),
         militar(13, "1s", "alves", "g", 1197.6),
      ],
      pernoites: [PERNOITE],
      ...extra,
   };
}

const INVALIDO: MissaoCustosInvalido = {
   situacao: "estrutura_invalida",
   calculado_em: "2026-11-30T15:02:00",
   versao_formula: 2,
   congelada: false,
   legado: false,
   total: null,
   por_situacao: [],
   militares: [],
   pernoites: [],
};

describe("CustoPrevia", () => {
   it("mostra total, grupos com cabeçalho, ressalva e militares", () => {
      render(<CustoPrevia custos={custosOk()} onAbrirPainel={() => {}} />);

      expect(screen.getByText(TEXTOS_CUSTO.titulo)).toBeTruthy();
      expect(screen.getByText(rs("R$ 13.354,40"))).toBeTruthy();
      expect(screen.getByText(/^Valores apurados em /)).toBeTruthy();
      expect(
         screen.getByText(rs("Comissionado · 2 · R$ 7.410,00"))
      ).toBeTruthy();
      expect(screen.getByText(rs("Grat Rep · 1 · R$ 1.197,60"))).toBeTruthy();
      // Ressalva só no Comissionado, em texto visível.
      expect(
         screen.getAllByText(TEXTOS_CUSTO.ressalvaComissionado)
      ).toHaveLength(1);
      expect(screen.getByRole("button", { name: /BRITO/i })).toBeTruthy();
      expect(screen.getByRole("button", { name: /ALVES/i })).toBeTruthy();
      expect(
         screen.getByRole("button", { name: TEXTOS_CUSTO.memoriaCompleta })
      ).toBeTruthy();
   });

   it("clique no militar abre o painel com o userId dele", () => {
      const onAbrirPainel = vi.fn();
      render(<CustoPrevia custos={custosOk()} onAbrirPainel={onAbrirPainel} />);

      fireEvent.click(screen.getByRole("button", { name: /CUNHA/i }));
      expect(onAbrirPainel).toHaveBeenCalledWith(12);
   });

   it('"Memória completa" abre o painel sem militar', () => {
      const onAbrirPainel = vi.fn();
      render(<CustoPrevia custos={custosOk()} onAbrirPainel={onAbrirPainel} />);

      fireEvent.click(
         screen.getByRole("button", { name: TEXTOS_CUSTO.memoriaCompleta })
      );
      expect(onAbrirPainel).toHaveBeenCalledWith(null);
   });

   it("mostra o aviso de situação sem esconder os valores", () => {
      render(
         <CustoPrevia
            custos={custosOk({ situacao: "dados_alterados" })}
            onAbrirPainel={() => {}}
         />
      );
      const texto = textoSituacaoCusto("dados_alterados") ?? "";
      expect(legiveis(texto)).toHaveLength(1);
      expect(screen.getByText(rs("R$ 13.354,40"))).toBeTruthy();
   });

   it("inválido: só indisponível + aviso, sem valores nem memória", () => {
      const { container } = render(
         <CustoPrevia custos={INVALIDO} onAbrirPainel={() => {}} />
      );

      expect(screen.getByText(TEXTOS_CUSTO.indisponivel)).toBeTruthy();
      expect(
         legiveis(textoSituacaoCusto("estrutura_invalida") ?? "")
      ).toHaveLength(1);
      expect(screen.getByText(TEXTOS_CUSTO.semValores)).toBeTruthy();
      expect(container.textContent).not.toContain("R$");
      expect(screen.queryByRole("button")).toBeNull();
   });

   it("sem pernoites: só a frase, sem lista nem memória", () => {
      const { container } = render(
         <CustoPrevia
            custos={custosOk({
               total: 0,
               pernoites: [],
               por_situacao: [{ sit: "c", qtd: 1, total: 0, acrescimo: 0 }],
               militares: [militar(11, "2s", "brito", "c", 0)],
            })}
            onAbrirPainel={() => {}}
         />
      );

      expect(screen.getByText(TEXTOS_CUSTO.titulo)).toBeTruthy();
      expect(screen.getByText(TEXTOS_CUSTO.semPernoites)).toBeTruthy();
      expect(screen.queryByRole("button")).toBeNull();
      expect(container.textContent).not.toMatch(/brito/i);
   });

   it("grupo: seção nomeada pelo próprio título, que gruda no topo", () => {
      render(<CustoPrevia custos={custosOk()} onAbrirPainel={() => {}} />);
      const titulo = screen.getByRole("heading", {
         level: 3,
         name: /^Comissionado · 2 · R\$/,
      });
      const secao = titulo.closest("section")!;
      expect(secao.getAttribute("aria-labelledby")).toBe(titulo.id);
      expect(secao.hasAttribute("aria-label")).toBe(false);
      expect(titulo.className).toContain("sticky");
      // Marcador da situação redondo (o quadrado é da cidade).
      expect(titulo.querySelector("[aria-hidden]")?.className).toContain(
         "rounded-full"
      );
   });

   it("legado mostra os totais normalmente", () => {
      render(
         <CustoPrevia
            custos={custosOk({ legado: true, calculado_em: null })}
            onAbrirPainel={() => {}}
         />
      );
      expect(screen.getByText(rs("R$ 13.354,40"))).toBeTruthy();
      expect(screen.queryByText(/^Valores apurados em /)).toBeNull();
      expect(
         screen.getByRole("button", { name: TEXTOS_CUSTO.memoriaCompleta })
      ).toBeTruthy();
   });

   it.each([
      ["ok", custosOk()],
      ["inválido", INVALIDO],
      ["sem pernoites", custosOk({ total: 0, pernoites: [] })],
   ] as const)('nunca usa a palavra "pago" (%s)', (_, custos) => {
      const { container } = render(
         <CustoPrevia custos={custos} onAbrirPainel={() => {}} />
      );
      expect(container.textContent).not.toMatch(/\bpag(o|a|amento)/i);
   });
});
