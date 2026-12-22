import { describe, expect, it } from "vitest";
import { getRoleTheme } from "@/constants/admin/roles";
import type { UserWithRole } from "services/routes/security/roles";
import {
   filterRows,
   groupAccess,
   roleLabel,
   roleOptionsFrom,
   sameIds,
} from "@/app/(home)/acessos/helpers/access";

const OPS = { id: 2, name: "ops_avancado", description: "" };
const INTEL = { id: 3, name: "inteligencia", description: "" };

function link(
   userId: number,
   nome_guerra: string,
   role: UserWithRole["role"],
   organizacao_id: string | null = "11gt"
) {
   return {
      role,
      user: { id: userId, nome_guerra, p_g: "cp" },
      organizacao_id,
   } as UserWithRole;
}

const rows = groupAccess([
   link(1, "klein", OPS),
   link(2, "alves", OPS),
   link(1, "klein", INTEL),
   link(1, "klein", OPS, null),
]);

describe("rótulo do perfil", () => {
   it("usa o rótulo do tema e, sem tema, o próprio nome", () => {
      expect(roleLabel("ops_avancado")).toBe("Operações Avançado");
      expect(roleLabel("perfil_novo")).toBe("perfil_novo");
   });

   it.each(["default", "constructor", "__proto__"])(
      "%s é um nome comum, com rótulo e cor neutra",
      (name) => {
         const theme = getRoleTheme(name);
         expect(theme.label).toBe(name);
         expect(theme.bg).toBe(getRoleTheme("perfil_novo").bg);
      }
   );

   it("ignora caixa ao achar o tema", () => {
      expect(roleLabel("ADMIN")).toBe("Administrador");
   });
});

describe("agrupamento", () => {
   it("junta por militar e organização, na ordem de entrada", () => {
      expect(rows.map((r) => r.key)).toEqual(["1-11gt", "2-11gt", "1-sys"]);
      expect(rows[0].roles.map((r) => r.name)).toEqual([
         "inteligencia",
         "ops_avancado",
      ]);
   });

   it("conta usuários por perfil", () => {
      expect(roleOptionsFrom(rows).map((o) => [o.name, o.count])).toEqual([
         ["inteligencia", 1],
         ["ops_avancado", 3],
      ]);
   });
});

describe("filtro", () => {
   const keys = (text: string, roleId: number | null = null) =>
      filterRows(rows, text, roleId).map((r) => r.key);

   it("traz quem tem o perfil, mesmo acumulando", () => {
      expect(keys("", INTEL.id)).toEqual(["1-11gt"]);
      expect(keys("", OPS.id)).toHaveLength(3);
   });

   it("busca por nome, posto, nome técnico ou rótulo do perfil", () => {
      expect(keys("alv")).toEqual(["2-11gt"]);
      expect(keys("cp")).toHaveLength(3);
      expect(keys("inteligência")).toEqual(["1-11gt"]);
      expect(keys("ops_av")).toHaveLength(3);
      expect(keys("alves", INTEL.id)).toEqual([]);
   });
});

describe("sameIds", () => {
   it("ignora a ordem", () => {
      expect(sameIds([1, 2], [2, 1])).toBe(true);
      expect(sameIds([1], [1, 2])).toBe(false);
   });
});
