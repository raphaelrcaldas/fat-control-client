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

const { getPostosMissao } = vi.hoisted(() => ({ getPostosMissao: vi.fn() }));
const FERRAZ = {
   id: 2,
   p_g: "cp",
   nome_guerra: "ferraz",
   unidade: "11gt",
   antiguidade: 20,
};
vi.mock("@/hooks/queries", () => ({
   useUserSearch: (termo: string) => ({
      data: termo ? { items: [MILITAR.user, FERRAZ] } : undefined,
      refetch: vi.fn(),
   }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn(), remove: vi.fn() }),
}));
vi.mock("services/routes/cegep/missoes", async (original) => ({
   ...(await original<object>()),
   getPostosMissao,
}));

import type {
   Missao,
   PeriodoMissao,
   UserMission,
} from "services/routes/cegep/missoes";
import { FormMilitar } from "@/app/(home)/cegep/missoes/registros/components/missionDetail/militar/formMilitar";
import { useMissionForm } from "@/app/(home)/cegep/missoes/hooks/useMissionForm";
import { MilitaresSection } from "@/app/(home)/cegep/missoes/components/sections/MilitaresSection";

const PERIODO: PeriodoMissao = {
   missao_id: 7,
   afast: "2026-08-30T08:00:00",
   regres: "2026-09-05T18:00:00",
   meia_diaria_regresso: false,
};
const MILITAR = {
   user_id: 1,
   p_g: "mj",
   sit: "d",
   user: {
      id: 1,
      p_g: "mj",
      esp: "av",
      nome_guerra: "andrade",
      antiguidade: 10,
   },
} as UserMission;

const setMils = vi.fn();
const comQuery = (ui: React.ReactNode) =>
   render(
      <QueryClientProvider
         client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
         }
      >
         {ui}
      </QueryClientProvider>
   );
const janela = (periodo = PERIODO) =>
   comQuery(
      <FormMilitar
         show
         setShow={() => {}}
         userMis={MILITAR}
         mils={[MILITAR]}
         setMils={setMils}
         periodo={periodo}
      />
   );
const responder = (resposta: object) =>
   getPostosMissao.mockResolvedValue([
      {
         user_id: 1,
         p_g: "cp",
         aviso: null,
         pendencias: [],
         bloqueia: false,
         ...resposta,
      },
   ]);
const trocarSituacao = (sit: string) =>
   fireEvent.click(screen.getByRole("radio", { name: sit }));
