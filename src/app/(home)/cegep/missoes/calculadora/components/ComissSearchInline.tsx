"use client";

import { useMemo, useState } from "react";
import { HiSearch } from "react-icons/hi";
import { CampoBusca } from "@/components/busca/CampoBusca";
import type { ComissList } from "services/routes/cegep/comiss";

/** Texto comparável: sem acento e em minúsculas — "jonatas" acha "jônatas". */
function normalizar(texto: string): string {
   return texto
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
}

function nomeMilitar(c: ComissList): string {
   return `${c.user?.posto?.short ?? c.user?.p_g} ${c.user?.nome_guerra}`.toUpperCase();
}

interface ComissSearchInlineProps {
   /** Comissionamentos abertos ainda não acoplados. */
   disponiveis: ComissList[];
   carregando: boolean;
   /** Nova tentativa em curso com a lista anterior em tela. */
   recarregando?: boolean;
   /** Falha ao carregar a lista: a busca vazia não pode dizer "nenhum aberto". */
   erro?: boolean;
   onRecarregar: () => void;
   onAcoplar: (comiss: ComissList) => void;
}

/**
 * Busca de comissionamento aberto, um militar por vez. O filtro é local: a
 * lista de abertos já veio inteira do backend. Escolher fecha a lista e limpa o
 * campo — o militar acoplado aparece logo abaixo.
 */
export function ComissSearchInline({
   disponiveis,
   carregando,
   erro = false,
   recarregando = false,
   onRecarregar,
   onAcoplar,
}: ComissSearchInlineProps) {
   const [termo, setTermo] = useState("");
   const [aberto, setAberto] = useState(false);

   const encontrados = useMemo(() => {
      const alvo = normalizar(termo.trim());
      const base = alvo
         ? disponiveis.filter((c) => {
              const u = c.user;
              if (!u) return false;
              return normalizar(
                 `${u.posto?.short ?? u.p_g} ${u.nome_guerra} ${u.nome_completo ?? ""}`
              ).includes(alvo);
           })
         : disponiveis;
      // Teto de itens: refinar o termo é mais rápido que rolar o efetivo.
      return base.slice(0, 8);
   }, [disponiveis, termo]);

   return (
      <CampoBusca<ComissList>
         aria-label="Buscar militar com comissionamento aberto"
         placeholder="Buscar militar comissionado..."
         icon={HiSearch}
         value={null}
         onChange={(comiss) => {
            onAcoplar(comiss);
            setTermo("");
            setAberto(false);
         }}
         aberto={aberto}
         onOpenChange={setAberto}
         onTermoChange={setTermo}
         grupos={
            encontrados.length > 0 ? [{ rotulo: "", items: encontrados }] : []
         }
         nomeDoItem={nomeMilitar}
         chaveDoItem={(c) => c.id!}
         renderItem={(c) => (
            <>
               <span className="min-w-0 flex-1">
                  <span
                     className="block truncate font-semibold text-slate-800"
                     title={nomeMilitar(c)}
                  >
                     <span className="uppercase">
                        {c.user?.posto?.short ?? c.user?.p_g}
                     </span>{" "}
                     <span className="capitalize">{c.user?.nome_guerra}</span>
                  </span>
                  <span className="block text-slate-600 uppercase">
                     {c.dias_cumprir ? "período" : "comparativo"}
                  </span>
               </span>
               <span className="shrink-0 font-semibold text-slate-600 tabular-nums">
                  {c.completude.toLocaleString("pt-BR")}%
               </span>
            </>
         )}
         isError={erro}
         isFetching={carregando || recarregando}
         desatualizada={false}
         onRetry={onRecarregar}
         textoFalha="Não foi possível carregar os comissionamentos"
         textoDesatualizado="Não foi possível atualizar os comissionamentos"
         textoVazio={
            termo.trim()
               ? "Nenhum comissionamento aberto com esse nome"
               : "Todos os comissionamentos abertos já estão na simulação"
         }
      />
   );
}
