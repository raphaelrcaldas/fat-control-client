"use client";

import { useState, type AriaAttributes } from "react";
import { HiOutlineUser } from "react-icons/hi";

import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { CampoBusca } from "@/components/busca/CampoBusca";
import { useUserSearch } from "@/hooks/queries";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import type { UserPublic } from "services/routes/users";

export const nomeDoMilitar = (user: UserPublic) =>
   `${user.p_g} ${user.nome_guerra}`.toUpperCase();

/** Escolha de militar, com a busca no próprio campo. */
export function CampoMilitar({
   value,
   onChange,
   jaIncluidos = [],
   ...props
}: AriaAttributes & {
   id?: string;
   value: UserPublic | null;
   onChange: (user: UserPublic) => void;
   /** Já escolhidos antes: vão para o fim da lista e não se escolhem de novo. */
   jaIncluidos?: number[];
}) {
   const [aberto, setAberto] = useState(false);
   const [termo, setTermo] = useState("");
   // A busca lê GET /users/, que exige `users.view`.
   const podeBuscar = usePermBased().hasPerm("users", "view");

   const digitado = termo.trim();
   const buscado = useDebouncedValue(digitado, 300);
   // O digitado também conta: apagado o termo, a lista dele não se escolhe.
   const canSearch =
      podeBuscar && aberto && digitado.length >= 2 && buscado.length >= 2;
   const { data, isFetching, isError, isPlaceholderData, refetch } =
      useUserSearch(canSearch ? buscado : "");
   // Sem busca, o `keepPreviousData` ainda entregaria a lista anterior.
   const incluido = (u: UserPublic) => jaIncluidos.includes(u.id);
   const items = (canSearch ? (data?.items ?? []) : []).toSorted(
      (a, b) => Number(incluido(a)) - Number(incluido(b))
   );

   return (
      <CampoBusca<UserPublic>
         {...props}
         value={value}
         onChange={onChange}
         placeholder="Buscar pelo nome…"
         icon={HiOutlineUser}
         aberto={aberto}
         onOpenChange={setAberto}
         onTermoChange={setTermo}
         grupos={items.length ? [{ rotulo: "", items }] : []}
         nomeDoItem={nomeDoMilitar}
         chaveDoItem={(u) => u.id}
         itemDesabilitado={incluido}
         classeDoItem={(u) =>
            incluido(u) ? "cursor-not-allowed opacity-60" : undefined
         }
         isError={canSearch && isError}
         isFetching={canSearch && isFetching}
         desatualizada={
            podeBuscar &&
            digitado.length >= 2 &&
            (buscado !== digitado || isPlaceholderData)
         }
         onRetry={refetch}
         textoFalha="Não foi possível buscar os militares"
         textoDesatualizado="Não foi possível atualizar a busca"
         textoVazio={
            !podeBuscar
               ? "Seu perfil não permite buscar militares"
               : canSearch
                 ? "Nenhum militar encontrado"
                 : "Digite ao menos 2 letras para buscar"
         }
         renderItem={(u) => (
            <>
               <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-slate-900 uppercase">
                     {u.p_g} {u.nome_guerra}
                  </span>
                  {u.nome_completo && (
                     <span
                        className="block truncate text-slate-600 capitalize"
                        title={u.nome_completo}
                     >
                        {u.nome_completo}
                     </span>
                  )}
               </span>
               {incluido(u) ? (
                  <span className="shrink-0 text-slate-600">Já incluído</span>
               ) : (
                  <span className="shrink-0 text-slate-500 uppercase">
                     {u.unidade}
                  </span>
               )}
            </>
         )}
      />
   );
}
