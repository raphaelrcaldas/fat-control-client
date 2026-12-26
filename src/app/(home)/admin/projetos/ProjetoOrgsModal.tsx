import { useRef, useState, type FormEvent } from "react";
import { FaLinkSlash } from "react-icons/fa6";
import { useToast } from "@/app/context/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   useAssociarProjeto,
   useDesassociarProjeto,
   useTenants,
} from "@/hooks/queries";
import type { ProjetoAdminOut } from "services/routes/projetos";
import { TenantChip, tenantSigla } from "./TenantChip";

/** Organizações que operam um projeto. Cada ação grava na hora: não há Salvar. */
export function ProjetoOrgsModal({
   projeto: { id_projeto, modelo, is_sim, tenants: associadas },
   onClose,
}: {
   projeto: ProjetoAdminOut;
   onClose: () => void;
}) {
   const { push } = useToast();
   const {
      data: tenants,
      isLoading,
      isError,
      isFetching,
      refetch,
   } = useTenants();
   const associar = useAssociarProjeto();
   const desassociar = useDesassociarProjeto();
   const ocupado = associar.isPending || desassociar.isPending;
   const selectRef = useRef<HTMLSelectElement>(null);
   const origem = useRef<HTMLButtonElement>(null);
   const [selecao, setSelecao] = useState("");
   const [removendo, setRemovendo] = useState<string | null>(null);

   const tenantDe = (id: string) =>
      tenants?.find((t) => t.organizacao_id === id);
   const sigla = (id: string) => tenantSigla(id, tenantDe(id));
   const disponiveis = (tenants ?? [])
      .filter((t) => !associadas.includes(t.organizacao_id))
      .sort((a, b) =>
         sigla(a.organizacao_id).localeCompare(sigla(b.organizacao_id))
      );

   // Associada em outra aba, sai da lista e deixa de valer como escolha.
   const escolhida = disponiveis.some((t) => t.organizacao_id === selecao)
      ? selecao
      : "";

   async function gravar(
      mutacao: typeof associar | typeof desassociar,
      organizacaoId: string,
      sucesso: string
   ) {
      try {
         await mutacao.mutateAsync({ organizacaoId, idProjeto: id_projeto });
         push({
            type: "success",
            message: `${sigla(organizacaoId)} ${sucesso}`,
         });
         return true;
      } catch (err) {
         push({
            type: "error",
            message: err instanceof Error ? err.message : "Erro ao salvar",
         });
         return false;
      }
   }

   async function incluir(e: FormEvent) {
      e.preventDefault();
      if (!escolhida || ocupado) return;
      if (await gravar(associar, escolhida, `passa a operar o ${modelo}`)) {
         setSelecao("");
         // O Associar desabilita sem escolha e levaria o foco.
         selectRef.current?.focus();
      }
   }

   return (
      <Dialog open onOpenChange={onClose} dismissible={!ocupado}>
         <DialogContent initialFocus={selectRef}>
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="sm:text-base">
                  Organizações que operam o {modelo}
               </DialogTitle>
               <DialogDescription>
                  Só elas enxergam as aeronaves deste projeto e podem escolhê-lo
                  no cadastro de {!is_sim && "tripulante e de "}aeronave.
               </DialogDescription>
            </DialogHeader>
            <DialogBody className="space-y-3.5 px-5 py-4">
               {associadas.length > 0 ? (
                  <ul className="divide-y divide-slate-200 rounded border border-slate-200">
                     {associadas.map((id) => {
                        const tenant = tenantDe(id);
                        return (
                           <li
                              key={id}
                              className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-600"
                           >
                              <TenantChip id={id} tenant={tenant} />
                              <span className="min-w-0 flex-1 truncate">
                                 {tenant?.organizacao.sigla_3}
                              </span>
                              {tenant && !tenant.active && (
                                 <Badge className="bg-slate-100 text-slate-600">
                                    Inativo
                                 </Badge>
                              )}
                              <Button
                                 variant="ghost"
                                 size="icon"
                                 className="size-8"
                                 disabled={ocupado}
                                 aria-label={`Desassociar ${sigla(id)} do ${modelo}`}
                                 title="Desassociar"
                                 onClick={(e) => {
                                    origem.current =
                                       e.currentTarget as HTMLButtonElement;
                                    setRemovendo(id);
                                 }}
                              >
                                 <FaLinkSlash />
                              </Button>
                           </li>
                        );
                     })}
                  </ul>
               ) : (
                  <p className="rounded border border-dashed border-slate-300 px-3 py-4 text-center text-xs text-slate-500">
                     Nenhuma organização opera este projeto.
                  </p>
               )}

               <form onSubmit={incluir} className="space-y-2">
                  <Label htmlFor="projeto-org" className="font-semibold">
                     Associar organização
                  </Label>
                  <div className="flex items-center gap-2">
                     <div className="min-w-0 flex-1">
                        <NativeSelect
                           id="projeto-org"
                           ref={selectRef}
                           value={escolhida}
                           // Recusa a troca durante o envio sem `disabled`, que
                           // levaria o foco embora.
                           aria-disabled={ocupado}
                           onChange={(e) => {
                              if (!ocupado) setSelecao(e.target.value);
                           }}
                        >
                           <option value="">
                              {isLoading
                                 ? "Carregando organizações…"
                                 : tenants?.length === 0
                                   ? "Nenhum tenant registrado"
                                   : tenants && disponiveis.length === 0
                                     ? "Todas já operam este projeto"
                                     : "Selecione a organização"}
                           </option>
                           {disponiveis.map((t) => (
                              <option
                                 key={t.organizacao_id}
                                 value={t.organizacao_id}
                              >
                                 {sigla(t.organizacao_id)} —{" "}
                                 {t.organizacao.sigla_3}
                                 {!t.active && " (inativo)"}
                              </option>
                           ))}
                        </NativeSelect>
                     </div>
                     <Button
                        type="submit"
                        size="sm"
                        disabled={!escolhida || ocupado}
                        aria-busy={associar.isPending}
                     >
                        {associar.isPending && <Spinner />}
                        {associar.isPending ? "Associando…" : "Associar"}
                     </Button>
                  </div>
                  {isError && !tenants && (
                     <StaleNotice
                        role="alert"
                        message="Não foi possível carregar as organizações"
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  )}
               </form>
            </DialogBody>
            <DialogFooter>
               <Button
                  variant="outline"
                  size="sm"
                  disabled={ocupado}
                  onClick={onClose}
               >
                  Fechar
               </Button>
            </DialogFooter>
            <ConfirmModal
               show={removendo !== null}
               title={`Desassociar ${removendo ? sigla(removendo) : ""}?`}
               description={
                  <>
                     Deixa de ver na hora as aeronaves do {modelo} e de poder
                     escolhê-lo no cadastro.
                     {!is_sim &&
                        " Os tripulantes dela com esse modelo continuam cadastrados, mas passam a ser recusados ao salvar até trocarem de projeto."}
                  </>
               }
               confirmButtonText="Desassociar"
               icon={FaLinkSlash}
               isLoading={desassociar.isPending}
               // Desassociada, a linha some com o botão que abriu a pergunta.
               finalFocus={() =>
                  origem.current?.isConnected
                     ? origem.current
                     : selectRef.current
               }
               onClose={() => setRemovendo(null)}
               onConfirm={async () => {
                  await gravar(
                     desassociar,
                     removendo!,
                     `deixou de operar o ${modelo}`
                  );
                  setRemovendo(null);
               }}
            />
         </DialogContent>
      </Dialog>
   );
}
