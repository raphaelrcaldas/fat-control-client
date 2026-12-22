// @vitest-environment jsdom

// Ações da lista de duplas: cada uma segue a permissão que a API cobra.

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import { DuplaCard } from "@/app/(home)/instrucao/simulador/components/DuplasList/DuplaCard";
import type { Dupla } from "@/app/(home)/instrucao/simulador/types";

const mocks = vi.hoisted(() => ({ perms: [] as string[] }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({
      roles: ["perfil_teste"],
      perms: mocks.perms.map((name) => ({
         resource: "estatistica.etapas",
         name,
      })),
   }),
}));
vi.mock("@/hooks/queries", () => ({
   useFuncoes: () => ({ codigos: [], colors: () => ({ badge: "" }) }),
}));

afterEach(cleanup);

const etapa = {
   id: 1,
   data: "2026-09-10",
   origem: "SBGL",
   destino: "SBGL",
   dep: "10:00:00",
   arr: "11:00:00",
   tvoo: 60,
   sagem: true,
   parte1: true,
   tripulantes: [],
};

function abrir(perms: string[], etapas: unknown[] = []) {
   mocks.perms = perms;
   render(
      <DuplaCard
         dupla={
            { key: "1", missaoId: 1, pilots: [], etapas } as unknown as Dupla
         }
         onDeleteDupla={vi.fn()}
         isDeletingDupla={false}
      />
   );
}
const existe = (texto: string) => screen.queryByTitle(texto) !== null;

describe("DuplaCard", () => {
   it("excluir a dupla exige delete", () => {
      abrir(["view", "create", "update"]);
      expect(existe("Excluir dupla")).toBe(false);
      cleanup();
      abrir(["delete"]);
      expect(existe("Excluir dupla")).toBe(true);
   });

   it("adicionar sessão exige update e create", () => {
      for (const perms of [["view"], ["create"], ["update"]]) {
         abrir(perms);
         expect(screen.queryByText("Adicionar primeira sessão")).toBeNull();
         cleanup();
      }
      abrir(["create", "update"]);
      expect(screen.getByText("Adicionar primeira sessão")).toBeTruthy();
   });

   it("editar sessão exige update", () => {
      abrir(["view", "create", "delete"], [etapa]);
      expect(
         screen.getByText("SBGL", { selector: "td:nth-child(2)" })
      ).toBeTruthy();
      expect(existe("Editar sessão")).toBe(false);
      cleanup();
      abrir(["update"], [etapa]);
      expect(existe("Editar sessão")).toBe(true);
   });
});
