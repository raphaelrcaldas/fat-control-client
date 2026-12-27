"use client";

import { useRef, useState, type RefObject } from "react";
import { HiOutlineTrash } from "react-icons/hi";
import { useToast } from "@/app/context/toast";
import {
   AuditChange,
   AuditChanges,
   AuditListDelta,
} from "@/components/audit/AuditChanges";
import { AuditValueDelta } from "@/components/audit/AuditValueDelta";
import { formatarSeData } from "@/components/audit/Historico";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { useDeleteUserActionLog } from "@/hooks/queries/useLogs";
import type { OrgTheme } from "@/lib/orgTheme";
import type { UserActionLog } from "services/routes/logs";
import { formatDateTimeFull } from "utils/dateHandler";
import { Militar, Unidade } from "@/components/lista/MilitarRow";
import { EtiquetaAcao, Origem, recursoDoLog } from "./acoes";

function texto(valor: unknown): string {
   if (valor === null || valor === undefined) return "";
   if (Array.isArray(valor)) {
      const separador = valor.some((v) => v && typeof v === "object")
         ? " | "
         : ", ";
      return valor.map(texto).join(separador);
   }
   if (typeof valor === "object") {
      return Object.entries(valor)
         .map(([campo, v]) => `${campo}: ${texto(v) || "(vazio)"}`)
         .join("; ");
   }
   return formatarSeData(String(valor));
}

/** Alguns eventos gravam texto livre ou lista no lugar do objeto. */
function ler(bruto: string | null): Record<string, unknown> {
   let valor: unknown = bruto;
   try {
      valor = JSON.parse(bruto);
   } catch {
      // texto livre
   }
   if (valor && typeof valor === "object" && !Array.isArray(valor)) {
      return valor as Record<string, unknown>;
   }
   return texto(valor) ? { detalhe: valor } : {};
}

/** O que está em `lista` e não em `outra`; item repetido conta cada vez. */
function soEm(lista: unknown[], outra: unknown[]): string[] {
   const restantes = outra.map(texto);
   return lista.map(texto).filter((item) => {
      const i = restantes.indexOf(item);
      if (i >= 0) restantes.splice(i, 1);
      return i < 0;
   });
}

function detalhesDoLog({ action, before, after }: UserActionLog) {
   const antes = ler(before);
   const depois = ler(after);
   const apagou = action.endsWith("delete");
   const temAntes = Object.keys(antes).length > 0;
   const temDepois = Object.keys(depois).length > 0;

   if (!apagou && temAntes && temDepois) {
      return {
         titulo: "O que mudou",
         vazio: "Nenhum campo mudou.",
         // Das duas pontas: campo opcional apagado some do `after`.
         campos: Object.keys({ ...antes, ...depois })
            .map((campo) => {
               const [a, d] = [antes[campo], depois[campo]];
               const listas = Array.isArray(a) && Array.isArray(d);
               return {
                  campo,
                  antes: texto(a),
                  depois: texto(d),
                  saiu: listas ? soEm(a, d) : [],
                  entrou: listas ? soEm(d, a) : [],
               };
            })
            .filter((c) => c.antes !== c.depois),
      };
   }

   const dados = apagou || !temDepois ? antes : depois;
   // O aplicativo do login já é a Origem, logo acima.
   const ignorar = action === "login" ? "client" : undefined;
   return {
      titulo:
         apagou || (!temDepois && temAntes)
            ? "Dados apagados"
            : action.endsWith("create")
              ? "Dados gravados"
              : "Detalhes",
      vazio: "Este registro não guarda outros detalhes.",
      campos: Object.entries(dados)
         .filter(([campo]) => campo !== ignorar)
         .map(([campo, valor]) => ({
            campo,
            antes: null,
            depois: texto(valor),
            saiu: [],
            entrou: [],
         }))
         .filter((c) => c.depois !== ""),
   };
}

