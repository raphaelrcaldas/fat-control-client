// @vitest-environment jsdom

/**
 * Visibilidade do menu por perfil — 12 grupos de topo, 8 deles com filhos
 * gateados por recurso.
 *
 * Usa os hooks REAIS (`usePermBased`, `useRoleBased`) via `renderHook`, e
 * não uma reimplementação do predicado no fixture. A primeira versão deste
 * arquivo imitava `hasRole` à mão e errou: esqueceu que ele também tem
 * bypass de admin. Fixture que copia a regra é a mesma duplicata que esta
 * camada inteira existe para combater — por isso paga-se o jsdom aqui.
 *
 * As permissões são SINTÉTICAS, não as concessões reais do banco. O que as
 * roles de verdade enxergam é dado por ambiente (DEV e PROD divergem, e
 * editar uma role pela tela mudaria o resultado) — isso vira relatório
 * (`npm run rbac:matriz`), não assert. Aqui trava-se a LÓGICA.
 */

import { describe, it, expect, vi, afterEach } from "vitest";
import type { IconType } from "react-icons";
import { renderHook, cleanup } from "@testing-library/react";

const useAuthMock = vi.fn();
vi.mock("@/app/context/auth", () => ({
   useAuth: () => useAuthMock(),
}));

const { navItems } = await import("@/app/(home)/components/layout/navItems");
const { filtrarNavItems } =
   await import("@/app/(home)/components/layout/filtrarNavItems");
const { usePermBased } = await import("@/app/(home)/hooks/usePermBased");
const { useRoleBased } = await import("@/app/(home)/hooks/useRoleBased");

interface Perm {
   resource: string;
   name: string;
}

afterEach(cleanup);

/** Monta o contexto de filtro a partir dos hooks de produção. */
function ctx(opts: {
   role?: string | string[];
   perms?: Perm[];
   isSystemContext?: boolean;
}) {
   const { role = "algum_perfil", perms = [], isSystemContext = false } = opts;
   useAuthMock.mockReturnValue({ roles: [role].flat(), perms });

   const { hasPerm } = renderHook(() => usePermBased()).result.current;
   const { hasRole } = renderHook(() => useRoleBased()).result.current;

   return { hasPerm, hasRole, isSystemContext };
}

const labels = (itens: ReturnType<typeof filtrarNavItems>) =>
   itens.map((i) => i.label);

const filhos = (itens: ReturnType<typeof filtrarNavItems>, grupo: string) =>
   itens.find((i) => i.label === grupo)?.children?.map((c) => c.label) ?? [];

describe("escopo system × tenant", () => {
   it("dentro de uma org, item de sistema não aparece", () => {
      const visiveis = labels(
         filtrarNavItems(navItems, ctx({ role: "admin" }))
      );

      expect(visiveis).toContain("Início");
      expect(visiveis).not.toContain("Admin");
   });

   it("no contexto Sistema, item de unidade não aparece", () => {
      const visiveis = labels(
         filtrarNavItems(
            navItems,
            ctx({ role: "admin", isSystemContext: true })
         )
      );

      expect(visiveis).toContain("Admin");
      expect(visiveis).not.toContain("Operações");
   });

   it("item `shared` aparece nos dois contextos", () => {
      for (const isSystemContext of [false, true]) {
         const visiveis = labels(
            filtrarNavItems(navItems, ctx({ role: "admin", isSystemContext }))
         );
         expect(visiveis).toContain("Início");
      }
   });
});

describe("gate por permissão nos filhos", () => {
   it("admin vê todos os filhos de Operações (bypass)", () => {
      const todos = filhos(
         filtrarNavItems(navItems, ctx({ role: "admin" })),
         "Operações"
      );

      expect(todos.length).toBeGreaterThan(5);
   });

   it("uma permissão só revela exatamente um filho", () => {
      const visiveis = filtrarNavItems(
         navItems,
         ctx({
            role: "ops_basico",
            perms: [{ resource: "ops.tripulantes", name: "view" }],
         })
      );

      expect(filhos(visiveis, "Operações")).toEqual(["Tripulantes"]);
   });

   it("ação errada não revela o filho", () => {
      const visiveis = filtrarNavItems(
         navItems,
         ctx({
            role: "ops_basico",
            perms: [{ resource: "ops.tripulantes", name: "delete" }],
         })
      );

      expect(filhos(visiveis, "Operações")).not.toContain("Tripulantes");
   });

   it("grupo sem nenhum filho visível some inteiro", () => {
      // Não basta esvaziar: um collapse vazio deixaria um acordeão morto.
      const visiveis = labels(
         filtrarNavItems(navItems, ctx({ role: "ops_basico", perms: [] }))
      );

      expect(visiveis).not.toContain("Operações");
      expect(visiveis).not.toContain("Estatística");
   });

   it("role sem permissão nenhuma fica só com o que não é gateado", () => {
      const visiveis = labels(
         filtrarNavItems(navItems, ctx({ role: "sem_nada", perms: [] }))
      );

      expect(visiveis).toEqual(["Início"]);
   });
});

