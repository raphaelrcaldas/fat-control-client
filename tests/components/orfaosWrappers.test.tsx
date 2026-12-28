// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
   modal: vi.fn(),
   aero: { data: undefined as unknown },
   quads: { data: undefined as unknown },
   banco: { data: undefined as unknown },
}));

// O modal já é coberto em orfaosCleanupModal.test.tsx; aqui só se captura o
// que cada tela passa a ele.
vi.mock("@/components/orfaos/OrfaosCleanupModal", () => ({
   default: (props: unknown) => {
      mocks.modal(props);
      return null;
   },
}));

const idle = { mutateAsync: vi.fn(), isPending: false };
vi.mock("@/hooks/queries", () => ({
   useOrfaosAeromedica: () => ({
      data: mocks.aero.data,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
   }),
   useDeleteOrfaosAeromedica: () => idle,
   useQuadsOrfaos: () => ({
      data: mocks.quads.data,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
   }),
   useDeleteQuadsOrfaos: () => idle,
   useDadosBancariosOrfaos: () => ({
      data: mocks.banco.data,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
   }),
   useDeleteDadosBancariosOrfaos: () => idle,
}));

import AeromedicaAlert from "../../src/app/(home)/aeromedica/cartoes-saude/components/OrfaosAlert";
import { QuadsOrfaosAlert } from "../../src/app/(home)/ops/quads/components/QuadsOrfaosAlert";
import { OrfaosAlert as CegepAlert } from "../../src/app/(home)/cegep/dados-bancarios/components/OrfaosAlert";

/** Props do último render do modal. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const modalProps = (): any => mocks.modal.mock.lastCall?.[0];

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

const aero = (over: Record<string, unknown> = {}) => ({
   total_militares: 2,
   total_cartoes: 0,
   total_atas: 0,
   atas_size: 0,
   itens: [],
   ...over,
});

describe("aeromédica: frase do banner", () => {
   it("só cartões", () => {
      mocks.aero.data = aero({ total_cartoes: 2 });
      render(<AeromedicaAlert />);
      expect(screen.getByText(/militares inativos/).textContent).toBe(
         "2 militares inativos: 2 cartões."
      );
   });

   it("só atas", () => {
      mocks.aero.data = aero({ total_atas: 1, atas_size: 2048 });
      render(<AeromedicaAlert />);
      const frase = screen.getByText(/militares inativos/).textContent;
      expect(frase).toMatch(/: 1 ata \(.+\)\.$/);
      expect(frase).not.toMatch(/cartão|cartões/);
   });

   it("cartões e atas, unidos por 'e'", () => {
      mocks.aero.data = aero({
         total_militares: 1,
         total_cartoes: 1,
         total_atas: 3,
         atas_size: 1024,
      });
      render(<AeromedicaAlert />);
      const frase = screen.getByText(/militar inativo/).textContent;
      expect(frase).toMatch(/^1 militar inativo: 1 cartão e 3 atas \(.+\)\.$/);
   });

   it("sem partes, a frase termina sem ': .'", () => {
      mocks.aero.data = aero();
      render(<AeromedicaAlert />);
      const frase = screen.getByText(/militares inativos/).textContent;
      expect(frase).toBe("2 militares inativos.");
   });
});

describe("aeromédica: resultMessage", () => {
   const msg = (cartoes: number, atas: number) => {
      mocks.aero.data = aero();
      render(<AeromedicaAlert />);
      return modalProps().resultMessage({ cartoes, atas });
   };

   it("só cartões", () => {
      expect(msg(1, 0)).toEqual({ count: 1, message: "1 cartão removido" });
      cleanup();
      expect(msg(2, 0)).toEqual({ count: 2, message: "2 cartões removidos" });
   });

   it("só atas", () => {
      expect(msg(0, 1)).toEqual({ count: 1, message: "1 ata removida" });
      cleanup();
      expect(msg(0, 3)).toEqual({ count: 3, message: "3 atas removidas" });
   });

   it("ambos", () => {
      expect(msg(1, 2)).toEqual({
         count: 3,
         message: "1 cartão e 2 atas removidos",
      });
   });
});

describe("quads", () => {
   const orfao = {
      trip: {
         id: 7,
         trig: "ABC",
         user: { posto: { short: "2S" }, nome_guerra: "Nome" },
      },
      quads_count: 4,
   };

   it("identifica o tripulante com o trigrama", () => {
      mocks.quads.data = [orfao];
      render(
         <QuadsOrfaosAlert
            params={{ funcao: "mc", tipo_quad: 1 }}
            contexto="Mecânico"
         />
      );
      expect(modalProps().getMilitar(orfao)).toEqual({
         pg: "2S",
         nome: "Nome",
         trig: "ABC",
      });
   });

   it("resultMessage concorda no singular e no plural", () => {
      mocks.quads.data = [orfao];
      render(
         <QuadsOrfaosAlert
            params={{ funcao: "mc", tipo_quad: 1 }}
            contexto="Mecânico"
         />
      );
      const { resultMessage } = modalProps();
      expect(resultMessage({ data: { deleted: 1, trips: 1 } })).toEqual({
         count: 1,
         message: "1 quadrinho de 1 tripulante removido",
      });
      expect(resultMessage({ data: { deleted: 5, trips: 2 } })).toEqual({
         count: 5,
         message: "5 quadrinhos de 2 tripulantes removidos",
      });
      expect(resultMessage({}).count).toBe(0);
   });
});

describe("cegep: dados bancários", () => {
   const reg = {
      id: 9,
      banco: "Banco Muito Grande do Brasil S.A.",
      codigo_banco: "748",
      agencia: "1",
      conta: "2",
      user: { posto: { short: "3S" }, nome_guerra: "Fulano" },
   };
   beforeEach(() => void (mocks.banco.data = [reg]));

   it("a célula do banco leva o texto completo no title e o código separado", () => {
      render(<CegepAlert />);
      const { columns, getMilitar } = modalProps();
      expect(getMilitar(reg)).toEqual({ pg: "3S", nome: "Fulano" });
      render(<>{columns[0].cell(reg)}</>);
      const codigo = screen.getByText("(748)");
      expect(codigo.parentElement?.getAttribute("title")).toBe(
         "Banco Muito Grande do Brasil S.A. (748)"
      );
      expect(
         screen.getByText("Banco Muito Grande do Brasil S.A.")
      ).toBeTruthy();
   });

   it("resultMessage conta os removidos", () => {
      render(<CegepAlert />);
      const { resultMessage } = modalProps();
      expect(resultMessage({ data: { deleted: 1 } })).toEqual({
         count: 1,
         message: "1 registro de dados bancários removido com sucesso",
      });
      expect(resultMessage({ data: { deleted: 3 } }).message).toBe(
         "3 registros de dados bancários removidos com sucesso"
      );
      expect(resultMessage({}).count).toBe(0);
   });
});