/** Um registro por inteiro; a exclusão fica aqui dentro. */
export function LogDialog({
   log,
   tema,
   focoSeExcluir,
   onClose,
}: {
   log: UserActionLog;
   tema?: OrgTheme;
   /** A linha que abriu some com a exclusão: o foco vai para cá. */
   focoSeExcluir: RefObject<HTMLDivElement | null>;
   onClose: () => void;
}) {
   const { push } = useToast();
   const exclusao = useDeleteUserActionLog();
   const [perguntando, setPerguntando] = useState(false);
   const fecharRef = useRef<HTMLButtonElement>(null);
   const excluiu = useRef(false);
   const { titulo, campos, vazio } = detalhesDoLog(log);
   const quando = formatDateTimeFull(log.timestamp);

   const excluir = () =>
      exclusao
         .mutateAsync(log.id)
         .then(() => {
            excluiu.current = true;
            push({ type: "success", message: "Log excluído com sucesso." });
            onClose();
         })
         .catch((erro: Error) => {
            setPerguntando(false);
            push({ type: "error", message: erro.message });
         });

   return (
      <Dialog open onOpenChange={onClose} dismissible={!exclusao.isPending}>
         <DialogContent
            initialFocus={fecharRef}
            finalFocus={() => {
               if (!excluiu.current) return true;
               // Devolver o elemento focaria a busca, o primeiro campo dentro
               // dele, e abriria o teclado do celular a cada exclusão.
               focoSeExcluir.current?.focus({ preventScroll: true });
               return false;
            }}
         >
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="flex flex-wrap items-center gap-2 sm:text-base">
                  <EtiquetaAcao acao={log.action} />
                  <span className="font-mono text-sm">{recursoDoLog(log)}</span>
               </DialogTitle>
            </DialogHeader>
            <DialogBody className="space-y-3.5 px-5 py-4 text-xs text-slate-700">
               <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5">
                  <dt className="text-slate-500">Quando</dt>
                  <dd className="tabular-nums">{quando}</dd>
                  <dt className="text-slate-500">Quem</dt>
                  <dd className="flex flex-wrap items-center gap-x-2">
                     <span className="font-medium text-slate-900">
                        <Militar user={log.user} />
                     </span>
                     <Unidade sigla={log.user.unidade} tema={tema} />
                  </dd>
                  <dt className="text-slate-500">Origem</dt>
                  <dd className="min-w-0">
                     <Origem log={log} />
                  </dd>
               </dl>
               <section className="space-y-1.5">
                  <h3 className="font-semibold text-slate-800">{titulo}</h3>
                  {campos.length === 0 ? (
                     <p className="text-slate-500">{vazio}</p>
                  ) : (
                     <div className="rounded border border-slate-200 px-3 pt-1 pb-2 [&_dt]:font-mono">
                        <AuditChanges>
                           {campos.map((c) => (
                              <AuditChange key={c.campo} label={c.campo}>
                                 {c.saiu.length + c.entrou.length > 0 ? (
                                    <AuditListDelta
                                       removed={c.saiu}
                                       added={c.entrou}
                                    />
                                 ) : (
                                    <AuditValueDelta
                                       before={c.antes}
                                       after={c.depois}
                                    />
                                 )}
                              </AuditChange>
                           ))}
                        </AuditChanges>
                     </div>
                  )}
               </section>
            </DialogBody>
            <DialogFooter className="gap-2">
               <Button
                  variant="ghost"
                  size="sm"
                  className="mr-auto max-md:flex-none"
                  onClick={() => setPerguntando(true)}
               >
                  <HiOutlineTrash />
                  Excluir registro
               </Button>
               <Button
                  ref={fecharRef}
                  variant="outline"
                  size="sm"
                  onClick={onClose}
               >
                  Fechar
               </Button>
            </DialogFooter>
            <ConfirmModal
               show={perguntando}
               title="Excluir registro?"
               icon={HiOutlineTrash}
               confirmButtonText="Excluir"
               isLoading={exclusao.isPending}
               onClose={() => setPerguntando(false)}
               onConfirm={excluir}
               description={
                  <p>
                     O registro de {quando}, de <Militar user={log.user} />,
                     será removido permanentemente. Não é possível desfazer.
                  </p>
               }
            />
         </DialogContent>
      </Dialog>
   );
}
