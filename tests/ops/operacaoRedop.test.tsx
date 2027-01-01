// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

const m = vi.hoisted(() => ({
   redop: vi.fn(),
   gravar: vi.fn(),
   toast: vi.fn(),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: m.toast }),
}));
vi.mock("services/routes/ops/operacoes", async (original) => ({
   ...(await original<object>()),
   updateOperacao: m.gravar,
}));
vi.mock("services/routes/ops/redop", () => ({ getRedop: m.redop }));

import {
   RedopAba,
   dataInicial,
} from "@/app/(home)/ops/operacoes/components/RedopAba";
import type { OperacaoDetail } from "services/routes/ops/operacoes";

const op = {
   id: 6,
   data_inicio: "2026-10-25",
   data_fim: "2026-11-09",
   redop_referencia: null,
} as OperacaoDetail;

const totais = (extra = {}) => ({
   horas: 370,
   voos: 2,
   etapas: 7,
   pax: 4,
   carga: 0,
   comb: 28000,
   lub: 1.3,
   pqd: 0,
   cargas_lancadas: 0,
   peso_lancado: 0,
   comb_transf: 0,
   sem_comb: 0,
   ...extra,
});
const voo = (id: number, extra = {}) => ({
   id,
   anv: "2857",
   origem: "SBFL",
   destino: "SBFL",
   inicio: "2026-10-27T10:20:00",
   fim: "2026-10-27T13:50:00",
   etapas: 6,
   tvoo: 210,
   comb: 16500,
   lub: 0.9,
   ...extra,
});
const redop = (extra = {}) => ({
   referencia: "2026-10-28T12:00:00",
   inicio_dia: "2026-10-27T12:00:00",
   dia: totais(),
   acumulado: totais({ horas: 855, voos: 6, etapas: 16, comb: 63301 }),
   voos_dia: [voo(1)],
   em_andamento: [],
   incompletos: [],
   ...extra,
});

function Tela({
   hora,
   pode,
   escolhida,
}: {
   hora: string | null;
   pode: boolean;
   escolhida: string | null;
}) {
   const [data, setData] = useState(escolhida);
   return (
      <RedopAba
         op={{ ...op, redop_referencia: hora }}
         data={data}
         onData={setData}
         podeGravarHora={pode}
      />
   );
}
const abrir = async ({
   hora = null as string | null,
   pode = true,
   escolhida = null as string | null,
} = {}) => {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(
      <QueryClientProvider client={client}>
         <Tela hora={hora} pode={pode} escolhida={escolhida} />
      </QueryClientProvider>
   );
   await waitFor(() => expect(m.redop).toHaveBeenCalled());
   return client;
};
const campoHora = () =>
   screen.getByLabelText<HTMLInputElement>("Hora de referência, em Zulu");
const escolherHora = (value: string) => {
   fireEvent.change(campoHora(), { target: { value } });
   fireEvent.blur(campoHora());
};
const linhas = (i: number) =>
   within(screen.getAllByRole("table")[i])
      .getAllByRole("row")
      .slice(1)
      .map((r) =>
         [...r.querySelectorAll("td")].map((c) => c.textContent).join("|")
      );

beforeEach(() => {
   vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-10-28T23:30:00Z"),
   });
   m.redop.mockReset().mockResolvedValue(redop());
   m.gravar.mockReset().mockResolvedValue({ ok: true });
   m.toast.mockReset();
});
afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

describe("data inicial", () => {
   it("hoje em Zulu; depois do fim, o dia seguinte ao último", () => {
      expect(dataInicial(op)).toBe("2026-10-28");
      vi.setSystemTime(new Date("2026-12-01T10:00:00Z"));
      expect(dataInicial(op)).toBe("2026-11-10");
      vi.setSystemTime(new Date("2026-10-01T10:00:00Z"));
      expect(dataInicial(op)).toBe("2026-10-25");
   });
});

