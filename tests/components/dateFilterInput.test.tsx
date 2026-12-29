// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { useRouter, useSearchParams } from "next/navigation";
import { DateFilterInput } from "@/components/DateFilterInput";
import { isDataIsoValida } from "utils/dateHandler";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/rota")
);

const PADRAO = "2026-01-01";

beforeEach(() => {
   reiniciar();
   // Só os timers do debounce: o `act` assíncrono precisa do resto vivo.
   vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});
afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

// Campo ligado à URL como nas telas: `inicio` vem de `useSearchParams` (com
// default) e só data completa e válida é gravada. "Limpar" volta a URL ao
// default.
function Filtro() {
   const router = useRouter();
   const sp = useSearchParams();
   return (
      <>
         <DateFilterInput
            id="inicio"
            value={sp.get("inicio") ?? PADRAO}
            onCommit={(v) => {
               if (!isDataIsoValida(v)) return false;
               router.replace(`/rota?inicio=${v}`);
               return true;
            }}
         />
         <button onClick={() => router.replace("/rota")}>Limpar</button>
      </>
   );
}

const campo = () => document.getElementById("inicio") as HTMLInputElement;
const agir = (fn: () => void) => act(async () => fn());
const digitar = (valor: string) =>
   agir(() => fireEvent.change(campo(), { target: { value: valor } }));
const passar = (ms: number) =>
   act(async () => {
      vi.advanceTimersByTime(ms);
   });

