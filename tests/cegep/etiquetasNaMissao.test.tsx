// @vitest-environment jsdom

/** Etiquetas cadastradas de dentro da missão: permissões e o que a janela muda
 *  no formulário. */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import type { Etiqueta, Missao } from "services/routes/cegep/missoes";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({
   catalogo: [] as Etiqueta[],
   perms: [] as { resource: string; name: string }[],
   gravar: vi.fn(),
   salvarMissao: vi.fn(),
}));
vi.mock("services/routes/cegep/missoes", async (original) => ({
   ...(await original<object>()),
   getEtiquetas: async () => [...api.catalogo],
   createUpdateEtiqueta: async (e: Etiqueta) => {
      api.gravar(e);
      const nova = { ...e, id: e.id ?? 99 };
      api.catalogo = [...api.catalogo.filter((c) => c.id !== nova.id), nova];
      return nova;
   },
   deleteEtiquetaApi: async (id: number) => {
      api.catalogo = api.catalogo.filter((c) => c.id !== id);
   },
}));
vi.mock("@/hooks/queries/useMissoes", async (original) => ({
   ...(await original<object>()),
   useCreateUpdateMissao: () => ({
      mutate: api.salvarMissao,
      isPending: false,
   }),
   useDeleteMissao: () => ({ isPending: false }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ roles: ["x"], perms: api.perms }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn(), remove: vi.fn() }),
}));

import { EtiquetaPicker } from "@/components/etiqueta/EtiquetaPicker";
import { EtiquetasSection } from "@/app/(home)/cegep/missoes/components/sections/EtiquetasSection";
import { useMissionForm } from "@/app/(home)/cegep/missoes/hooks/useMissionForm";

const ALFA = { id: 1, nome: "ALFA", cor: "#aa0000" };
const BRAVO = { id: 2, nome: "BRAVO", cor: "#00aa00" };
// Só o que a validação e o envio leem.
const MISSAO = {
   id: 7,
   tipo_doc: "om",
   n_doc: "1",
   desc: "x",
   tipo: "adm",
   afast: "2026-03-02T08:00:00",
   regres: "2026-03-04T18:00:00",
   indenizavel: true,
   acrec_desloc: false,
   internacional: true,
   obs: "",
   pernoites: [
      {
         data_ini: "2026-03-02",
         data_fim: "2026-03-04",
         cidade_id: 1,
         meia_diaria: false,
         acrec_desloc: false,
         obs: "",
      },
   ],
   users: [{ sit: "d", p_g: "cp", user_id: 1, user: {} }],
   etiquetas: [ALFA],
} as unknown as Missao;

function Tela({ missao = MISSAO }: { missao?: Missao | null }) {
   const form = useMissionForm({
      missao,
      initialEdit: true,
      onClose: () => {},
   });
   return (
      <>
         <EtiquetasSection
            etiquetasMissao={form.etiquetasMissao}
            editMode={form.editMode}
            setEtiquetas={form.setEtiquetasMissao}
            onEditada={form.editarEtiqueta}
            onExcluida={form.excluirEtiqueta}
         />
         <output>{form.isChanged ? "alterada" : "igual"}</output>
         <button onClick={form.handleSave}>Salvar missão</button>
         <button onClick={form.handleCancelEdit}>Cancelar edição</button>
         <ul>
            {form.etiquetasMissao.map((e) => (
               <li key={e.id}>{e.nome}</li>
            ))}
         </ul>
      </>
   );
}
const montar = () =>
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <Tela />
      </QueryClientProvider>
   );
const perms = (...nomes: string[]) =>
   (api.perms = nomes.map((name) => ({ resource: "cegep.missoes", name })));
const chip = (nome: string) =>
   screen.queryByRole("button", { name: nome, pressed: true }) ??
   screen.queryByRole("button", { name: nome, pressed: false });
