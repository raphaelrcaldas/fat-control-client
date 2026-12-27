// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

import { CampoCidade } from "@/components/location/CampoCidade";
import type { CityFetcher } from "@/components/location/useCitySearch";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import type { Cidade } from "services/routes/cities";

const ANAPOLIS = { codigo: 1, nome: "Anápolis", uf: "GO" };
const CANOAS = { codigo: 2, nome: "Canoas", uf: "RS" };

const busca = vi.fn<CityFetcher>();
const escolhida = vi.fn();
const fechar = vi.fn();
const enviar = vi.fn();

function Tela({
   inicial = null,
   ranqueada,
}: {
   inicial?: Cidade | null;
   ranqueada?: boolean;
}) {
   const [cidade, setCidade] = useState(inicial);
   return (
      <Dialog open onOpenChange={fechar}>
         <DialogContent>
            <DialogTitle>Janela</DialogTitle>
            <form
               onSubmit={(e) => {
                  e.preventDefault();
                  enviar();
               }}
            >
               <Field id="cidade" label="Cidade">
                  <CampoCidade
                     value={cidade}
                     onChange={(c) => {
                        escolhida(c);
                        setCidade(c);
                     }}
                     fetcher={busca}
                     queryKey={(t) => ["teste-cidade", t]}
                     allowEmpty={ranqueada}
                  />
               </Field>
               <button type="submit">Salvar</button>
            </form>
         </DialogContent>
      </Dialog>
   );
}

const abrir = (props: Parameters<typeof Tela>[0] = {}) => {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(
      <QueryClientProvider client={client}>
         <Tela {...props} />
      </QueryClientProvider>
   );
};
const campo = () => screen.getByRole<HTMLInputElement>("combobox");
const abrirLista = () => {
   fireEvent.focus(campo());
   fireEvent.mouseDown(campo());
   fireEvent.click(campo());
};
const digitar = (value: string) => {
   abrirLista();
   // Sem `inputType`, o Base UI trata como preenchimento automático.
   fireEvent.input(campo(), { target: { value }, inputType: "insertText" });
};
const tecla = (key: string) => fireEvent.keyDown(campo(), { key });
const opcao = (nome: RegExp) =>
   screen.findByRole("option", { name: nome }, { timeout: 2000 });
/** Espera a lista deixar de ser a do termo anterior. */
const pronta = async (nome: RegExp) => {
   await waitFor(
      async () =>
         expect((await opcao(nome)).getAttribute("aria-disabled")).toBeNull(),
      { timeout: 2000 }
   );
};

beforeEach(() => {
   busca.mockReset().mockResolvedValue([ANAPOLIS, CANOAS]);
   escolhida.mockReset();
   fechar.mockReset();
   enviar.mockReset();
});
afterEach(cleanup);

describe("CampoCidade", () => {
   it("escolhe pelo teclado, sem enviar o formulário", async () => {
      abrir();
      digitar("ana");
      await pronta(/Anápolis/);
      await waitFor(() =>
         expect(campo().getAttribute("aria-activedescendant")).toBeTruthy()
      );
      tecla("Enter");
      expect(escolhida).toHaveBeenCalledWith(ANAPOLIS);
      expect(campo().value).toBe("Anápolis - GO");
      expect(enviar).not.toHaveBeenCalled();
   });

   it("escolhe por clique, sem fechar a janela", async () => {
      abrir();
      digitar("can");
      await pronta(/Canoas/);
      fireEvent.click(await opcao(/Canoas/));
      expect(escolhida).toHaveBeenCalledWith(CANOAS);
      expect(campo().value).toBe("Canoas - RS");
      expect(fechar).not.toHaveBeenCalled();
   });

   it("sair sem escolher volta à cidade atual", async () => {
      abrir({ inicial: CANOAS });
      digitar("ana");
      await opcao(/Anápolis/);
      tecla("Escape");
      await waitFor(() => expect(campo().value).toBe("Canoas - RS"));
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(escolhida).not.toHaveBeenCalled();
      expect(fechar).not.toHaveBeenCalled();
   });

   it("apagar o texto e sair não apaga a escolha", async () => {
      abrir({ inicial: CANOAS });
      digitar("");
      fireEvent.blur(campo());
      tecla("Escape");
      await waitFor(() => expect(campo().value).toBe("Canoas - RS"));
      expect(escolhida).not.toHaveBeenCalled();
   });

   it("falha não vira lista vazia e permite tentar de novo", async () => {
      busca.mockRejectedValueOnce(new Error("rede"));
      abrir();
      digitar("ana");
      await screen.findByText(
         "Não foi possível buscar as cidades",
         {},
         { timeout: 2000 }
      );
      expect(screen.queryByText("Nenhuma cidade encontrada")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      await opcao(/Anápolis/);
   });

   it("sem resultado, diz que não encontrou", async () => {
      busca.mockResolvedValue([]);
      abrir();
      digitar("zzz");
      expect(
         await screen.findByText(
            "Nenhuma cidade encontrada",
            {},
            { timeout: 2000 }
         )
      ).toBeTruthy();
   });

   it("ranqueada mostra as mais usadas ao abrir", async () => {
      busca.mockResolvedValue([
         { ...CANOAS, mais_usada: true, usos: 4 },
         ANAPOLIS,
      ]);
      abrir({ ranqueada: true });
      abrirLista();
      await opcao(/Canoas/);
      expect(screen.getByText("Mais usadas")).toBeTruthy();
      expect(screen.getByText("Demais cidades")).toBeTruthy();
      expect(screen.getByText("4× usada")).toBeTruthy();
      expect(busca.mock.calls[0][0]).toBe("");
   });

   it.each([
      ["recém-aberta", null],
      ["sem resultado", "zzz"],
   ])("Esc com a lista %s não fecha a janela", async (_nome, texto) => {
      busca.mockResolvedValue([]);
      abrir({ inicial: CANOAS });
      if (texto) {
         digitar(texto);
         await screen.findByText(
            "Nenhuma cidade encontrada",
            {},
            { timeout: 2000 }
         );
      } else {
         abrirLista();
         await screen.findByText("Digite para buscar");
      }
      tecla("Escape");
      await waitFor(() =>
         expect(campo().getAttribute("aria-expanded")).toBe("false")
      );
      expect(campo().value).toBe("Canoas - RS");
      expect(fechar).not.toHaveBeenCalled();
   });

   it("Esc com a lista fechada é da janela e não apaga o texto", () => {
      abrir({ inicial: CANOAS });
      fireEvent.focus(campo());
      tecla("Escape");
      expect(campo().value).toBe("Canoas - RS");
      expect(fechar).toHaveBeenCalledTimes(1);
   });

   it("Enter na falha tenta de novo, com a lista e o termo no lugar", async () => {
      busca.mockRejectedValueOnce(new Error("rede"));
      abrir();
      digitar("ana");
      await screen.findByText(
         "Não foi possível buscar as cidades",
         {},
         { timeout: 2000 }
      );
      tecla("Enter");
      await opcao(/Anápolis/);
      expect(campo().value).toBe("ana");
      expect(enviar).not.toHaveBeenCalled();
   });

   it("não escolhe cidade do termo anterior", async () => {
      abrir();
      digitar("ana");
      await pronta(/Anápolis/);
      fireEvent.input(campo(), {
         target: { value: "can" },
         inputType: "insertText",
      });
      tecla("Enter");
      fireEvent.click(await opcao(/Anápolis/));
      expect(escolhida).not.toHaveBeenCalled();
   });
});