describe("DateFilterInput ligado à URL", () => {
   it("a data digitada vai à URL depois da pausa e o campo a mantém depois do commit", async () => {
      render(<Filtro />);
      await digitar("2026-03-15");
      expect(campo().value).toBe("2026-03-15");
      expect(escritas).toHaveLength(0);

      await passar(400);
      expect(escritas.at(-1)).toBe("/rota?inicio=2026-03-15");

      await comitarEAguardar();
      expect(campo().value).toBe("2026-03-15");
   });

   it("data digitada e depois Limpar: depois do commit o campo volta ao default", async () => {
      render(<Filtro />);
      await digitar("2026-03-15");
      await passar(400);

      // A URL de volta ao default: `value` nunca mudou (continua PADRAO).
      await agir(() => fireEvent.click(screen.getByText("Limpar")));
      await comitarEAguardar();

      expect(campo().value).toBe(PADRAO);
   });

   it("data pendente e voltar no histórico: o campo acompanha a URL", async () => {
      render(<Filtro />);
      await digitar("2026-03-15");
      await passar(400);

      await agir(() => irPara(""));
      await comitarEAguardar();

      expect(campo().value).toBe(PADRAO);
   });

   it("quem digitou outra data enquanto a anterior viajava não é atropelado", async () => {
      render(<Filtro />);
      fireEvent.focus(campo());
      await digitar("2026-03-15");
      await passar(400);

      // Segue digitando com a navegação anterior ainda pendente.
      await digitar("2026-04-01");
      await comitarEAguardar();
      expect(campo().value).toBe("2026-04-01");

      await passar(400);
      expect(escritas.at(-1)).toBe("/rota?inicio=2026-04-01");
      await comitarEAguardar();
      expect(campo().value).toBe("2026-04-01");
   });

   it("data incompleta não vai à URL e o campo a mantém enquanto se digita", async () => {
      render(<Filtro />);
      fireEvent.focus(campo());
      await digitar("0002-06-01");
      await passar(400);

      expect(escritas).toHaveLength(0);
      expect(campo().value).toBe("0002-06-01");
   });

   it("URL nova por fora realinha o campo", async () => {
      render(<Filtro />);
      await agir(() => irPara("inicio=2026-02-02"));
      expect(campo().value).toBe("2026-02-02");
   });

   it("mudança externa com o campo em foco cancela a gravação agendada", async () => {
      render(<Filtro />);
      fireEvent.focus(campo());
      await digitar("2026-03-15");

      // Voltar/avançar antes da pausa: a URL vale, e a data digitada não pode
      // ser gravada por cima 400 ms depois.
      await agir(() => irPara("inicio=2026-02-02"));
      expect(campo().value).toBe("2026-02-02");
      await passar(1000);

      expect(escritas).toHaveLength(0);
      expect(campo().value).toBe("2026-02-02");
   });

   it("sair e voltar ao campo com a gravação pendente não desliga o realinhamento", async () => {
      render(<Filtro />);
      fireEvent.focus(campo());
      await digitar("2026-03-15");
      await passar(400);
      expect(escritas.at(-1)).toBe("/rota?inicio=2026-03-15");

      await agir(() => fireEvent.blur(campo()));
      await agir(() => fireEvent.focus(campo()));

      // A navegação é descartada e a URL fica no que era (`value` não muda):
      // o campo, que ainda mostra a data gravada, volta à URL.
      await agir(() => irPara(""));
      expect(campo().value).toBe(PADRAO);
   });

   it("sair do campo com a gravação agendada grava na hora, uma vez só", async () => {
      render(<Filtro />);
      fireEvent.focus(campo());
      await digitar("2026-03-15");

      await agir(() => fireEvent.blur(campo()));
      expect(escritas).toEqual(["/rota?inicio=2026-03-15"]);
      await passar(1000);
      expect(escritas).toHaveLength(1);

      await comitarEAguardar();
      expect(campo().value).toBe("2026-03-15");
   });

   it("sair do campo com data recusada volta ao vigente, sem gravar", async () => {
      render(<Filtro />);
      fireEvent.focus(campo());
      await digitar("0002-06-01");
      await agir(() => fireEvent.blur(campo()));

      expect(campo().value).toBe(PADRAO);
      expect(escritas).toHaveLength(0);
   });

   it("data recusada depois da pausa: sair do campo volta ao vigente", async () => {
      render(<Filtro />);
      fireEvent.focus(campo());
      await digitar("0002-06-01");
      await passar(400);
      expect(campo().value).toBe("0002-06-01");

      await agir(() => fireEvent.blur(campo()));
      expect(campo().value).toBe(PADRAO);
      expect(escritas).toHaveLength(0);
   });

   it("campo esvaziado volta ao vigente e descarta a gravação agendada", async () => {
      render(<Filtro />);
      fireEvent.focus(campo());
      await digitar("2026-03-15");
      await digitar("");

      expect(campo().value).toBe(PADRAO);
      await passar(1000);
      expect(escritas).toHaveLength(0);
   });

   it("campo esvaziado com a gravação a caminho, e sair dele: quando ela comita, o campo acompanha a URL", async () => {
      render(<Filtro />);
      fireEvent.focus(campo());
      await digitar("2026-03-15");
      await passar(400);
      await digitar("");
      expect(campo().value).toBe(PADRAO);

      await agir(() => fireEvent.blur(campo()));
      await comitarEAguardar();
      expect(campo().value).toBe("2026-03-15");
   });

   it("min e max não mudam com o foco no campo: o navegador apagaria o que foi teclado", () => {
      const tela = (min?: string) => (
         <DateFilterInput
            id="inicio"
            value=""
            min={min}
            onCommit={() => true}
         />
      );
      const { rerender } = render(tela());
      fireEvent.focus(campo());
      rerender(tela("2025-01-10"));
      expect(campo().min).toBe("");
      fireEvent.blur(campo());
      expect(campo().min).toBe("2025-01-10");
   });

   it("limpavel: esvaziar grava, data pela metade não", async () => {
      const gravar = vi.fn(() => true);
      render(
         <DateFilterInput
            id="inicio"
            value="2026-03-15"
            limpavel
            onCommit={gravar}
         />
      );
      fireEvent.focus(campo());
      const parcial = vi
         .spyOn(campo(), "validity", "get")
         .mockReturnValue({ badInput: true } as ValidityState);
      await digitar("");
      await passar(1000);
      expect(gravar).not.toHaveBeenCalled();

      parcial.mockRestore();
      await digitar("2026-03-16");
      await digitar("");
      expect(gravar).toHaveBeenLastCalledWith("");
   });
});