const salvar = () => screen.getByRole("button", { name: "Salvar" });

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("posto do militar na janela da missão", () => {
   it("mostra e grava o posto informado pela API, sem campo para escolher", async () => {
      responder({});
      janela();
      expect(await screen.findByText("capitão")).toBeTruthy();
      expect(screen.queryByRole("combobox")).toBeNull();

      trocarSituacao("Comissionado");
      await waitFor(() => expect(salvar()).toHaveProperty("disabled", false));
      expect(getPostosMissao.mock.lastCall?.[0]).toEqual({
         ...PERIODO,
         militares: [{ user_id: 1, sit: "c" }],
      });
      fireEvent.click(salvar());
      expect(setMils).toHaveBeenCalledWith([
         expect.objectContaining({ user_id: 1, p_g: "cp", sit: "c" }),
      ]);
   });

   it("não deixa salvar quando há promoção durante a missão", async () => {
      responder({ bloqueia: true, aviso: "Promoção a MJ em 31/08/2026" });
      janela();
      trocarSituacao("Comissionado");
      expect((await screen.findByRole("alert")).textContent).toContain(
         "Promoção a MJ"
      );
      expect(salvar()).toHaveProperty("disabled", true);
   });

   it("histórico inconsistente leva à aba Promoções, em outra aba", async () => {
      responder({ aviso: "Atualize o histórico", atualizar_historico: true });
      janela();
      const link = await screen.findByRole("link", {
         name: /Abrir histórico de promoções/,
      });
      expect(link.getAttribute("href")).toBe("/users/1?tab=promocoes");
      expect(link.getAttribute("target")).toBe("_blank");
   });

   it("adiciona pela busca; quem já está na missão não se escolhe", async () => {
      responder({ user_id: 2 });
      comQuery(
         <FormMilitar
            show
            setShow={() => {}}
            mils={[MILITAR]}
            setMils={setMils}
            periodo={PERIODO}
         />
      );
      await waitFor(() =>
         expect(document.activeElement).toBe(screen.getByRole("combobox"))
      );
      fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
      expect(screen.getByText("Escolha o militar")).toBeTruthy();
      expect(screen.getByText("Escolha a situação")).toBeTruthy();

      const campo = screen.getByRole("combobox", { name: /Militar/ });
      fireEvent.click(campo);
      // Sem `inputType`, o Base UI trata como preenchimento automático.
      fireEvent.input(campo, {
         target: { value: "ar" },
         inputType: "insertText",
      });
      const opcoes = await screen.findAllByRole("option");
      expect(opcoes.map((o) => o.textContent)).toEqual([
         expect.stringContaining("ferraz"),
         expect.stringContaining("Já incluído"),
      ]);
      expect(opcoes[1].getAttribute("aria-disabled")).toBe("true");

      fireEvent.click(opcoes[0]);
      trocarSituacao("Diária");
      const adicionar = screen.getByRole("button", { name: "Adicionar" });
      await waitFor(() => expect(adicionar).toHaveProperty("disabled", false));
      await screen.findByText("capitão");
      fireEvent.click(adicionar);
      expect(setMils).toHaveBeenCalledWith([
         MILITAR,
         expect.objectContaining({ user_id: 2, p_g: "cp", sit: "d" }),
      ]);
   });

   it("trocado ou adicionado, o militar entra na ordem de antiguidade", async () => {
      const mil = (id: number, antiguidade: number) =>
         ({
            ...MILITAR,
            user_id: id,
            user: { ...MILITAR.user, id, antiguidade },
         }) as UserMission;
      const ids = () =>
         setMils.mock.lastCall?.[0].map((m: UserMission) => m.user_id);
      const escolherFerraz = async () => {
         const campo = await screen.findByRole("combobox", { name: /Militar/ });
         fireEvent.click(campo);
         fireEvent.input(campo, {
            target: { value: "fe" },
            inputType: "insertText",
         });
         fireEvent.click(await screen.findByRole("option", { name: /ferraz/ }));
      };
      const abrir = (mils: UserMission[], userMis?: UserMission) =>
         comQuery(
            <FormMilitar
               show
               setShow={() => {}}
               userMis={userMis}
               mils={mils}
               setMils={setMils}
               periodo={PERIODO}
            />
         );
      const confirmar = async (nome: string) => {
         const botao = screen.getByRole("button", { name: nome });
         await screen.findByText("capitão");
         await waitFor(() => expect(botao).toHaveProperty("disabled", false));
         fireEvent.click(botao);
      };
      responder({ user_id: 2 });

      abrir([mil(3, 10), mil(4, 30)]);
      await escolherFerraz();
      trocarSituacao("Diária");
      await confirmar("Adicionar");
      expect(ids()).toEqual([3, 2, 4]);
      cleanup();

      // Sai o mais antigo (10), entra o Ferraz (20) numa lista com o 15
      abrir([mil(3, 10), mil(5, 15), mil(4, 30)], mil(3, 10));
      fireEvent.click(screen.getByRole("button", { name: "Trocar militar" }));
      await escolherFerraz();
      await confirmar("Salvar");
      expect(ids()).toEqual([5, 2, 4]);
   });

   it("outras missões e comissionamento fechado impedem, com link", async () => {
      responder({
         bloqueia: true,
         pendencias: [
            { texto: "Já está na OM 112.", missao_id: 112, comiss_id: null },
            {
               texto: "Já está em missão da 1GT.",
               missao_id: null,
               comiss_id: null,
            },
            {
               texto: "Comissionamento fechado.",
               missao_id: null,
               comiss_id: 9,
            },
         ],
      });
      janela();
      trocarSituacao("Comissionado");
      expect((await screen.findByRole("alert")).textContent).toContain(
         "Já está em missão da 1GT."
      );
      expect(
         screen.getAllByRole("link").map((l) => l.getAttribute("href"))
      ).toEqual(["/cegep/missoes/112", "/cegep/comiss/9"]);
      expect(salvar()).toHaveProperty("disabled", true);
   });

   it("sem o período, pede as datas e não consulta", () => {
      janela({ ...PERIODO, regres: "" });
      expect(
         screen.getByText(/Preencha o afastamento e o regresso/)
      ).toBeTruthy();
      expect(getPostosMissao).not.toHaveBeenCalled();
   });

   it("falha na consulta oferece nova tentativa e não deixa salvar", async () => {
      getPostosMissao.mockRejectedValue(new Error("rede"));
      janela();
      trocarSituacao("Comissionado");
      expect(
         await screen.findByRole("button", { name: "Tentar novamente" })
      ).toBeTruthy();
      expect(salvar()).toHaveProperty("disabled", true);
   });
});

describe("página da missão", () => {
   const MISSAO = {
      id: 7,
      afast: PERIODO.afast,
      regres: PERIODO.regres,
      pernoites: [],
      users: [MILITAR],
      etiquetas: [],
   } as unknown as Missao;

   function Pagina({ editar }: { editar: boolean }) {
      const form = useMissionForm({
         missao: MISSAO,
         initialEdit: editar,
         onClose: () => {},
      });
      return (
         <>
            <button disabled={!form.podeSalvar}>Salvar missão</button>
            <span>{form.isChanged ? "alterada" : "intacta"}</span>
            <MilitaresSection
               mils={form.mils}
               setMils={form.setMils}
               periodo={form.periodo}
               consulta={form.consultaPostos}
               editMode={form.editMode}
            />
         </>
      );
   }
   const pagina = (editar: boolean) => comQuery(<Pagina editar={editar} />);
   const salvarMissao = () =>
      screen.getByRole("button", { name: "Salvar missão" });

   it("posto corrigido pela API aparece, avisa e já permite salvar", async () => {
      responder({ aviso: "O posto será corrigido" });
      pagina(true);
      expect(await screen.findByText("cp")).toBeTruthy();
      expect(screen.getByRole("status").textContent).toContain(
         "O posto será corrigido"
      );
      expect(salvarMissao()).toHaveProperty("disabled", false);
      // Nada foi digitado: sair não pergunta.
      expect(screen.getByText("intacta")).toBeTruthy();
   });

   it("posto igual ao gravado não libera o salvamento", async () => {
      responder({ p_g: "mj", aviso: "Só um aviso" });
      pagina(true);
      await screen.findByRole("status");
      expect(salvarMissao()).toHaveProperty("disabled", true);
   });

   it("falha na consulta avisa e oferece nova tentativa", async () => {
      getPostosMissao.mockRejectedValue(new Error("rede"));
      pagina(true);
      expect((await screen.findByRole("alert")).textContent).toContain(
         "Não foi possível verificar os militares"
      );
   });

   it("na visualização, mostra o gravado e não consulta", () => {
      pagina(false);
      expect(screen.getByText("mj")).toBeTruthy();
      expect(getPostosMissao).not.toHaveBeenCalled();
   });
});
