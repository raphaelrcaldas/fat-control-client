"use client";

import { useEffect, useRef, useState } from "react";
import { MdOutlineRateReview } from "react-icons/md";
import { useToast } from "@/app/context/toast";
import {
   STATUS_META,
   STATUS_ORDEM,
   TIPO_META,
   aguardandoResposta,
} from "@/components/feedback/feedbackMeta";
import {
   EsqueletoLinhas,
   EtiquetaStatus,
   LinhaFeedback,
} from "@/components/feedback/LinhaFeedback";
import { PageHeader } from "@/components/header/PageHeader";
import { LinhaLista, Militar, Unidade } from "@/components/lista/MilitarRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import {
   TIPOS_AVISO_ADMIN,
   useAvisosNaoLidosDeFeedback,
   useFeedbacks,
} from "@/hooks/queries";
import { useTenants } from "@/hooks/queries/useTenants";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { isOrgTheme, type OrgTheme } from "@/lib/orgTheme";
import type { Feedback, FeedbackStatus } from "services/routes/feedbacks";
import { formatRelativeTime } from "utils/dateHandler";
import { TratarFeedback } from "./components/TratarFeedback";

type Aba = FeedbackStatus | "aguardando" | "todos";

/** Quem falou por último e o quê; sem mensagem, a abertura. */
function Previa({
   feedback: { ultima_mensagem, descricao },
}: {
   feedback: Feedback;
}) {
   if (!ultima_mensagem) return descricao;
   const { do_autor, autor, texto } = ultima_mensagem;
   return (
      <>
         <span className="font-semibold text-slate-700">
            {do_autor ? (
               "Autor"
            ) : autor ? (
               <Militar user={autor} />
            ) : (
               "Administração"
            )}
            :
         </span>{" "}
         {texto}
      </>
   );
}

/**
 * Caixa de feedbacks da administração de sistema. A conversa aberta é a do
 * `?id=`, que é o link do sino.
 */
