import { useMemo, useState } from "react";
import { filterRows, roleOptionsFrom } from "../helpers/access";
import type { AccessRow } from "../helpers/types";

/** Estado dos filtros da lista: texto e perfil. */
export function useUserRoleFilter(rows: AccessRow[]) {
   const [filterName, setFilterName] = useState("");
   const [selectedRoleId, setRoleFilter] = useState<number | null>(null);

   // Só perfis presentes na lista (não o catálogo), com a contagem total —
   // a do texto não entra, para a opção não mudar a cada tecla.
   const roleOptions = useMemo(() => roleOptionsFrom(rows), [rows]);

   // O último usuário do perfil filtrado pode sumir (remoção/refetch): sem
   // a opção o select ficaria sem valor e a tabela vazia, sem saída óbvia.
   const roleFilter = roleOptions.some((o) => o.id === selectedRoleId)
      ? selectedRoleId
      : null;

   // O id guardado não "ressuscita": se o perfil sumiu da lista, zera o estado
   // em vez de só mascarar a derivação. Ajuste no render.
   if (selectedRoleId !== null && roleFilter === null) {
      setRoleFilter(null);
   }

   const filteredRows = useMemo(
      () => filterRows(rows, filterName, roleFilter),
      [rows, filterName, roleFilter]
   );

   function clearFilters() {
      setFilterName("");
      setRoleFilter(null);
   }

   return {
      filterName,
      setFilterName,
      roleFilter,
      setRoleFilter,
      roleOptions,
      clearFilters,
      filteredRows,
   };
}