const gerenciar = async () => {
   fireEvent.click(await screen.findByRole("button", { name: "Gerenciar" }));
   return screen.findByRole("dialog", { name: "Gerenciar etiquetas" });
};
const estado = () => document.querySelector("output")!.textContent;
const enviadas = () => {
   fireEvent.click(screen.getByText("Salvar missão"));
   return api.salvarMissao.mock.lastCall![0].etiquetas;
};
const excluirEtiqueta = async (nome: string) => {
   fireEvent.click(screen.getByLabelText(`Excluir etiqueta ${nome}`));
   fireEvent.click(await screen.findByRole("button", { name: "Sim, excluir" }));
   await waitFor(() =>
      expect(screen.queryByLabelText(`Excluir etiqueta ${nome}`)).toBeNull()
   );
};

beforeEach(() => {
   // O jsdom não implementa.
   Element.prototype.scrollIntoView = () => {};
   api.catalogo = [ALFA, BRAVO];
   api.gravar.mockReset();
   api.salvarMissao.mockReset();
   perms("create", "delete");
});
afterEach(cleanup);

describe("permissões", () => {
   it.each([
      [["create"], true, false],
      [["delete"], false, true],
      [["create", "delete"], true, true],
   ])("%j", async (nomes, edita, exclui) => {
      perms(...nomes);
      montar();
      await screen.findByRole("button", { name: "BRAVO" });
      const janela = within(await gerenciar());

      expect(!!janela.queryByRole("button", { name: "Nova etiqueta" })).toBe(
         edita
      );
      expect(!!janela.queryByLabelText("Editar etiqueta ALFA")).toBe(edita);
      expect(!!janela.queryByLabelText("Excluir etiqueta ALFA")).toBe(exclui);
   });

   it("sem criar nem excluir, não há botão", async () => {
      perms("view");
      montar();
      await screen.findByRole("button", { name: "BRAVO" });
      expect(screen.queryByRole("button", { name: "Gerenciar" })).toBeNull();
   });

   it.each([
      ["create", "Nenhuma etiqueta cadastrada. Crie em Gerenciar."],
      ["delete", "Nenhuma etiqueta cadastrada."],
   ])("catálogo vazio, só %s: %s", async (perm, texto) => {
      api.catalogo = [];
      perms(perm);
      render(
         <QueryClientProvider client={queryClientDoApp()}>
            <EtiquetasSection
               etiquetasMissao={[]}
               editMode
               setEtiquetas={() => {}}
               onEditada={() => {}}
               onExcluida={() => {}}
            />
         </QueryClientProvider>
      );
      expect((await screen.findByText(texto)).textContent).toBe(texto);
   });
});

describe("o formulário da missão", () => {
   it("editar uma marcada muda o nome nela, sem alteração por salvar", async () => {
      montar();
      await screen.findByRole("button", { name: "BRAVO" });
      await gerenciar();
      fireEvent.click(screen.getByLabelText("Editar etiqueta ALFA"));
      fireEvent.change(screen.getByLabelText("Nome"), {
         target: { value: "delta" },
      });
      fireEvent.submit(screen.getByLabelText("Nome").closest("form")!);
      await waitFor(() => expect(api.gravar).toHaveBeenCalled());
      fireEvent.click(screen.getByText("Fechar"));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(chip("DELTA")?.getAttribute("aria-pressed")).toBe("true");
      expect(estado()).toBe("igual");
      expect(api.salvarMissao).not.toHaveBeenCalled();
      expect(enviadas()).toMatchObject([{ id: 1, nome: "DELTA" }]);
   });

   it("excluir uma marcada a tira da missão e do envio", async () => {
      montar();
      await screen.findByRole("button", { name: "BRAVO" });
      await gerenciar();
      await excluirEtiqueta("ALFA");
      fireEvent.click(screen.getByText("Fechar"));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(chip("ALFA")).toBeNull();
      expect(estado()).toBe("igual");
      expect(enviadas()).toEqual([]);
   });

   it("criar não marca, e a marcação feita antes fica", async () => {
      montar();
      fireEvent.click(await screen.findByRole("button", { name: "BRAVO" }));
      expect(estado()).toBe("alterada");
      await gerenciar();
      fireEvent.click(screen.getByRole("button", { name: "Nova etiqueta" }));
      fireEvent.change(screen.getByLabelText("Nome"), {
         target: { value: "eco" },
      });
      fireEvent.submit(screen.getByLabelText("Nome").closest("form")!);
      await screen.findByLabelText("Excluir etiqueta ECO");
      // O envio da janela não é o da missão.
      expect(api.salvarMissao).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText("Fechar"));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(chip("ECO")?.getAttribute("aria-pressed")).toBe("false");
      expect(enviadas().map((e: Etiqueta) => e.id)).toEqual([1, 2]);
   });
});