export default function FeedbackPage() {
   // A caixa inteira vem numa consulta: as contagens das abas exigem o todo.
   const { data, isError, isFetching, refetch } = useFeedbacks();
   const tenants = useTenants();
   const naoLidos = useAvisosNaoLidosDeFeedback(TIPOS_AVISO_ADMIN);
   const { searchParams, setParams } = useSearchParamsUpdater();
   const { push } = useToast();
   const [aba, setAba] = useState<Aba>("aguardando");
   const listaRef = useRef<HTMLDivElement>(null);
   const excluidos = useRef(new Set<string>());

   const idParam = searchParams.get("id");
   const selecionado = data?.find((f) => String(f.id) === idParam);
   // Falha de rede não é "não encontrado": a lista em cache pode ser antiga.
   // Excluído aqui, o id some da lista antes de sair da URL.
   const idInexistente =
      idParam !== null &&
      !!data &&
      !isFetching &&
      !isError &&
      !selecionado &&
      !excluidos.current.has(idParam);
   useEffect(() => {
      if (!idInexistente) return;
      push({
         type: "error",
         message: "Feedback não encontrado — ele pode ter sido excluído.",
      });
      setParams({ id: undefined });
   }, [idInexistente, push, setParams]);

   const temas: Record<string, OrgTheme> = {};
   for (const { organizacao_id, tema } of tenants.data ?? []) {
      if (isOrgTheme(tema)) temas[organizacao_id] = tema;
   }

   const daAba = (chave: Aba) =>
      (data ?? []).filter((f) =>
         chave === "todos"
            ? true
            : chave === "aguardando"
              ? aguardandoResposta(f)
              : f.status === chave
      );
   const abas: [Aba, string][] = [
      ["aguardando", "Aguardando"],
      ...STATUS_ORDEM.filter((s) => s === aba || daAba(s).length > 0).map(
         (s): [Aba, string] => [s, STATUS_META[s].plural]
      ),
      ["todos", "Todos"],
   ];

   const abrir = (f: Feedback) => setParams({ id: String(f.id) });
   const marca = (f: Feedback) =>
      naoLidos.has(f.id) && (
         <>
            <span
               aria-hidden
               className="mr-1.5 inline-block size-2 rounded-full bg-sky-600"
            />
            <span className="sr-only">
               {f.total_mensagens > 0 ? "Nova mensagem: " : "Novo: "}
            </span>
         </>
      );
   // Na aba Aguardando, todos aguardam: o aviso seria repetição.
   const aguarda = (f: Feedback) =>
      aba !== "aguardando" && aguardandoResposta(f) && "Aguarda resposta";
   const mensagens = ({ total_mensagens: n }: Feedback) =>
      n > 0 && ` · ${n} ${n === 1 ? "mensagem" : "mensagens"}`;

   const lista = (itens: Feedback[]) =>
      itens.length === 0 ? (
         <EmptyState
            embedded
            icon={MdOutlineRateReview}
            title={
               aba === "aguardando"
                  ? "Nada aguardando resposta"
                  : "Nenhum feedback aqui"
            }
         />
      ) : (
         <>
            <ul className="divide-y divide-slate-100 md:hidden">
               {itens.map((f) => (
                  <LinhaFeedback
                     key={f.id}
                     feedback={f}
                     marca={marca(f)}
                     previa={<Previa feedback={f} />}
                     rodape={
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5">
                           <Unidade sigla={f.uae} tema={temas[f.uae]} /> ·{" "}
                           <span>
                              <Militar user={f.autor} />
                           </span>{" "}
                           · {formatRelativeTime(f.ultima_atividade)}
                           {aguarda(f) && (
                              <span className="font-semibold text-amber-800">
                                 {aguarda(f)}
                              </span>
                           )}
                        </span>
                     }
                     onOpen={() => abrir(f)}
                  />
               ))}
            </ul>
            <div className="hidden md:block">
               <Table className="[--cell-px:--spacing(2)] xl:[--cell-px:--spacing(3.5)]">
                  <TableHeader>
                     <TableRow>
                        <TableHead>Assunto</TableHead>
                        <TableHead>Autor</TableHead>
                        <TableHead className="max-xl:hidden">Tipo</TableHead>
                        <TableHead>Última atividade</TableHead>
                        <TableHead>Situação</TableHead>
                        <TableHead className="w-12">
                           <span className="sr-only">Abrir</span>
                        </TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {itens.map((f) => {
                        const Icone = TIPO_META[f.tipo].icon;
                        return (
                           <LinhaLista
                              key={f.id}
                              nome={f.titulo}
                              onOpen={() => abrir(f)}
                           >
                              <TableCell className="w-full max-w-0">
                                 <span
                                    className="block truncate font-semibold text-slate-900"
                                    title={f.titulo}
                                 >
                                    {marca(f)}
                                    {f.titulo}
                                 </span>
                                 <span className="block truncate">
                                    <Previa feedback={f} />
                                 </span>
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-slate-700">
                                 <span className="block">
                                    <Militar user={f.autor} />
                                 </span>
                                 <Unidade sigla={f.uae} tema={temas[f.uae]} />
                              </TableCell>
                              <TableCell className="whitespace-nowrap max-xl:hidden">
                                 <Icone
                                    aria-hidden
                                    className="mr-1.5 inline size-4"
                                 />
                                 {TIPO_META[f.tipo].label}
                              </TableCell>
                              <TableCell className="whitespace-nowrap tabular-nums">
                                 {formatRelativeTime(f.ultima_atividade)}
                                 {mensagens(f)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap">
                                 <EtiquetaStatus status={f.status} />
                                 {aguarda(f) && (
                                    <span className="mt-0.5 block text-amber-800">
                                       {aguarda(f)}
                                    </span>
                                 )}
                              </TableCell>
                           </LinhaLista>
                        );
                     })}
                  </TableBody>
               </Table>
            </div>
         </>
      );

   return (
      <div className="space-y-2">
         <PageHeader
            tone="system"
            icon={MdOutlineRateReview}
            section="Administração"
            title="Feedbacks"
         />

         <div
            ref={listaRef}
            tabIndex={-1}
            role="region"
            aria-label="Caixa de feedbacks"
            className="overflow-clip rounded border border-slate-200 bg-white shadow-sm outline-none"
         >
            {isError && data && (
               <StaleNotice
                  className="m-2"
                  message="Não foi possível atualizar a caixa"
                  onRetry={refetch}
                  retrying={isFetching}
               />
            )}
            {!data ? (
               isError ? (
                  <ErrorState
                     embedded
                     title="Não foi possível carregar os feedbacks"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               ) : (
                  <div role="status">
                     <span className="sr-only">Carregando feedbacks…</span>
                     <div aria-hidden className="h-10 border-b" />
                     <EsqueletoLinhas />
                  </div>
               )
            ) : data.length === 0 ? (
               <EmptyState
                  embedded
                  icon={MdOutlineRateReview}
                  title="Nenhum feedback recebido"
                  description="O que for enviado pelo FatBird e pelo client aparece aqui."
               />
            ) : (
               <Tabs<Aba>
                  label="Situação dos feedbacks"
                  value={aba}
                  onChange={setAba}
                  tabs={abas.map(([chave, rotulo]) => ({
                     key: chave,
                     label: (
                        <>
                           {rotulo}{" "}
                           <span className="font-normal tabular-nums">
                              {daAba(chave).length}
                           </span>
                        </>
                     ),
                     content: lista(daAba(chave)),
                  }))}
               />
            )}
         </div>

         {selecionado && (
            <TratarFeedback
               key={selecionado.id}
               resumo={selecionado}
               listaRef={listaRef}
               onExcluido={() => {
                  excluidos.current.add(idParam!);
                  setParams({ id: undefined });
               }}
               onClose={() => setParams({ id: undefined })}
            />
         )}
      </div>
   );
}