describe("o nome do perfil não decide o menu", () => {
   // Perfil criado pela tela tem nome que o código não conhece: o que vale é
   // a permissão. Só `admin` continua sendo gate por nome.
   const comPerm = (resource: string) =>
      filtrarNavItems(
         navItems,
         ctx({
            role: "perfil_novo",
            perms: [{ resource, name: "view" }],
         })
      );

   it("a permissão do filho basta para revelar Operações e Pessoal", () => {
      expect(filhos(comPerm("ops.tripulantes"), "Operações")).toEqual([
         "Tripulantes",
      ]);
      expect(filhos(comPerm("cegep.comiss"), "Pessoal")).toEqual([
         "Comissionamento",
      ]);
   });

   it("Usuários exige `users.view`", () => {
      expect(labels(comPerm("users"))).toContain("Usuários");

      // `apoio_basico` estava na lista de nomes sem ter a permissão: o item
      // aparecia e a API recusava a tela.
      const semPerm = filtrarNavItems(navItems, ctx({ role: "apoio_basico" }));
      expect(labels(semPerm)).not.toContain("Usuários");
   });

   it("`admin` acumulado com outro perfil vê a administração", () => {
      const visiveis = labels(
         filtrarNavItems(navItems, ctx({ role: ["perfil_novo", "admin"] }))
      );

      expect(visiveis).toContain("Controle de Acesso");
      expect(visiveis).toContain("Configurações");
   });

   it("sem perfil nenhum, não vê a administração", () => {
      const visiveis = labels(filtrarNavItems(navItems, ctx({ role: [] })));

      expect(visiveis).toEqual(["Início"]);
   });

   it("itens de administração seguem só para admin", () => {
      const visiveis = labels(comPerm("users"));

      expect(visiveis).not.toContain("Controle de Acesso");
      expect(visiveis).not.toContain("Configurações");

      // No contexto Sistema, senão o `scope` esconderia o grupo sozinho.
      const noSistema = labels(
         filtrarNavItems(
            navItems,
            ctx({ role: "perfil_novo", isSystemContext: true })
         )
      );
      expect(noSistema).not.toContain("Admin");
   });
});

describe("gate por permissão no item de topo", () => {
   /**
    * Fixture SINTÉTICO, ao contrário do resto do arquivo: trava a lógica sem
    * depender de qual item de topo real usa `resource` (hoje, "Usuários").
    * Ela é a guarda que impede um item de topo gateado de abrir uma tela que
    * o endpoint recusa.
    */
   const soTopoGateado = [
      {
         type: "item",
         icon: (() => null) as unknown as IconType,
         label: "Fixture",
         path: "/fixture",
         resource: "ops.tripulantes",
         permission: "view",
      },
   ] as unknown as typeof navItems;

   it("item de topo com `resource` some sem a permissão", () => {
      const visiveis = labels(
         filtrarNavItems(soTopoGateado, ctx({ perms: [] }))
      );

      expect(visiveis).not.toContain("Fixture");
   });

   it("a permissão do recurso revela o item de topo", () => {
      const visiveis = labels(
         filtrarNavItems(
            soTopoGateado,
            ctx({ perms: [{ resource: "ops.tripulantes", name: "view" }] })
         )
      );

      expect(visiveis).toContain("Fixture");
   });
});

describe("invariantes da estrutura de navItems", () => {
   const todosOsFilhos = navItems.flatMap((i) =>
      "children" in i && i.children
         ? i.children.map((c) => ({ grupo: i.label, ...c }))
         : []
   );

   it("nenhum filho combina `resource` e `roles`", () => {
      // Armadilha silenciosa: o filtro checa `resource` PRIMEIRO e retorna,
      // então um filho com os dois nunca teria o `roles` avaliado — o gate
      // por role seria decorativo. Enquanto ninguém combina os dois, o
      // atalho é seguro; esta guarda avisa no dia em que alguém combinar.
      const ambos = todosOsFilhos.filter(
         (c) =>
            "resource" in c &&
            c.resource &&
            "roles" in c &&
            Array.isArray(c.roles) &&
            c.roles.length > 0
      );

      expect(ambos.map((c) => `${c.grupo} > ${c.label}`)).toEqual([]);
   });

   it("todo filho com `resource` tem `permission`", () => {
      // `hasPerm` LIBERA quando falta um dos dois. Um filho com `resource`
      // e sem `permission` ficaria visível para todo mundo, parecendo
      // gateado.
      const capengas = todosOsFilhos.filter(
         (c) => "resource" in c && c.resource && !("permission" in c)
      );

      expect(capengas.map((c) => `${c.grupo} > ${c.label}`)).toEqual([]);
   });

   it("todo grupo `collapse` tem pelo menos um filho", () => {
      const vazios = navItems.filter(
         (i) =>
            i.type === "collapse" && (!("children" in i) || !i.children?.length)
      );

      expect(vazios.map((i) => i.label)).toEqual([]);
   });
});