describe("o formulário da missão, outros caminhos", () => {
   const nomes = () =>
      screen
         .queryAllByRole("listitem", { hidden: true })
         .map((l) => l.textContent);
   const daMissao = () =>
      within(document.querySelector("output")!.parentElement!)
         .queryAllByRole("list", { hidden: true })
         .flatMap((l) => [...l.children].map((c) => c.textContent));
   const comCliente = (missao: Missao | null) => {
      const cliente = queryClientDoApp();
      const tela = (m: Missao | null) => (
         <QueryClientProvider client={cliente}>
            <Tela missao={m} />
         </QueryClientProvider>
      );
      const { rerender } = render(tela(missao));
      return (m: Missao | null) => rerender(tela(m));
   };

   it("cancelar depois de excluir não traz a etiqueta de volta", async () => {
      montar();
      await screen.findByRole("button", { name: "BRAVO" });
      await gerenciar();
      await excluirEtiqueta("ALFA");
      fireEvent.click(screen.getByText("Fechar"));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      fireEvent.click(screen.getByText("Cancelar edição"));

      expect(screen.queryByText("ALFA")).toBeNull();
      screen.getByText("Nenhuma etiqueta atribuída a esta missão.");
      expect(estado()).toBe("igual");
   });

   it("missão recarregada com a edição aberta mantém o marcado e o excluído", async () => {
      const recarregar = comCliente(MISSAO);
      fireEvent.click(await screen.findByRole("button", { name: "BRAVO" }));
      await gerenciar();
      await excluirEtiqueta("ALFA");
      fireEvent.click(screen.getByText("Fechar"));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

      // A API devolve a missão já sem a excluída.
      recarregar({ ...MISSAO, etiquetas: [] });

      expect(daMissao()).toEqual(["BRAVO"]);
      expect(estado()).toBe("alterada");
      expect(enviadas().map((e: Etiqueta) => e.id)).toEqual([2]);
   });

   it("mudar só a cor mantém o nome, mesmo com outra igual no catálogo", async () => {
      api.catalogo = [
         { id: 3, nome: "Pendente", cor: "#eab308" },
         { id: 4, nome: "PENDENTE", cor: "#000000" },
      ];
      montar();
      await screen.findByRole("button", { name: "Pendente" });
      await gerenciar();
      fireEvent.click(screen.getByLabelText("Editar etiqueta Pendente"));
      fireEvent.change(screen.getByLabelText("Outra cor"), {
         target: { value: "#112233" },
      });
      fireEvent.submit(screen.getByLabelText("Nome").closest("form")!);

      await waitFor(() => expect(api.gravar).toHaveBeenCalled());
      expect(api.gravar.mock.lastCall![0]).toMatchObject({
         id: 3,
         nome: "Pendente",
         cor: "#112233",
      });
   });

   it("missão nova: criar, marcar e excluir", async () => {
      comCliente(null);
      await screen.findByRole("button", { name: "BRAVO" });
      expect(nomes()).toEqual([]);
      fireEvent.click(screen.getByRole("button", { name: "BRAVO" }));
      fireEvent.click(screen.getByRole("button", { name: "ALFA" }));
      expect(daMissao()).toEqual(["ALFA", "BRAVO"]);

      await gerenciar();
      await excluirEtiqueta("ALFA");
      expect(daMissao()).toEqual(["BRAVO"]);
   });

   it("catálogo com erro e etiqueta marcada: avisa e mantém a marcada", () => {
      const tentar = vi.fn();
      render(
         <EtiquetaPicker
            allLabels={[]}
            isError
            onRetry={tentar}
            selectedLabels={[ALFA]}
            onChange={() => {}}
         />
      );
      screen.getByRole("alert");
      screen.getByRole("button", { name: "ALFA" });
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      expect(tentar).toHaveBeenCalled();
   });
});
