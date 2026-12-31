// @vitest-environment jsdom

import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import type {
   CustoMilitarOut,
   Missao,
   MissaoCustosComValores,
   MissaoCustosInvalido,
   SitMissao,
} from "services/routes/cegep/missoes";

// Fronteiras de rede/contexto do formulário da missão; as seções não
// interessam ao cabeçalho.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/queries/useMissoes", () => ({
   useCreateUpdateMissao: () => ({ mutate: vi.fn(), isPending: false }),
   useDeleteMissao: () => ({ mutate: vi.fn(), isPending: false }),
   usePostosMissao: () => ({ data: undefined }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: ReactNode }) => children,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/EtiquetasSection",
   () => ({ EtiquetasSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/DocumentoSection",
   () => ({ DocumentoSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/DescricaoSection",
   () => ({ DescricaoSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/ClassificacaoSection",
   () => ({
      ClassificacaoSection: () => null,
   })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/PeriodoSection",
   () => ({ PeriodoSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/ObservacoesSection",
   () => ({
      ObservacoesSection: () => null,
   })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/PernoitesSection",
   () => ({ PernoitesSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/MilitaresSection",
   () => ({ MilitaresSection: () => null })
);

const { CustoMissao } =
   await import("@/app/(home)/cegep/missoes/components/custos/CustoMissao");
const { MissionPage } =
   await import("@/app/(home)/cegep/missoes/components/MissionPage");
const { TEXTOS_CUSTO } =
   await import("@/app/(home)/cegep/missoes/components/custos/custosMissao");

/** `realCurrency` usa espaço não separável depois de "R$". */
const rs = (s: string) => s.replace(/R\$ /g, "R$ ");

// ============ Fixture (nomes fictícios) ============

const ALVES = 11;
const BRITO = 12;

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
      diarias: 0,
      acrescimo_missao: 0,
   };
}

const COM_VALORES: MissaoCustosComValores = {
   situacao: "ok",
   calculado_em: "2026-11-30T18:02:00Z",
   versao_formula: 2,
   congelada: false,
   legado: false,
   total: 3618.08,
   por_situacao: [
      { sit: "c", qtd: 1, total: 2660, acrescimo: 0 },
      { sit: "g", qtd: 1, total: 958.08, acrescimo: 0 },
   ],
   militares: [
      militar(ALVES, "1s", "alves", "g", 958.08),
      militar(BRITO, "2s", "brito", "c", 2660),
   ],
   pernoites: [
      {
         id: 101,
         cidade: { nome: "Recife", uf: "PE" },
         data_ini: "2026-11-13",
         data_fim: "2026-11-20",
         grupo_cid: 2,
         acrescimo: 0,
         total: 3618.08,
         combinacoes: [],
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

const PERNOITES = [
   { id: 101, data_ini: "2026-11-13", data_fim: "2026-11-20", cidade_id: 1 },
];

// ============ Ambiente ============

/**
 * `useAbaixoDe` lê `matchMedia`, que o jsdom não implementa. Devolve uma
 * função que troca a largura depois do render, avisando os ouvintes.
 */
function viewport(largura: "desktop" | "celular") {
   let desktop = largura === "desktop";
   const ouvintes = new Set<() => void>();
   window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      get matches() {
         return desktop;
      },
      media: query,
      addEventListener: (_: string, fn: () => void) => ouvintes.add(fn),
      removeEventListener: (_: string, fn: () => void) => ouvintes.delete(fn),
   }));
   return (nova: "desktop" | "celular") => {
      desktop = nova === "desktop";
      act(() => ouvintes.forEach((fn) => fn()));
   };
}

const gatilho = () =>
   screen.getByRole("button", {
      name: new RegExp(`^${TEXTOS_CUSTO.titulo}:`),
   });
const popover = () => screen.queryByTestId("flowbite-popover");
/** O Drawer do painel é o que tem "Memória de cálculo" no nome. */
const painel = () =>
   screen
      .getAllByTestId("flowbite-drawer", { exact: true })
      .find((d) =>
         d.getAttribute("aria-label")?.startsWith(TEXTOS_CUSTO.memoriaCalculo)
      )!;
const folha = () =>
   screen
      .queryAllByTestId("flowbite-drawer")
      .find((d) => d.getAttribute("aria-label") === TEXTOS_CUSTO.titulo);
const painelAberto = () => !painel().hasAttribute("inert");
/** Nome acessível do painel (o título visível é sempre o curto). */
const tituloPainel = () => painel().getAttribute("aria-label");

beforeEach(() => viewport("desktop"));
afterEach(cleanup);

describe("CustoMissao (desktop)", () => {
   it("o gatilho abre a prévia no Popover, com total e militares", () => {
      render(<CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />);
      expect(popover()).toBeNull();
      fireEvent.click(gatilho());
      const p = within(popover()!);
      expect(p.getByText(rs("R$ 3.618,08"))).toBeTruthy();
      expect(p.getByRole("button", { name: /brito/i })).toBeTruthy();
      expect(painelAberto()).toBe(false);
      // No desktop não existe folha de baixo.
      expect(folha()).toBeUndefined();
   });

   it("clicar num militar fecha a prévia e abre o painel no detalhe", async () => {
      render(<CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />);
      fireEvent.click(gatilho());
      fireEvent.click(
         within(popover()!).getByRole("button", { name: /brito/i })
      );
      expect(popover()).toBeNull();
      await waitFor(() => expect(painelAberto()).toBe(true));
      expect(tituloPainel()).toBe("Memória de cálculo de 2S BRITO");
      // O foco fica no painel: o Popover não o rouba de volta ao fechar.
      await waitFor(() =>
         expect(document.activeElement).toBe(
            within(painel()).getByRole("button", { name: /fechar/i })
         )
      );
   });

   it("'Memória completa' abre o painel na lista", async () => {
      render(<CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />);
      fireEvent.click(gatilho());
      fireEvent.click(
         within(popover()!).getByRole("button", {
            name: new RegExp(TEXTOS_CUSTO.memoriaCompleta),
         })
      );
      await waitFor(() => expect(painelAberto()).toBe(true));
      expect(tituloPainel()).toBe(TEXTOS_CUSTO.memoriaCalculo);
      expect(popover()).toBeNull();
   });

   it("fechar o painel volta a 'fechado' e devolve o foco ao gatilho", async () => {
      render(<CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />);
      fireEvent.click(gatilho());
      fireEvent.click(
         within(popover()!).getByRole("button", { name: /brito/i })
      );
      await waitFor(() => expect(painelAberto()).toBe(true));
      fireEvent.click(
         within(painel()).getByRole("button", { name: /fechar/i })
      );
      expect(painelAberto()).toBe(false);
      expect(popover()).toBeNull();
      await waitFor(() => expect(document.activeElement).toBe(gatilho()));
   });

   it("aria-expanded do gatilho acompanha a prévia", () => {
      render(<CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />);
      // Guardado antes: com o Popover modal aberto, o resto da página sai
      // da árvore de acessibilidade e o `getByRole` não o acharia.
      const botao = gatilho();
      expect(botao.getAttribute("aria-expanded")).toBe("false");
      fireEvent.click(botao);
      expect(botao.getAttribute("aria-expanded")).toBe("true");
   });

   it("atualizando esmaece o gatilho sem bloquear o clique", () => {
      const { rerender } = render(
         <CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />
      );
      expect(gatilho().className).not.toContain("opacity-50");
      rerender(
         <CustoMissao
            custos={COM_VALORES}
            pernoitesMissao={PERNOITES}
            atualizando
         />
      );
      expect(gatilho().className).toContain("opacity-50");
      expect(gatilho().hasAttribute("disabled")).toBe(false);
      fireEvent.click(gatilho());
      expect(popover()).not.toBeNull();
   });

   it("desmontar com o painel pendente cancela o timer", () => {
      const limpar = vi.spyOn(window, "clearTimeout");
      const agendar = vi.spyOn(window, "setTimeout");
      const { unmount } = render(
         <CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />
      );
      fireEvent.click(gatilho());
      agendar.mockClear();
      fireEvent.click(
         within(popover()!).getByRole("button", { name: /brito/i })
      );
      const timer = agendar.mock.results.find(
         (_, i) => agendar.mock.calls[i][1] === 0
      )?.value;
      expect(timer).toBeDefined();
      limpar.mockClear();
      unmount();
      expect(limpar).toHaveBeenCalledWith(timer);
      limpar.mockRestore();
      agendar.mockRestore();
   });

   it("a prévia fecha se o breakpoint muda com ela aberta", async () => {
      const mudar = viewport("desktop");
      render(<CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />);
      fireEvent.click(gatilho());
      expect(popover()).not.toBeNull();
      mudar("celular");
      await waitFor(() => expect(folha()).toBeDefined());
      expect(popover()).toBeNull();
      expect(folha()!.hasAttribute("inert")).toBe(true);
      expect(gatilho().getAttribute("aria-expanded")).toBe("false");
   });

   it("inválido: a prévia abre sem valores e sem oferecer o painel", () => {
      render(<CustoMissao custos={INVALIDO} pernoitesMissao={[]} />);
      fireEvent.click(gatilho());
      const p = popover()!;
      expect(within(p).getByText(TEXTOS_CUSTO.indisponivel)).toBeTruthy();
      expect(p.textContent).not.toMatch(/R\$/);
      expect(
         within(p).queryByRole("button", {
            name: new RegExp(TEXTOS_CUSTO.memoriaCompleta),
         })
      ).toBeNull();
   });
});

describe("CustoMissao (celular)", () => {
   beforeEach(() => viewport("celular"));

   it("o gatilho abre a folha de baixo, não o Popover; fechar devolve o foco", async () => {
      render(<CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />);
      await waitFor(() => expect(folha()).toBeDefined());
      expect(folha()!.hasAttribute("inert")).toBe(true);

      fireEvent.click(gatilho());
      expect(popover()).toBeNull();
      expect(folha()!.hasAttribute("inert")).toBe(false);
      // O Popover não abre no celular, mas o gatilho diz que a prévia abriu.
      expect(gatilho().getAttribute("aria-expanded")).toBe("true");
      const fechar = within(folha()!).getByRole("button", { name: /fechar/i });
      expect(document.activeElement).toBe(fechar);

      fireEvent.click(fechar);
      expect(folha()!.hasAttribute("inert")).toBe(true);
      expect(document.activeElement).toBe(gatilho());
      expect(gatilho().getAttribute("aria-expanded")).toBe("false");
   });

   it("a folha fecha se a tela passa a desktop com ela aberta", async () => {
      const mudar = viewport("celular");
      render(<CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />);
      await waitFor(() => expect(folha()).toBeDefined());
      fireEvent.click(gatilho());
      expect(folha()!.hasAttribute("inert")).toBe(false);
      mudar("desktop");
      expect(folha()).toBeUndefined();
      expect(popover()).toBeNull();
      expect(document.activeElement).toBe(gatilho());
   });

   it("militar na folha fecha a folha e abre o painel no detalhe", async () => {
      render(<CustoMissao custos={COM_VALORES} pernoitesMissao={PERNOITES} />);
      await waitFor(() => expect(folha()).toBeDefined());
      fireEvent.click(gatilho());
      fireEvent.click(within(folha()!).getByRole("button", { name: /brito/i }));
      expect(folha()!.hasAttribute("inert")).toBe(true);
      await waitFor(() => expect(painelAberto()).toBe(true));
      expect(tituloPainel()).toBe("Memória de cálculo de 2S BRITO");

      fireEvent.click(
         within(painel()).getByRole("button", { name: /fechar/i })
      );
      expect(painelAberto()).toBe(false);
      expect(document.activeElement).toBe(gatilho());
   });
});

describe("MissionPage: custo no cabeçalho", () => {
   const MISSAO: Missao = {
      id: 759,
      tipo_doc: "om",
      n_doc: "104",
      desc: "Missão de teste",
      afast: "2026-11-13T08:00",
      regres: "2026-11-20T18:00",
      indenizavel: true,
      acrec_desloc: false,
      internacional: false,
      obs: "",
      tipo: "adm",
      pernoites: [],
      users: [],
      etiquetas: [],
      situacao_custo: "ok",
      custos: COM_VALORES,
   };

   it("na visualização mostra o gatilho no lugar do selo", () => {
      render(
         <MissionPage missao={MISSAO} initialEdit={false} onClose={vi.fn()} />
      );
      expect(gatilho()).toBeTruthy();
      expect(screen.queryByTitle("Integridade verificada")).toBeNull();
   });

   it("na edição some o gatilho e volta o selo de hoje", () => {
      render(
         <MissionPage missao={MISSAO} initialEdit={false} onClose={vi.fn()} />
      );
      fireEvent.click(screen.getByRole("button", { name: "Editar" }));
      expect(
         screen.queryByRole("button", {
            name: new RegExp(`^${TEXTOS_CUSTO.titulo}:`),
         })
      ).toBeNull();
      expect(screen.getByTitle("Integridade verificada")).toBeTruthy();
   });

   it("repassa `atualizando` ao gatilho (refetch com a missão em tela)", () => {
      render(
         <MissionPage
            missao={MISSAO}
            initialEdit={false}
            onClose={vi.fn()}
            atualizando
         />
      );
      expect(gatilho().className).toContain("opacity-50");
   });

   it("missão sem `custos` fica com o selo, sem gatilho", () => {
      render(
         <MissionPage
            missao={{ ...MISSAO, custos: null }}
            initialEdit={false}
            onClose={vi.fn()}
         />
      );
      expect(screen.getByTitle("Integridade verificada")).toBeTruthy();
      expect(
         screen.queryByRole("button", {
            name: new RegExp(`^${TEXTOS_CUSTO.titulo}:`),
         })
      ).toBeNull();
   });
});
