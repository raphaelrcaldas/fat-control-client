// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";
import { BuscaTripulante } from "@/app/(home)/estatistica/tripulante/components/BuscaTripulante";

const { useSearch } = vi.hoisted(() => ({ useSearch: vi.fn() }));
vi.mock("@/hooks/queries/useTrips", () => ({
   useTrips: useSearch,
}));
vi.mock("@/hooks/useDebouncedValue", () => ({
   default: (value: string) => value,
}));

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

const activeTrip = {
   id: 7,
   trig: "FUL",
   active: true,
   user: {
      active: true,
      posto: { short: "2º Sgt" },
      nome_guerra: "fulano",
      nome_completo: "Fulano da Silva",
   },
};
const inactiveTrip = {
   ...activeTrip,
   id: 9,
   trig: "OUT",
   active: false,
   user: {
      ...activeTrip.user,
      nome_guerra: "Outro",
      nome_completo: "Outro da Silva",
   },
};

const userInactiveTrip = {
   ...activeTrip,
   id: 11,
   trig: "USR",
   active: true,
   user: {
      ...activeTrip.user,
      active: false,
      nome_guerra: "Desligado",
      nome_completo: "Desligado da Silva",
   },
};

const resposta = (items: object[], extra = {}) => ({
   data: { items },
   isFetching: false,
   isError: false,
   isPlaceholderData: false,
   errorUpdateCount: 0,
   refetch: vi.fn(),
   ...extra,
});

const onChange = vi.fn();
const tela = (value: Parameters<typeof BuscaTripulante>[0]["value"] = null) => (
   <BuscaTripulante
      value={value}
      tripId={value?.id ?? null}
      onChange={onChange}
   />
);
const campo = () =>
   screen.getByRole<HTMLInputElement>("combobox", {
      name: "Buscar tripulante",
   });
// Sem `inputType`, o Base UI trata como preenchimento automático.
const digitar = (value: string) => {
   fireEvent.focus(campo());
   fireEvent.mouseDown(campo());
   fireEvent.click(campo());
   fireEvent.input(campo(), { target: { value }, inputType: "insertText" });
};
const opcoes = () => screen.queryAllByRole("option");
const opcao = (name: RegExp) => screen.getByRole("option", { name });

describe("busca do relatório do tripulante", () => {
   it("apresenta a identidade militar e indica o já selecionado", () => {
      useSearch.mockReturnValue(resposta([activeTrip, inactiveTrip]));
      render(
         tela({
            id: 7,
            p_g: "2º sgt",
            nome_guerra: "fulano de tal",
            nome_completo: null,
            trig: "ful",
         })
      );
      expect(campo().value).toBe("2º SGT Fulano De Tal");
      digitar("ful");
      const atual = opcao(/FUL/);
      expect(atual.textContent).toContain("2º Sgt fulano");
      expect(atual.textContent).toContain("Fulano da Silva");
      expect(within(atual).getByTitle("Fulano da Silva").className).toContain(
         "truncate"
      );
      expect(atual.getAttribute("aria-selected")).toBe("true");
      expect(opcao(/OUT/).getAttribute("aria-selected")).toBe("false");
   });

   it("acompanha o valor de fora, inclusive sem ninguém", () => {
      useSearch.mockReturnValue(resposta([]));
      const de = (id: number, nome_guerra: string) => ({
         id,
         p_g: "cp",
         nome_guerra,
         nome_completo: null,
         trig: "abc",
      });
      const { rerender } = render(tela(de(7, "tessele")));
      expect(campo().value).toBe("CP Tessele");
      rerender(tela(de(9, "outro")));
      expect(campo().value).toBe("CP Outro");
      rerender(tela(null));
      expect(campo().value).toBe("");
   });

   it("separa Ativos e Inativos sem reordenar", () => {
      const senior = {
         ...activeTrip,
         id: 12,
         trig: "ANT",
         user: { ...activeTrip.user, nome_guerra: "Antigo" },
      };
      useSearch.mockReturnValue(
         resposta([senior, activeTrip, inactiveTrip, userInactiveTrip])
      );
      render(tela());
      digitar("silva");
      const grupos = screen.getAllByRole("group");
      expect(
         grupos.map((g) => [
            g.textContent?.match(/^(Ativos|Inativos)/)?.[0],
            within(g)
               .getAllByRole("option")
               .map((o) => o.textContent?.match(/ANT|FUL|OUT|USR/)?.[0]),
         ])
      ).toEqual([
         ["Ativos", ["ANT", "FUL"]],
         ["Inativos", ["OUT", "USR"]],
      ]);
   });

   it("busca sem filtro de situação e permite escolher inativo", () => {
      useSearch.mockReturnValue(resposta([activeTrip, inactiveTrip]));
      render(tela());
      digitar("silva");
      expect(useSearch).toHaveBeenLastCalledWith(
         { search: "silva", page: 1, per_page: 100, include_inactive: true },
         true
      );
      fireEvent.click(opcao(/OUT/));
      expect(onChange).toHaveBeenCalledWith({
         id: 9,
         trig: "OUT",
         p_g: "2º Sgt",
         nome_guerra: "Outro",
         nome_completo: "Outro da Silva",
         ativo: false,
      });
   });

   it("abaixo de dois caracteres não consulta", () => {
      useSearch.mockReturnValue(resposta([activeTrip]));
      render(tela());
      digitar("f");
      expect(useSearch.mock.calls.every(([, habilitado]) => !habilitado)).toBe(
         true
      );
      expect(opcoes()).toHaveLength(0);
      expect(screen.getByText(/Digite ao menos dois caracteres/)).toBeTruthy();
   });

   it("avisa quando nada é encontrado", () => {
      useSearch.mockReturnValue(resposta([]));
      render(tela());
      digitar("xx");
      expect(screen.getByText(/Nenhum tripulante encontrado/)).toBeTruthy();
   });

   it("mantém a seleção indisponível durante a busca de outro termo", () => {
      useSearch.mockReturnValue(
         resposta([activeTrip], { isFetching: true, isPlaceholderData: true })
      );
      render(tela());
      digitar("ful");
      expect(opcao(/FUL/).getAttribute("aria-disabled")).toBe("true");
      fireEvent.click(opcao(/FUL/));
      expect(onChange).not.toHaveBeenCalled();
   });

   it("nova tentativa depois do erro não mostra a lista do outro termo", () => {
      useSearch.mockReturnValue(
         resposta([activeTrip], {
            isFetching: true,
            isPlaceholderData: true,
            errorUpdateCount: 1,
         })
      );
      render(tela());
      digitar("ful");
      expect(opcoes()).toHaveLength(0);
      expect(screen.getByText("Procurando…")).toBeTruthy();
   });

   it("a falha da busca aparece no lugar da lista", () => {
      useSearch.mockReturnValue(
         resposta([], { isError: true, errorUpdateCount: 1 })
      );
      render(tela());
      digitar("ful");
      expect(opcoes()).toHaveLength(0);
      expect(
         screen.getByText("Não foi possível buscar os tripulantes")
      ).toBeTruthy();
   });
});
