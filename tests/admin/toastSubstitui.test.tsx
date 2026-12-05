// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { ToastProvider, useToast } from "@/app/context/toast";
import { toastSucesso } from "utils/toastSucesso";

const PENDENCIA =
   "Soldo criado com sucesso\nMissões sem valor vigente:\n- OS 12";

function Disparar() {
   const { push } = useToast();
   return (
      <>
         <button onClick={() => push(toastSucesso(PENDENCIA, "x"))}>
            pendencia
         </button>
         <button onClick={() => push({ message: "outro", duration: 0 })}>
            comum
         </button>
      </>
   );
}

afterEach(cleanup);

describe("Toast de pendência não empilha", () => {
   it("duas escritas com pendência deixam um único aviso", () => {
      render(
         <ToastProvider>
            <Disparar />
         </ToastProvider>
      );
      act(() => screen.getByText("pendencia").click());
      act(() => screen.getByText("pendencia").click());
      expect(screen.getAllByRole("alert")).toHaveLength(1);
      expect(screen.getAllByText("Concluído com pendências")).toHaveLength(1);
   });

   it("toast sem key continua empilhando", () => {
      render(
         <ToastProvider>
            <Disparar />
         </ToastProvider>
      );
      act(() => screen.getByText("comum").click());
      act(() => screen.getByText("comum").click());
      act(() => screen.getByText("pendencia").click());
      expect(screen.getAllByRole("alert")).toHaveLength(3);
   });
});
