// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const auth = vi.hoisted(() => ({
   user: { id: 1 },
   roles: ["user"],
   perms: [] as { resource: string; name: string }[],
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => auth }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: vi.fn(), vaiParaHref: true }),
}));
vi.mock("@/app/(home)/cegep/comiss/components/detail/useComissExport", () => ({
   useComissExport: () => ({ exporting: null }),
}));
vi.mock("@/app/(home)/cegep/comiss/components/detail/useComissDelete", () => ({
   useComissDelete: () => ({}),
}));

import { ComissPage } from "@/app/(home)/cegep/comiss/components/ComissPage";
import type { ComissWithMiss } from "services/routes/cegep/comiss";

const posto = { short: "2S", mid: "2º Sgt" };
const detail = {
   id: 1,
   user: { id: 7, p_g: "2S", posto, nome_guerra: "a", nome_completo: "a" },
   status: "aberto",
   data_ab: "2026-01-01",
   data_fc: "2026-02-01",
   dias_cumprir: 10,
   dias_comp: 0,
   completude: 0,
   missoes: [],
   logs: [],
} as unknown as ComissWithMiss;

afterEach(cleanup);

it.each([
   ["create", 0],
   ["export", 2],
])("com só `%s`, mostra %i botões de exportar", (name, total) => {
   auth.perms = [{ resource: "cegep.comiss", name }];
   render(<ComissPage detail={detail} onEdit={vi.fn()} onClose={vi.fn()} />);
   expect(
      screen.queryAllByRole("button", { name: /Planilha|Apostila/ })
   ).toHaveLength(total);
});