describe("hora gravada", () => {
   it("abre com a hora da operação", async () => {
      await abrir({ hora: "12:00:00" });
      expect(campoHora().value).toBe("12:00");
      expect(m.redop.mock.calls[0][1].hora).toBe("12:00");
   });

   it("grava ao concluir e continua ao trocar a data", async () => {
      const client = await abrir();
      client.setQueryData(["operacoes", "detail", 6], op);
      fireEvent.change(campoHora(), { target: { value: "12:00" } });
      expect(m.gravar).not.toHaveBeenCalled();
      fireEvent.blur(campoHora());
      await waitFor(() =>
         expect(m.gravar).toHaveBeenCalledWith(6, { redop_referencia: "12:00" })
      );
      await waitFor(() =>
         expect(
            client.getQueryData<OperacaoDetail>(["operacoes", "detail", 6])
               .redop_referencia
         ).toBe("12:00")
      );
      const data = screen.getByLabelText("Referência (Z)");
      fireEvent.change(data, { target: { value: "2026-10-27" } });
      fireEvent.blur(data);
      await waitFor(() =>
         expect(m.redop.mock.lastCall[1]).toEqual({
            data: "2026-10-27",
            hora: "12:00",
         })
      );
      expect(m.gravar).toHaveBeenCalledTimes(1);
   });

   it("sem permissão de editar, só consulta", async () => {
      await abrir({ pode: false });
      escolherHora("12:00");
      await waitFor(() => expect(m.redop.mock.lastCall[1].hora).toBe("12:00"));
      expect(m.gravar).not.toHaveBeenCalled();
   });

   it("avisa a falha mesmo com a aba já fechada", async () => {
      let responder: (r: unknown) => void;
      m.gravar.mockReturnValue(new Promise((r) => (responder = r)));
      await abrir();
      escolherHora("12:00");
      await waitFor(() => expect(m.gravar).toHaveBeenCalled());
      cleanup();
      responder({ ok: false, message: "recusado" });
      await waitFor(() => expect(m.toast).toHaveBeenCalledTimes(1));
   });

   it("depois da falha, a mesma hora tenta de novo", async () => {
      m.gravar.mockResolvedValue({ ok: false, message: "recusado" });
      await abrir();
      escolherHora("12:00");
      await waitFor(() => expect(m.toast).toHaveBeenCalledTimes(1));
      fireEvent.change(campoHora(), { target: { value: "" } });
      escolherHora("12:00");
      await waitFor(() => expect(m.gravar).toHaveBeenCalledTimes(2));
   });

   it("uma gravação por vez: a última escolhida é a última enviada", async () => {
      let responder: (r: unknown) => void;
      m.gravar.mockReturnValueOnce(new Promise((r) => (responder = r)));
      await abrir();
      escolherHora("12:00");
      await waitFor(() => expect(m.gravar).toHaveBeenCalledTimes(1));
      escolherHora("15:00");
      await waitFor(() => expect(m.redop.mock.lastCall[1].hora).toBe("15:00"));
      expect(m.gravar).toHaveBeenCalledTimes(1);
      responder({ ok: true });
      await waitFor(() =>
         expect(m.gravar.mock.lastCall[1]).toEqual({
            redop_referencia: "15:00",
         })
      );
   });

   it("avisa quando não grava", async () => {
      m.gravar.mockResolvedValue({ ok: false, message: "recusado" });
      await abrir();
      escolherHora("12:00");
      await waitFor(() =>
         expect(m.toast).toHaveBeenCalledWith({
            message: "A hora do REDOP não foi gravada",
            type: "error",
         })
      );
   });
});

describe("data digitada", () => {
   it("só vale ao concluir: a recusada não deixa uma data intermediária", async () => {
      await abrir();
      const data = screen.getByLabelText<HTMLInputElement>("Referência (Z)");
      const consultas = m.redop.mock.calls.length;
      const teclar = (key: string, value: string) => {
         fireEvent.keyDown(data, { key });
         fireEvent.change(data, { target: { value } });
      };
      fireEvent.focus(data);
      // Válida no meio da digitação; a pausa não pode gravá-la.
      teclar("3", "2026-10-30");
      await new Promise((r) => setTimeout(r, 600));
      expect(m.redop.mock.calls).toHaveLength(consultas);
      teclar("0", "2026-10-03");
      fireEvent.blur(data);
      await waitFor(() => expect(data.value).toBe("2026-10-28"));
      expect(m.redop.mock.calls).toHaveLength(consultas);
   });

   it("só da operação, até o dia seguinte ao último, que o fecha", async () => {
      await abrir();
      const data = screen.getByLabelText<HTMLInputElement>("Referência (Z)");
      expect([data.min, data.max]).toEqual(["2026-10-25", "2026-11-10"]);
      const digitar = (value: string) => {
         fireEvent.change(data, { target: { value } });
         fireEvent.blur(data);
      };
      for (const aceita of ["2026-10-25", "2026-11-10"]) {
         digitar(aceita);
         await waitFor(() =>
            expect(m.redop.mock.lastCall[1].data).toBe(aceita)
         );
      }
      const consultas = m.redop.mock.calls.length;
      for (const recusada of ["2026-10-24", "2026-11-11", "2027-10-28"]) {
         digitar(recusada);
         await waitFor(() => expect(data.value).toBe("2026-11-10"));
      }
      expect(m.redop.mock.calls).toHaveLength(consultas);
   });

   it("escolhida antes de mudar o período: fora dele, volta à inicial", async () => {
      await abrir({ escolhida: "2026-11-20" });
      expect(m.redop.mock.calls[0][1].data).toBe("2026-10-28");
   });
});

