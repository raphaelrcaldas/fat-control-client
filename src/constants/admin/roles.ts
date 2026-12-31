/**
 * Configuração de temas para roles/perfis de usuário
 */

import type { PermissionDetail } from "services/routes/security/roles";

export interface RoleTheme {
   bg: string;
   text: string;
   label?: string;
}

export const ROLE_THEMES: Record<string, RoleTheme> = {
   admin: {
      bg: "bg-red-100",
      text: "text-red-700",
      label: "Administrador",
   },
   aeromed: {
      bg: "bg-teal-100",
      text: "text-teal-700",
      label: "Aeromédica",
   },
   apoio_avancado: {
      bg: "bg-blue-100",
      text: "text-blue-700",
      label: "Apoio Avançado",
   },
   apoio_basico: {
      bg: "bg-blue-100",
      text: "text-blue-700",
      label: "Apoio Básico",
   },
   ops_avancado: {
      bg: "bg-orange-100",
      text: "text-orange-700",
      label: "Operações Avançado",
   },
   ops_basico: {
      bg: "bg-orange-100",
      text: "text-orange-700",
      label: "Operações Básico",
   },
   chefe_op: {
      bg: "bg-orange-100",
      text: "text-orange-700",
      label: "Chefe de Operações",
   },
   dout_avancado: {
      bg: "bg-green-100",
      text: "text-green-700",
      label: "Doutrina Avançado",
   },
   inteligencia: {
      bg: "bg-purple-100",
      text: "text-purple-700",
      label: "Inteligência",
   },
   seg_voo: {
      bg: "bg-amber-100",
      text: "text-amber-700",
      label: "Segurança de Voo",
   },
   default: {
      bg: "bg-gray-100",
      text: "text-gray-700",
   },
};

/**
 * Retorna o tema de um role baseado no nome
 */
export function getRoleTheme(roleName: string): RoleTheme {
   const normalized = roleName.toLowerCase().trim();
   // Perfil sem tema cadastrado: cor neutra e o próprio nome como rótulo
   // O nome é livre: `default` e `constructor` não podem cair na chave interna
   return normalized !== "default" && Object.hasOwn(ROLE_THEMES, normalized)
      ? ROLE_THEMES[normalized]
      : { ...ROLE_THEMES.default, label: roleName };
}

/**
 * Tema suave para o chip de uma permissão, derivado da semântica da ação
 * (CRUD). Ações desconhecidas caem no tema neutro.
 */
export interface ActionChipTheme {
   bg: string;
   text: string;
   border: string;
}

const ACTION_CHIP_THEMES: { keywords: string[]; theme: ActionChipTheme }[] = [
   {
      keywords: ["create", "add", "novo", "nova"],
      theme: {
         bg: "bg-emerald-50",
         text: "text-emerald-700",
         border: "border-emerald-200",
      },
   },
   {
      keywords: ["read", "view", "list", "get", "consultar"],
      theme: {
         bg: "bg-blue-50",
         text: "text-blue-700",
         border: "border-blue-200",
      },
   },
   {
      keywords: ["update", "edit", "editar"],
      theme: {
         bg: "bg-amber-50",
         text: "text-amber-700",
         border: "border-amber-200",
      },
   },
   {
      keywords: ["delete", "remove", "excluir"],
      theme: {
         bg: "bg-rose-50",
         text: "text-rose-700",
         border: "border-rose-200",
      },
   },
];

const DEFAULT_ACTION_CHIP_THEME: ActionChipTheme = {
   bg: "bg-gray-100",
   text: "text-gray-700",
   border: "border-gray-200",
};

export function getActionChipTheme(action: string): ActionChipTheme {
   const normalized = action.toLowerCase().trim();
   const match = ACTION_CHIP_THEMES.find((entry) =>
      entry.keywords.some((keyword) => normalized.includes(keyword))
   );
   return match?.theme ?? DEFAULT_ACTION_CHIP_THEME;
}

// Ordem semântica de exibição das ações (CRUD). Ações fora desta lista
// entram ao final, em ordem alfabética.
const ACTION_SORT_ORDER = [
   "read",
   "view",
   "list",
   "get",
   "consultar",
   "create",
   "add",
   "novo",
   "nova",
   "update",
   "edit",
   "editar",
   "delete",
   "remove",
   "excluir",
];

function getActionSortIndex(action: string): number {
   const normalized = action.toLowerCase().trim();
   const index = ACTION_SORT_ORDER.findIndex((keyword) =>
      normalized.includes(keyword)
   );
   return index === -1 ? ACTION_SORT_ORDER.length : index;
}

/**
 * Comparador para ordenar permissões pela semântica da ação (CRUD),
 * com desempate alfabético.
 */
export function compareActions(a: string, b: string): number {
   const diff = getActionSortIndex(a) - getActionSortIndex(b);
   return diff !== 0 ? diff : a.localeCompare(b);
}

/**
 * Agrupa permissões por recurso (deduplicando por id), ordena as ações de cada
 * grupo pela semântica CRUD (compareActions) e os recursos alfabeticamente.
 */
export function groupPermissionsByResource(
   permissions: PermissionDetail[]
): Record<string, PermissionDetail[]> {
   const seen = new Set<number>();
   const grouped: Record<string, PermissionDetail[]> = {};
   permissions.forEach((p) => {
      if (seen.has(p.id)) return;
      seen.add(p.id);
      (grouped[p.resource] ??= []).push(p);
   });
   Object.values(grouped).forEach((perms) =>
      perms.sort((a, b) => compareActions(a.action, b.action))
   );
   return Object.fromEntries(
      Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b))
   );
}
