// @vitest-environment jsdom

// Status da missão: formulário, clone, selo no cartão e na tabela, histórico.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   createEvent,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { MissionPage } from "@/app/(home)/cegep/missoes/components/MissionPage";
import { CardMission } from "@/app/(home)/cegep/missoes/registros/components/cardMission";
import { TableMission } from "@/app/(home)/cegep/missoes/registros/components/tableMission";
import NovaMissaoPage from "@/app/(home)/cegep/missoes/new/page";
import MissaoDetailPage from "@/app/(home)/cegep/missoes/[id]/page";
import type { Missao } from "services/routes/cegep/missoes";

const estado = vi.hoisted(() => ({
   enviar: vi.fn(),
   missao: undefined as unknown,
   params: "",
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
   useParams: () => ({ id: "1" }),
   useSearchParams: () => new URLSearchParams(estado.params),
}));
vi.mock("@/hooks/queries/useMissoes", () => ({
   useMissao: () => ({
      data: estado.missao,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: () => {},
   }),
   useCreateUpdateMissao: () => ({ isPending: false, mutate: estado.enviar }),
   useDeleteMissao: () => ({ isPending: false, mutate: vi.fn() }),
   usePostosMissao: () => ({ data: undefined }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn(), remove: vi.fn() }),
}));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: vi.fn(), vaiParaHref: true }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({ hasPerm: () => true }),
}));

// Só a Classificação é real; as outras seções buscam dados próprios.
vi.mock("@/app/(home)/cegep/missoes/components/MissionActionBar", () => ({
   MissionActionBar: (p: { onSave: () => void; onCancelEdit: () => void }) => (
      <>
         <button onClick={p.onSave}>Salvar</button>
         <button onClick={p.onCancelEdit}>Cancelar edição</button>
      </>
   ),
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
   "@/app/(home)/cegep/missoes/components/sections/PeriodoSection",
   () => ({ PeriodoSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/ObservacoesSection",
   () => ({ ObservacoesSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/PernoitesSection",
   () => ({ PernoitesSection: () => null })
);
vi.mock(
   "@/app/(home)/cegep/missoes/components/sections/MilitaresSection",
   () => ({ MilitaresSection: () => null })
);

const missao = {
   id: 1,
   tipo_doc: "om",
   n_doc: "10",
   desc: "Original",
   tipo: "tal",
   afast: "2026-03-01T08:00:00",
   regres: "2026-03-02T18:00:00",
   indenizavel: false,
   acrec_desloc: false,
   internacional: true,
   obs: "",
   pernoites: [
      {
         data_ini: "2026-03-01",
         data_fim: "2026-03-02",
         cidade: { codigo: 1, nome: "Recife", uf: "PE" },
         meia_diaria: false,
         obs: "",
      },
   ],
   users: [{ sit: "g", p_g: "cp", user: { nome_guerra: "ana" } }],
   etiquetas: [],
} as unknown as Missao;
const pendente = { ...missao, status: "pendente" } as Missao;

beforeEach(() => {
   estado.enviar.mockReset();
   estado.missao = undefined;
   estado.params = "";
   vi.stubGlobal(
      "ResizeObserver",
      class {
         observe() {}
         disconnect() {}
      }
   );
});
afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
});

const campo = () => screen.getByLabelText<HTMLSelectElement>("Status");
const salvar = () =>
   fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
const enviado = () => estado.enviar.mock.calls.at(-1)![0] as Missao;
const escolher = (value: string) =>
   fireEvent.change(campo(), { target: { value } });
function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}
/** Valor de um item do `DataList` em leitura. */
const emLeitura = (rotulo: string) =>
   [...document.querySelectorAll("dt")].find((dt) => dt.textContent === rotulo)
      ?.nextElementSibling?.textContent;

describe("status no formulário", () => {
   it("missão nova abre como Regular e salvar envia o status", () => {
      render(
         <MissionPage
            missao={{ ...missao, id: undefined }}
            initialEdit
            onClose={vi.fn()}
         />
      );
      expect(campo().value).toBe("regular");
      expect([...campo().options].map((o) => o.text)).toEqual([
         "Regular",
         "Pendente",
      ]);
      salvar();
      expect(enviado().status).toBe("regular");
   });

   it("escolher Pendente marca a alteração e vai no envio", () => {
      render(<MissionPage missao={missao} initialEdit onClose={vi.fn()} />);
      expect(fecharAbaBloqueado()).toBe(false);
      escolher("pendente");
      expect(fecharAbaBloqueado()).toBe(true);
      salvar();
      expect(enviado().status).toBe("pendente");
   });

   it("cancelar volta ao valor gravado", () => {
      render(<MissionPage missao={pendente} initialEdit onClose={vi.fn()} />);
      escolher("regular");
      fireEvent.click(screen.getByRole("button", { name: "Cancelar edição" }));
      expect(emLeitura("Status")).toBe("Pendente");
   });

   it("clonar missão pendente abre como Regular", () => {
      estado.params = "clone_from=1";
      estado.missao = pendente;
      render(<NovaMissaoPage />);
      expect(campo().value).toBe("regular");
   });
});

describe("selo Pendente nas listas", () => {
   it.each([
      ["cartão", (m: Missao) => <CardMission missao={m} />],
      ["tabela", (m: Missao) => <TableMission missoes={[m]} />],
   ])("%s mostra o selo só na pendente, mesmo sem etiquetas", (_, tela) => {
      render(tela({ ...missao, status: "regular" }));
      expect(screen.queryByText("Pendente")).toBeNull();
      cleanup();

      render(tela(pendente));
      expect(screen.queryAllByText("Pendente").length).toBeGreaterThan(0);
   });

   it("na tabela, o selo vem antes das etiquetas e entra no title", () => {
      render(
         <TableMission
            missoes={[
               {
                  ...pendente,
                  etiquetas: [{ id: 1, nome: "Alfa", cor: "#aa0000" }],
               },
            ]}
         />
      );
      expect(screen.getByTitle("Pendente, Alfa")).toBeTruthy();
   });
});

describe("status no histórico", () => {
   const log = (before: object, after: object) => ({
      ...missao,
      logs: [
         {
            id: 1,
            action: "update",
            timestamp: "2026-12-31T12:00:00",
            user: { id: 1, p_g: "cp", nome_guerra: "ana" },
            before,
            after,
         },
      ],
   });

   it("mostra a mudança de status", () => {
      estado.missao = log({ status: "pendente" }, { status: "regular" });
      render(<MissaoDetailPage />);
      // O rótulo também existe na Classificação em leitura.
      const historico = screen.getByText("Histórico de Alterações")
         .parentElement!.parentElement!;
      // A ordem importa: o antes, depois o depois.
      expect(historico.textContent).toMatch(/Status.*Pendente.*Regular/);
   });

   it("log antigo, sem o campo, não mostra Status", () => {
      estado.missao = log({ desc: "a" }, { desc: "b" });
      render(<MissaoDetailPage />);
      const historico = screen.getByText("Histórico de Alterações")
         .parentElement!.parentElement!;
      expect(historico.textContent).toContain("Descrição");
      expect(historico.textContent).not.toContain("Status");
   });
});
