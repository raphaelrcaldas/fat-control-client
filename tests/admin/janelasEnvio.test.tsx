// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("@/app/(home)/context/toast", () => ({}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));

import SoldoFormModal from "@/app/(home)/admin/soldos/components/SoldoFormModal";

afterEach(cleanup);

const esc = () => fireEvent.keyDown(document.body, { key: "Escape" });

describe("janela não fecha durante o envio", () => {
   const janela = (submitting: boolean, onClose: () => void) => (
      <SoldoFormModal
         show
         editingSoldo={null}
         submitting={submitting}
         onClose={onClose}
         onSubmit={async () => {}}
      />
   );

   it("soldo: Esc e X só fecham fora do envio", () => {
      const onClose = vi.fn();
      const { rerender } = render(janela(true, onClose));
      esc();
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.queryByLabelText("Close")).toBeNull();

      rerender(janela(false, onClose));
      esc();
      expect(onClose).toHaveBeenCalledTimes(1);
      screen.getByLabelText("Close");
   });
});
