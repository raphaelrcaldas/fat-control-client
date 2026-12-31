// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Table, TableBody } from "@/components/ui/table";

const abriu = vi.hoisted(() => () => "Janela aberta");
vi.mock(
   "@/app/(home)/cegep/missoes/registros/components/missionDetail/militar/formMilitar",
   () => ({ FormMilitar: abriu })
);
vi.mock(
   "@/app/(home)/cegep/missoes/registros/components/missionDetail/pernoite/formPernoite",
   () => ({ FormPernoite: abriu })
);

import { MissionMilitar } from "@/app/(home)/cegep/missoes/registros/components/missionDetail/militar/missionMilitar";
import { MissionPernoite } from "@/app/(home)/cegep/missoes/registros/components/missionDetail/pernoite/missionPernoite";
import { LinhaRow } from "@/app/(home)/cegep/comiss/propostas/[id]/components/LinhaRow";

afterEach(cleanup);

// O `fieldset` do envio não desabilita `div` e `tr`, nem barra o clique no texto
// dentro do botão.
describe("cartões clicáveis durante o envio", () => {
   it.each([
      [true, 0],
      [false, 1],
   ])("militar, com envio=%s", (enviando, vezes) => {
      render(
         <fieldset disabled={enviando}>
            <MissionMilitar
               edit
               mils={[]}
               setMils={() => {}}
               periodo={{
                  afast: "",
                  regres: "",
                  meia_diaria_regresso: false,
               }}
               userMis={
                  { sit: "g", p_g: "cb", user: { nome_guerra: "ana" } } as never
               }
            />
         </fieldset>
      );
      expect(
         screen.getByRole("button", { name: /Editar cb ana/ })
      ).toBeTruthy();
      fireEvent.click(screen.getByText("ana"));
      expect(screen.queryAllByText("Janela aberta")).toHaveLength(vezes);
   });

   it.each([
      [true, 0],
      [false, 1],
   ])("pernoite, com envio=%s", (enviando, vezes) => {
      render(
         <fieldset disabled={enviando}>
            <MissionPernoite
               edit
               pnts={[]}
               setPnts={() => {}}
               afast=""
               regres=""
               regraMeiaDiaria={null as never}
               pnt={
                  {
                     data_ini: "2026-03-01",
                     data_fim: "2026-03-02",
                     cidade: { nome: "Recife", uf: "PE" },
                  } as never
               }
            />
         </fieldset>
      );
      const cartao = screen.getByRole("button", { name: /Editar pernoite/ });
      fireEvent.keyDown(cartao, { key: "Enter" });
      fireEvent.click(cartao);
      expect(screen.queryAllByText("Janela aberta")).toHaveLength(vezes);
   });

   it.each([
      [true, 0],
      [false, 1],
   ])("linha da proposta, com envio=%s", (enviando, vezes) => {
      const onEdit = vi.fn();
      render(
         <fieldset disabled={enviando}>
            <Table>
               <TableBody>
                  <LinhaRow
                     linha={
                        {
                           localId: "l1",
                           data_ab: "2026-03-01",
                           data_fc: "2026-06-01",
                           qtd_ab: 1,
                           qtd_fc: 1,
                           base_ab: 1,
                           base_fc: 1,
                           user: { nome_guerra: "ana", p_g: "cb" },
                        } as never
                     }
                     anoSelecionado={2026}
                     onEdit={onEdit}
                     onRemove={() => {}}
                     podeEditar
                  />
               </TableBody>
            </Table>
         </fieldset>
      );
      fireEvent.click(screen.getAllByRole("cell").at(-1)!);
      expect(onEdit).toHaveBeenCalledTimes(vezes);
   });
});
