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
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";
import { EtapasFilterPanel } from "@/app/(home)/estatistica/etapas/components/EtapasFilterPanel";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/estatistica/etapas"
   )
);
vi.mock("@/hooks/queries", () => ({ useFuncoes: () => ({ funcoes: [] }) }));

beforeEach(() => reiniciar());
afterEach(cleanup);

const esfAerOptions = [
   { value: "1", label: "Instrução" },
   { value: "2", label: "Adestramento" },
];

// Painel ligado à URL como a tela: o esforço aéreo vem de `useSearchParams`, a
// escolha grava por `router.replace` e o valor exibido (otimista) é do pai —
// no app, `useEtapasFilters`.
function Painel() {
   const router = useRouter();
   const sp = useSearchParams();
   const [esfAerId, escolherEsfAer] = useEscolhaDaUrl(
      sp.get("esf_aer_id") ?? "",
      (v) =>
         router.replace(
            v ? `/estatistica/etapas?esf_aer_id=${v}` : "/estatistica/etapas"
         )
   );
   return (
      <EtapasFilterPanel
         dataIni="2026-01-01"
         dataFim="2026-02-01"
         anv={[]}
         tipoMissao={[]}
         esfAerId={esfAerId}
         filterOrigem=""
         setFilterOrigem={() => {}}
         filterDestino=""
         setFilterDestino={() => {}}
         filterTrip=""
         setFilterTrip={() => {}}
         filterFuncao=""
         onFuncaoChange={() => {}}
         onEsfAerChange={escolherEsfAer}
         esfAerOptions={esfAerOptions}
         aeronaveOptions={[]}
         tipoMissaoOptions={[]}
         onDataIniChange={() => true}
         onDataFimChange={() => true}
         onMultiSelectChange={() => {}}
         hasActiveFilters={false}
         onClearFilters={() => {}}
      />
   );
}

const campo = () => document.getElementById("filtro-esf-aer")!;
const agir = (fn: () => void) => act(async () => fn());

describe("estatistica/etapas — esforço aéreo com a URL pendente", () => {
   it("mostra a escolha na hora e depois do commit", async () => {
      render(<Painel />);

      await agir(() => fireEvent.click(campo()));
      await agir(() =>
         fireEvent.click(screen.getByRole("option", { name: "Adestramento" }))
      );
      expect(escritas.at(-1)).toBe("/estatistica/etapas?esf_aer_id=2");
      expect(campo().textContent).toContain("Adestramento");

      await comitarEAguardar();
      expect(campo().textContent).toContain("Adestramento");
   });

   it("URL nova por fora realinha o campo", async () => {
      render(<Painel />);
      await agir(() => fireEvent.click(campo()));
      await agir(() =>
         fireEvent.click(screen.getByRole("option", { name: "Adestramento" }))
      );

      await agir(() => irPara("esf_aer_id=1"));
      expect(campo().textContent).toContain("Instrução");
   });

   it("escolha e depois a URL volta ao que era (Limpar): o campo volta ao default", async () => {
      render(<Painel />);
      await agir(() => fireEvent.click(campo()));
      await agir(() =>
         fireEvent.click(screen.getByRole("option", { name: "Adestramento" }))
      );

      await agir(() => irPara(""));
      await comitarEAguardar();
      expect(campo().textContent).not.toContain("Adestramento");
   });
});
