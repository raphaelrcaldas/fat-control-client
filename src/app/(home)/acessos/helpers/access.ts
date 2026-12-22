import { getRoleTheme } from "@/constants/admin/roles";
import type { UserWithRole } from "services/routes/security/roles";
import type { AccessRow } from "./types";

export function roleLabel(roleName: string): string {
   return getRoleTheme(roleName).label ?? roleName;
}

export function isAdminRole(role: { name: string }): boolean {
   return role.name.toLowerCase() === "admin";
}

export function sameIds(a: number[], b: number[]): boolean {
   return a.length === b.length && a.every((id) => b.includes(id));
}

/** Junta os vínculos por militar e organização, preservando a ordem de entrada. */
export function groupAccess(links: UserWithRole[]): AccessRow[] {
   const rows = new Map<string, AccessRow>();
   for (const link of links) {
      const key = `${link.user.id}-${link.organizacao_id ?? "sys"}`;
      const row = rows.get(key);
      if (row) row.roles.push(link.role);
      else
         rows.set(key, {
            key,
            user: link.user,
            organizacaoId: link.organizacao_id,
            roles: [link.role],
         });
   }
   for (const row of rows.values()) {
      row.roles.sort((a, b) =>
         roleLabel(a.name).localeCompare(roleLabel(b.name))
      );
   }
   return [...rows.values()];
}

/** Perfil presente na lista, com quantos usuários o têm. */
export interface RoleFilterOption {
   id: number;
   name: string;
   count: number;
}

export function roleOptionsFrom(rows: AccessRow[]): RoleFilterOption[] {
   const byId = new Map<number, RoleFilterOption>();
   for (const row of rows) {
      for (const role of row.roles) {
         const option = byId.get(role.id);
         if (option) option.count += 1;
         else byId.set(role.id, { id: role.id, name: role.name, count: 1 });
      }
   }
   return [...byId.values()].sort((a, b) =>
      roleLabel(a.name).localeCompare(roleLabel(b.name))
   );
}

/** Texto (posto, nome ou perfil) e perfil que o usuário tem, combinados em E. */
export function filterRows(
   rows: AccessRow[],
   text: string,
   roleId: number | null
): AccessRow[] {
   const input = text.trim().toLowerCase();
   if (!input && roleId === null) return rows;

   return rows.filter((row) => {
      if (roleId !== null && !row.roles.some((r) => r.id === roleId)) {
         return false;
      }
      if (!input) return true;
      return [
         row.user.nome_guerra,
         row.user.p_g,
         ...row.roles.flatMap((r) => [r.name, roleLabel(r.name)]),
      ].some((value) => (value ?? "").toLowerCase().includes(input));
   });
}
