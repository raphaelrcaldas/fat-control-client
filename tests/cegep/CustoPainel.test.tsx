// @vitest-environment jsdom

import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";
import type {
   CustoCombinacaoPernoiteOut,
   CustoMilitarOut,
   CustoParcelaOut,
   CustoPernoiteResumoOut,
   MissaoCustos,
   MissaoCustosComValores,
   MissaoCustosInvalido,
   SitMissao,
} from "services/routes/cegep/missoes";
import { CustoPainel } from "@/app/(home)/cegep/missoes/components/custos/CustoPainel";
import { TEXTOS_CUSTO } from "@/app/(home)/cegep/missoes/components/custos/custosMissao";
import { textoSituacaoCusto } from "@/app/(home)/cegep/components/SituacaoCustoAviso";

/** `realCurrency` usa espaço não separável depois de "R$". */
const rs = (s: string) => s.replace(/R\$ /g, "R$ ");

// ============ Fixture (nomes fictícios) ============
// Recife 13–20/11 e Florianópolis 21–22/11 (meia diária no regresso);
// 2 × 2S comissionados com acréscimo da missão e 1 × 1S em grat rep.

const ALVES = 11;
const BRITO = 12;
const CUNHA = 13;

function militar(
   user_id: number,
   p_g: string,
   nome_guerra: string,
   sit: SitMissao,
   total: number,
   acrescimo_missao: number
): CustoMilitarOut {
   return {
      user_id,
      p_g,
      nome_guerra,
      sit,
      chave: `${p_g}|${sit}`,
      situacao: "ok",
      total,
      dias: 10,
      diarias: 0,
      acrescimo_missao,
   };
}

function parcela(
   tipo: CustoParcelaOut["tipo"],
   qtd: number,
   valor_unit: number,
   total: number,
   data_ini: string | null,
   data_fim: string | null
): CustoParcelaOut {
   return {
      tipo,
      qtd,
      valor_unit,
      total,
      data_ini,
      data_fim,
      ref: null,
   };
}

function comb(
   p_g: string,
   sit: SitMissao,
   qtd: number,
   subtotal: number,
   dia_ini: string | null,
   dia_fim: string | null,
   parcelas: CustoParcelaOut[]
): CustoCombinacaoPernoiteOut {
   return {
      chave: `${p_g}|${sit}`,
      p_g,
      sit,
      qtd,
      subtotal,
      total: subtotal * qtd,
      dias: 0,
      diarias: 0,
      dia_ini,
      dia_fim,
      parcelas,
   };
}

const RECIFE: CustoPernoiteResumoOut = {
   id: 101,
   cidade: { nome: "Recife", uf: "PE" },
   data_ini: "2026-11-13",
   data_fim: "2026-11-20",
   grupo_cid: 2,
   acrescimo: 0,
   total: 6278.08,
   combinacoes: [
      comb("1s", "g", 1, 958.08, "2026-11-13", "2026-11-20", [
         parcela("gratificacao", 8, 119.76, 958.08, "2026-11-13", "2026-11-20"),
      ]),
      comb("2s", "c", 2, 2660, "2026-11-13", "2026-11-19", [
         parcela("diaria", 7, 380, 2660, "2026-11-13", "2026-11-19"),
      ]),
   ],
};

const FLORIANOPOLIS: CustoPernoiteResumoOut = {
   id: 103,
   cidade: { nome: "Florianópolis", uf: "SC" },
   data_ini: "2026-11-21",
   data_fim: "2026-11-22",
   grupo_cid: 2,
   acrescimo: 0,
   total: 1259.52,
   combinacoes: [
      comb("1s", "g", 1, 119.52, "2026-11-22", "2026-11-22", [
         parcela("gratificacao", 1, 119.52, 119.52, "2026-11-22", "2026-11-22"),
      ]),
      comb("2s", "c", 2, 570, "2026-11-20", "2026-11-22", [
         parcela("diaria", 1, 380, 380, "2026-11-20", "2026-11-21"),
         parcela("meia_diaria", 1, 190, 190, "2026-11-22", "2026-11-22"),
      ]),
   ],
};