describe("REDOP", () => {
   it("mostra o dia ao lado do acumulado e os voos do dia", async () => {
      await abrir();
      await screen.findByText("Voos do dia");
      // Sem lançamento nem REVO, essas linhas não aparecem.
      expect(linhas(0)).toEqual([
         "Horas voadas|06:10|14:15",
         "Voos|2|6",
         "Etapas|7|16",
         "Pax|4|4",
         "Carga (kg)|0|0",
         "Combustível (L)|28.000|63.301",
         "Lubrificante (L)|1,3|1,3",
      ]);
      expect(linhas(1)).toEqual([
         "27/10|SBFL|SBFL|10:20|13:50|03:30|2857|16.500|0,9",
      ]);
      expect(screen.queryByText(/falta um trecho/)).toBeNull();
      expect(screen.queryByText(/sem combustível/)).toBeNull();
      expect(screen.queryByText(/Em andamento/)).toBeNull();
   });

   it("trocar a data ou a hora consulta a nova referência", async () => {
      await abrir();
      expect(m.redop.mock.calls[0].slice(0, 2)).toEqual([
         6,
         { data: "2026-10-28", hora: "00:00" },
      ]);
      escolherHora("12:00");
      await waitFor(() =>
         expect(m.redop.mock.lastCall[1]).toEqual({
            data: "2026-10-28",
            hora: "12:00",
         })
      );
      const data = screen.getByLabelText("Referência (Z)");
      fireEvent.change(data, { target: { value: "2026-10-27" } });
      fireEvent.blur(data);
      await waitFor(() =>
         expect(m.redop.mock.lastCall[1]).toEqual({
            data: "2026-10-27",
            hora: "12:00",
         })
      );
      // Antes do início da operação não há o que relatar.
      const consultas = m.redop.mock.calls.length;
      fireEvent.change(data, { target: { value: "2026-10-24" } });
      fireEvent.blur(data);
      expect(m.redop.mock.calls).toHaveLength(consultas);
   });

   it("avisa o que ficou fora e o total parcial", async () => {
      m.redop.mockResolvedValue(
         redop({
            acumulado: totais({ sem_comb: 2, pqd: 30 }),
            dia: totais({ sem_comb: 1 }),
            voos_dia: [],
            em_andamento: [voo(2, { inicio: "2026-10-28T10:15:00" })],
            incompletos: [voo(3, { destino: "ROTA" })],
         })
      );
      await abrir();
      await screen.findByText(
         /1 voo ficou fora das somas porque falta um trecho na operação: SBFL → ROTA, 27\/10 10:20Z \(2857\)\./
      );
      screen.getByText(
         /2 voos do acumulado estão sem combustível informado \(1 no dia\)/
      );
      screen.getByText(
         /Em andamento na referência, fora das somas: SBFL → SBFL, 28\/10 10:15Z/
      );
      screen.getByText("Nenhum voo pousou nas 24 horas até a referência.");
      expect(linhas(0).at(-1)).toBe("PQDs lançados|0|30");
   });

   it("falha na carga oferece nova tentativa", async () => {
      m.redop.mockRejectedValue(new Error("fora"));
      await abrir();
      await screen.findByText("Não foi possível carregar o REDOP");
   });
});
