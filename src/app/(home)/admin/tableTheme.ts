/**
 * Tema das tabelas do Admin, compartilhado pelas listas e skeletons. O Flowbite
 * resolve o `base` com twMerge: só a fonte e o padding lateral mudam, o `py-2`
 * continua vindo do tema global.
 */
export const ADMIN_TABLE_THEME = {
   root: { base: "text-xs" },
   head: { cell: { base: "px-3 sm:px-5" } },
   body: { cell: { base: "px-3 sm:px-5" } },
};