const COM_VALORES: MissaoCustosComValores = {
   situacao: "ok",
   calculado_em: "2026-11-30T18:02:00Z",
   versao_formula: 2,
   congelada: false,
   legado: false,
   total: 7727.6,
   por_situacao: [
      { sit: "c", qtd: 2, total: 6650, acrescimo: 190 },
      { sit: "g", qtd: 1, total: 1077.6, acrescimo: 0 },
   ],
   militares: [
      militar(ALVES, "1s", "alves", "g", 1077.6, 0),
      militar(BRITO, "2s", "brito", "c", 3325, 95),
      militar(CUNHA, "2s", "cunha", "c", 3325, 95),
   ],
   pernoites: [RECIFE, FLORIANOPOLIS],
};

const LEGADO: MissaoCustosComValores = {
   situacao: "formula_anterior",
   calculado_em: null,
   versao_formula: 1,
   congelada: false,
   legado: true,
   total: 250,
   por_situacao: [{ sit: "g", qtd: 1, total: 250, acrescimo: 0 }],
   militares: [militar(ALVES, "1s", "alves", "g", 250, 0)],
   pernoites: [
      {
         id: 201,
         cidade: { nome: "Recife", uf: "PE" },
         data_ini: "2026-03-08",
         data_fim: "2026-03-10",
         grupo_cid: 2,
         acrescimo: 0,
         total: 250,
         combinacoes: [comb("1s", "g", 1, 250, null, null, [])],
      },
   ],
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

const SEM_PERNOITES: MissaoCustosComValores = {
   ...COM_VALORES,
   total: 0,
   por_situacao: [{ sit: "c", qtd: 1, total: 0, acrescimo: 0 }],
   militares: [militar(BRITO, "2s", "brito", "c", 0, 0)],
   pernoites: [],
};

const PERNOITES_MISSAO = [
   {
      id: 101,
      data_ini: "2026-11-13",
      data_fim: "2026-11-20",
      cidade_id: 1,
   },
   {
      id: 103,
      data_ini: "2026-11-21",
      data_fim: "2026-11-22",
      cidade_id: 2,
   },
];

// ============ Harness ============

function Harness({
   custos,
   inicial = null,
   open = true,
   onSelecionar,
}: {
   custos: MissaoCustos;
   inicial?: number | null;
   open?: boolean;
   onSelecionar?: (userId: number | null) => void;
}) {
   const [militarId, setMilitarId] = useState<number | null>(inicial);
   return (
      <CustoPainel
         open={open}
         onClose={vi.fn()}
         custos={custos}
         militarId={militarId}
         onSelecionar={(id) => {
            onSelecionar?.(id);
            setMilitarId(id);
         }}
         pernoitesMissao={PERNOITES_MISSAO}
      />
   );
}

const painel = () => screen.getByTestId("flowbite-drawer");
const corpo = () => screen.getByTestId("custo-painel-corpo");
const titulo = () => screen.getByRole("heading", { level: 2 });

afterEach(cleanup);

describe("CustoPainel", () => {
   it("lista 'Todos': total, grupos por situação, pernoites e acréscimos", () => {
      render(<Harness custos={COM_VALORES} />);
      expect(titulo().textContent).toBe(TEXTOS_CUSTO.memoriaCalculo);
      expect(painel().getAttribute("aria-label")).toBe(
         TEXTOS_CUSTO.memoriaCalculo
      );
      // Sem `DrawerHeader`, o id descrito pelo Drawer não existiria.
      expect(painel().hasAttribute("aria-describedby")).toBe(false);
      const c = within(corpo());
      expect(c.getByText(TEXTOS_CUSTO.totalMissao)).toBeTruthy();
      expect(c.getByText(rs("R$ 7.727,60"))).toBeTruthy();
      expect(c.getByText(rs("Comissionado · 2 · R$ 6.650,00"))).toBeTruthy();
      expect(c.getByText(TEXTOS_CUSTO.ressalvaComissionado)).toBeTruthy();
      expect(
         c.getAllByRole("button", { name: /brito|cunha|alves/i })
      ).toHaveLength(3);
      // Por pernoite: cidade, período, combinação e parcela.
      expect(c.getByText("Recife, PE")).toBeTruthy();
      expect(c.getByText("13/11 a 20/11")).toBeTruthy();
      expect(c.getAllByText("2 × 2S · Comissionado")).toHaveLength(2);
      // Combinação com mais de um militar: o valor de cada um junto dos dias
      // (o da linha é o do grupo). Com um só, só os dias.
      expect(
         c.getByText(rs("dias 13/11 a 19/11 · R$ 2.660,00 cada"))
      ).toBeTruthy();
      expect(
         c.getByText(rs("dias 20/11 a 22/11 · R$ 570,00 cada"))
      ).toBeTruthy();
      expect(c.getByText("dias 13/11 a 20/11")).toBeTruthy();
      expect(corpo().textContent).not.toContain(rs("R$ 958,08 cada"));
      expect(c.getByText(rs("7 diárias × R$ 380,00"))).toBeTruthy();
      expect(c.getByText(rs("R$ 5.320,00"))).toBeTruthy();
      // Acréscimo da missão: uma linha por grupo, sem somar.
      expect(
         c.getByText(`${TEXTOS_CUSTO.acrescimoDeslocamento} · Comissionado`)
      ).toBeTruthy();
      // R$ 190,00 aparece no acréscimo e na meia diária de Florianópolis.
      expect(c.getAllByText(rs("R$ 190,00"))).toHaveLength(2);
   });

   it("abre focado no botão de fechar", () => {
      render(<Harness custos={COM_VALORES} />);
      expect(document.activeElement).toBe(
         screen.getByRole("button", { name: /fechar/i })
      );
   });

   it("clique no militar abre o detalhe com parcelas; '‹ Todos' volta", () => {
      const onSelecionar = vi.fn();
      render(<Harness custos={COM_VALORES} onSelecionar={onSelecionar} />);
      fireEvent.click(screen.getByRole("button", { name: /brito/i }));
      expect(onSelecionar).toHaveBeenCalledWith(BRITO);

      // Título visível curto; o nome do dialog diz de quem é.
      expect(titulo().textContent).toBe(TEXTOS_CUSTO.memoriaCalculo);
      expect(painel().getAttribute("aria-label")).toBe(
         "Memória de cálculo de 2S BRITO"
      );
      expect(document.activeElement).toBe(titulo());
      const c = within(corpo());
      expect(c.getByText(rs("R$ 3.325,00"))).toBeTruthy();
      expect(c.getByText("Comissionado")).toBeTruthy();
      expect(c.getByText(TEXTOS_CUSTO.ressalvaComissionado)).toBeTruthy();
      // Uma faixa de dias por pernoite: a dos dias contados.
      expect(c.getByText("dias 13/11 a 19/11")).toBeTruthy();
      expect(c.getByText("dias 20/11 a 22/11")).toBeTruthy();
      expect(c.getByText(rs("1 meia diária × R$ 190,00"))).toBeTruthy();
      expect(c.getByText("22/11")).toBeTruthy();
      expect(c.getByText(rs("R$ 570,00"))).toBeTruthy();
      expect(c.getByText(TEXTOS_CUSTO.acrescimoDeslocamento)).toBeTruthy();
      expect(c.getByText(rs("R$ 95,00"))).toBeTruthy();
      // Só o militar: nada do grat rep.
      expect(c.queryByText(/gratificação/)).toBeNull();

      fireEvent.click(screen.getByRole("button", { name: TEXTOS_CUSTO.todos }));
      expect(onSelecionar).toHaveBeenLastCalledWith(null);
      expect(painel().getAttribute("aria-label")).toBe(
         TEXTOS_CUSTO.memoriaCalculo
      );
      expect(
         screen.queryByRole("button", { name: TEXTOS_CUSTO.todos })
      ).toBeNull();
   });

   it("detalhe: a data da parcela só aparece quando difere dos dias contados", () => {
      render(<Harness custos={COM_VALORES} inicial={BRITO} />);
      const c = within(corpo());
      // Recife: a diária cobre os dias contados → a faixa não se repete.
      expect(c.getByText("dias 13/11 a 19/11")).toBeTruthy();
      expect(c.queryByText("13/11 a 19/11")).toBeNull();
      // Florianópolis: duas parcelas em faixas diferentes → cada uma mostra.
      const data = c.getByText("20/11 a 21/11");
      expect(data.className).toContain("text-xs");
      expect(data.className).toContain("text-slate-500");
      expect(c.getByText("22/11")).toBeTruthy();
   });

   it("ao trocar entre lista e detalhe, a rolagem volta ao topo", () => {
      render(<Harness custos={COM_VALORES} />);
      let rolagem = 300;
      Object.defineProperty(corpo(), "scrollTop", {
         configurable: true,
         get: () => rolagem,
         set: (v: number) => {
            rolagem = v;
         },
      });
      fireEvent.click(screen.getByRole("button", { name: /cunha/i }));
      expect(rolagem).toBe(0);
      rolagem = 250;
      fireEvent.click(screen.getByRole("button", { name: TEXTOS_CUSTO.todos }));
      expect(rolagem).toBe(0);
   });

   it("militarId fora do cache cai na lista 'Todos'", () => {
      render(<Harness custos={COM_VALORES} inicial={999} />);
      expect(titulo().textContent).toBe(TEXTOS_CUSTO.memoriaCalculo);
      expect(
         screen.queryByRole("button", { name: TEXTOS_CUSTO.todos })
      ).toBeNull();
   });

   it("legado: total aparece e o detalhe troca as parcelas pelo aviso", () => {
      render(<Harness custos={LEGADO} inicial={ALVES} />);
      const c = within(corpo());
      expect(c.getAllByText(rs("R$ 250,00")).length).toBeGreaterThan(0);
      expect(c.getByText(TEXTOS_CUSTO.semDetalhe)).toBeTruthy();
      expect(c.queryByText(/×/)).toBeNull();
      // Sem dias contados, fica o período do pernoite.
      expect(c.getByText("08/03 a 10/03")).toBeTruthy();
      // O aviso de situação não esconde os valores.
      expect(
         c.getByText(textoSituacaoCusto("formula_anterior") ?? "")
      ).toBeTruthy();
   });

   it("inválido: só 'Custo indisponível', o aviso e nenhum valor", () => {
      render(<Harness custos={INVALIDO} inicial={BRITO} />);
      const c = within(corpo());
      expect(c.getByText(TEXTOS_CUSTO.indisponivel)).toBeTruthy();
      expect(
         c.getByText(textoSituacaoCusto("estrutura_invalida") ?? "")
      ).toBeTruthy();
      expect(c.getByText(TEXTOS_CUSTO.semValores)).toBeTruthy();
      expect(corpo().textContent).not.toMatch(/R\$/);
      expect(
         screen.queryByRole("button", { name: TEXTOS_CUSTO.todos })
      ).toBeNull();
   });

   it("sem pernoites: só a frase, sem lista de militares", () => {
      render(<Harness custos={SEM_PERNOITES} />);
      const c = within(corpo());
      expect(c.getByText(TEXTOS_CUSTO.semPernoites)).toBeTruthy();
      expect(c.queryByRole("button")).toBeNull();
      expect(corpo().textContent).not.toMatch(/R\$/);
   });

   it("fechado fica inerte e fora da árvore de acessibilidade", () => {
      const { rerender } = render(
         <Harness custos={COM_VALORES} open={false} />
      );
      expect(painel().hasAttribute("inert")).toBe(true);
      expect(painel().getAttribute("aria-hidden")).toBe("true");
      rerender(<Harness custos={COM_VALORES} open />);
      expect(painel().hasAttribute("inert")).toBe(false);
      expect(painel().getAttribute("aria-hidden")).toBe("false");
   });

   it("não usa 'pago'/'pagamento' na lista nem no detalhe", () => {
      render(<Harness custos={COM_VALORES} />);
      expect(painel().textContent).not.toMatch(/\bpag(o|a|amento)s?\b/i);
      fireEvent.click(screen.getByRole("button", { name: /brito/i }));
      expect(painel().textContent).not.toMatch(/\bpag(o|a|amento)s?\b/i);
   });
});
