import { useState, type CSSProperties } from "react";
import { HiSearch } from "react-icons/hi";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
   compareActions,
   groupPermissionsByResource,
} from "@/constants/admin/roles";
import type { PermissionDetail } from "services/routes/security/roles";

/** Uma linha por recurso e uma coluna por ação; no celular, as ações ficam
 *  embaixo do recurso. */
export function GradePermissoes({
   permissoes,
   marcadas,
   onChange,
}: {
   permissoes: PermissionDetail[];
   marcadas: number[];
   onChange: (ids: number[]) => void;
}) {
   const [busca, setBusca] = useState("");
   // Retrato de quando ligou o filtro: a linha não some sob o dedo ao desmarcar.
   const [soDestas, setSoDestas] = useState<number[] | null>(null);
   const termo = busca.trim().toLowerCase();
   const acoes = [...new Set(permissoes.map((p) => p.action))].sort(
      compareActions
   );
   const linhas = Object.entries(groupPermissionsByResource(permissoes)).filter(
      ([recurso, itens]) =>
         (!soDestas || itens.some((p) => soDestas.includes(p.id))) &&
         [recurso, ...itens.flatMap((p) => [p.action, p.description])].some(
            (texto) => texto.toLowerCase().includes(termo)
         )
   );

   // Parte sempre do que está marcado: o que o filtro esconde não se perde.
   const marcar = (ids: number[], sim: boolean) =>
      onChange(
         [
            ...marcadas.filter((id) => !ids.includes(id)),
            ...(sim ? ids : []),
         ].sort((a, b) => a - b)
      );

   const grade =
      "grid max-[359px]:grid-cols-2 grid-cols-[repeat(var(--acoes),minmax(0,1fr))] items-center px-3 md:grid-cols-[minmax(0,1fr)_repeat(var(--acoes),--spacing(16))]";

   return (
      <fieldset
         className="min-w-0 space-y-2 text-xs"
         style={{ "--acoes": acoes.length } as CSSProperties}
      >
         <legend className="mb-2 font-semibold text-slate-800">
            Permissões{" "}
            <span role="status" className="font-normal text-slate-600">
               {marcadas.length} de {permissoes.length} marcadas
            </span>
         </legend>
         <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
               <Input
                  icon={HiSearch}
                  type="search"
                  aria-label="Buscar recurso ou ação"
                  placeholder="Buscar recurso ou ação"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  // Enter na busca não pode salvar o perfil.
                  onKeyDown={(e) => {
                     if (e.key === "Enter") e.preventDefault();
                  }}
               />
            </div>
            <label className="flex min-h-[24px] cursor-pointer items-center gap-2">
               <Checkbox
                  checked={!!soDestas}
                  onCheckedChange={(sim) => setSoDestas(sim ? marcadas : null)}
               />
               Só as marcadas
            </label>
         </div>
         {linhas.length === 0 ? (
            <p className="text-slate-600">Nenhum recurso encontrado</p>
         ) : (
            // A margem deixa a caixa focada fora de baixo do cabeçalho fixo.
            <div className="rounded border border-slate-200 md:[&_button]:scroll-mt-12">
               {/* `-top-4`: o respiro do corpo da janela, que é quem rola. */}
               <div
                  aria-hidden
                  className={`${grade} sticky -top-4 z-1 hidden rounded-t border-b border-slate-200 bg-gray-50 py-1.5 font-semibold text-slate-600 md:grid`}
               >
                  <span>Recurso</span>
                  {acoes.map((acao) => (
                     <span key={acao} className="text-center font-mono">
                        {acao}
                     </span>
                  ))}
               </div>
               {linhas.map(([recurso, itens]) => {
                  const ids = itens.map((p) => p.id);
                  const quantas = ids.filter((id) =>
                     marcadas.includes(id)
                  ).length;
                  return (
                     <div
                        key={recurso}
                        role="group"
                        aria-label={recurso}
                        className={`${grade} gap-y-1 py-1.5 not-last:border-b not-last:border-slate-100 md:py-1`}
                     >
                        <label className="col-span-full flex min-h-[24px] w-fit max-w-full cursor-pointer items-center gap-2 font-mono font-medium text-slate-800 md:col-span-1">
                           <Checkbox
                              aria-label={`Marcar todas de ${recurso}`}
                              checked={quantas === ids.length}
                              indeterminate={
                                 quantas > 0 && quantas < ids.length
                              }
                              onCheckedChange={(sim) => marcar(ids, sim)}
                           />
                           <span className="truncate" title={recurso}>
                              {recurso}
                           </span>
                        </label>
                        {acoes.map((acao) => {
                           const p = itens.find((item) => item.action === acao);
                           return p ? (
                              <label
                                 key={acao}
                                 title={p.description}
                                 className="flex min-h-[24px] cursor-pointer items-center gap-1.5 md:justify-center"
                              >
                                 <Checkbox
                                    aria-label={`${recurso}.${acao}`}
                                    title={p.description}
                                    checked={marcadas.includes(p.id)}
                                    onCheckedChange={(sim) =>
                                       marcar([p.id], sim)
                                    }
                                 />
                                 <span
                                    aria-hidden
                                    className="font-mono md:hidden"
                                 >
                                    {acao}
                                 </span>
                              </label>
                           ) : (
                              <span
                                 key={acao}
                                 aria-hidden
                                 className="text-center text-slate-400 max-md:invisible"
                              >
                                 —
                              </span>
                           );
                        })}
                     </div>
                  );
               })}
            </div>
         )}
      </fieldset>
   );
}
