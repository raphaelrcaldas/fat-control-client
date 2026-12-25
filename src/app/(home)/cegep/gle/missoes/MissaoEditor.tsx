"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Label, TextInput } from "flowbite-react";
import { HiPlus } from "react-icons/hi";

import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SectionWrapper } from "../../components/SectionWrapper";
import {
   useCreateMissaoGle,
   useDeleteMissaoGle,
   useLocalidades,
   useMissaoGle,
   useUpdateMissaoGle,
} from "@/hooks/queries/useGle";
import type { MissaoGle } from "services/routes/cegep/gleMissoes";

import { formatGleSaveError, gleFieldErrors } from "./gleErrors";
import { MilitaresPicker, type MilitarSel } from "./components/MilitaresPicker";
import { MissaoGleActionBar } from "./components/MissaoGleActionBar";
import { ResultadoGle } from "./components/ResultadoGle";
import { TrechoRow, type TrechoForm } from "./components/TrechoRow";
import { MissaoEditorSkeleton } from "./components/MissaoEditorSkeleton";
import { ValidationModal } from "@/app/(home)/cegep/components/ValidationModal";
import { DetailHeader } from "@/components/header/DetailHeader";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import { isNotFoundError } from "utils/apiErrors";
import {
   confirmarSaida,
   useUnsavedChangesGuard,
} from "@/hooks/useUnsavedChangesGuard";
import { useVoltar } from "@/hooks/useVoltar";

function novoTrecho(): TrechoForm {
   return {
      uid: crypto.randomUUID(),
      loc_esp_id: "",
      chegada: "",
      afastamento: "",
   };
}

/** "2026-04-26T14:15:00" -> "2026-04-26T14:15" (o que o input aceita). */
function paraInput(iso: string): string {
   return iso.slice(0, 16);
}

/** O que vai para a API. */
function montarBody(
   descricao: string,
   trechos: TrechoForm[],
   militares: MilitarSel[]
) {
   return {
      descricao: descricao.trim(),
      trechos: trechos.map((t) => ({
         loc_esp_id: Number(t.loc_esp_id),
         chegada: t.chegada,
         afastamento: t.afastamento,
      })),
      militares_ids: militares.map((m) => m.id),
   };
}

/** Comparação de conteúdo: a ordem dos militares não é mudança. */
function assinatura(body: ReturnType<typeof montarBody>): string {
   return JSON.stringify({
      ...body,
      militares_ids: body.militares_ids.toSorted((a, b) => a - b),
   });
}

interface MissaoEditorProps {
   /** `null` = missão nova. */
   missaoId: number | null;
}

/**
 * Cria ou edita uma missão de GLE.
 *
 * O valor exibido vem **do backend**, que recalcula a partir dos trechos
 * salvos: a tela nunca guarda número apurado, para não divergir do soldo
 * vigente nem da classificação da localidade.
 */
export function MissaoEditor({ missaoId }: MissaoEditorProps) {
   const router = useRouter();
   const { push: pushToast } = useToast();
   const { hasPerm } = usePermBased();

   const ehNova = missaoId === null;
   const podeSalvar = hasPerm("cegep.gle", ehNova ? "create" : "update");

   const {
      data: missao,
      isLoading,
      isError,
      isFetching,
      error,
      refetch,
   } = useMissaoGle(missaoId);
   const {
      data: localidades,
      isError: erroLocalidades,
      isFetching: buscandoLocalidades,
      refetch: recarregarLocalidades,
   } = useLocalidades(undefined);
   const criar = useCreateMissaoGle();
   const atualizar = useUpdateMissaoGle();
   const remover = useDeleteMissaoGle();

   const [descricao, setDescricao] = useState("");
   const [trechos, setTrechos] = useState<TrechoForm[]>([novoTrecho()]);
   const [militares, setMilitares] = useState<MilitarSel[]>([]);
   const [buscaMilitarAberta, setBuscaMilitarAberta] = useState(false);
   const [erros, setErros] = useState<Record<string, string>>({});
   const [validationErrors, setValidationErrors] = useState<string[]>([]);
   const [showValidationModal, setShowValidationModal] = useState(false);
   const [confirmarExclusao, setConfirmarExclusao] = useState(false);
   // Guarda o que veio do servidor para a apuração exibida corresponder ao
   // que está salvo, não ao formulário ainda não gravado.
   const [apurado, setApurado] = useState<MissaoGle | null>(null);

   const body = montarBody(descricao, trechos, militares);
   // O que veio carregado (ou foi salvo por último), para saber se há mudança.
   const [salvo, setSalvo] = useState(() => assinatura(body));
   const sujo = assinatura(body) !== salvo;
   useUnsavedChangesGuard({ enabled: sujo });
   const { voltar } = useVoltar("/cegep/gle?tab=missoes");

   function handleBack() {
      if (!confirmarSaida()) return;
      voltar();
   }

   // Missão com que o formulário foi sincronizado por último.
   const carregadaRef = useRef<number | null>(null);

   // A missão pode recarregar com a tela aberta: o que foi digitado fica, e os
   // dados novos só entram se nada tiver sido alterado (ou se for outra missão).
   useEffect(() => {
      if (!missao) return;
      const manter = carregadaRef.current === missao.id && sujo;
      carregadaRef.current = missao.id;
      // A apuração é do que está salvo: acompanha o servidor sempre.
      setApurado(missao);
      const carregados =
         missao.trechos.length > 0
            ? missao.trechos.map((t) => ({
                 uid: crypto.randomUUID(),
                 loc_esp_id: String(t.loc_esp_id),
                 chegada: paraInput(t.chegada),
                 afastamento: paraInput(t.afastamento),
              }))
            : [novoTrecho()];
      const equipe = missao.militares.map((m) => ({
         id: m.user_id,
         p_g: m.p_g.toUpperCase(),
         nome_guerra: m.nome_guerra.toUpperCase(),
      }));
      setSalvo(assinatura(montarBody(missao.descricao, carregados, equipe)));
      if (manter) return;
      setDescricao(missao.descricao);
      setTrechos(carregados);
      setMilitares(equipe);
   }, [missao]);

   function validar(): boolean {
      const novos: Record<string, string> = {};
      const resumo: string[] = [];

      if (!descricao.trim()) {
         novos.descricao = "Informe a descrição.";
         resumo.push(novos.descricao);
      }

      trechos.forEach((t, index) => {
         let erroTrecho: string | undefined;
         if (!t.loc_esp_id) {
            erroTrecho = "Escolha a localidade.";
         } else if (!t.chegada || !t.afastamento) {
            erroTrecho = "Informe chegada e afastamento.";
         } else if (t.afastamento <= t.chegada) {
            erroTrecho = "O afastamento deve ser depois da chegada.";
         }

         if (erroTrecho) {
            novos[t.uid] = erroTrecho;
            resumo.push(`Trecho ${index + 1}: ${erroTrecho}`);
         }
      });
      // O backend recusa missão sem militar (não há rascunho): avisar aqui
      // evita que o usuário descubra pelo 422 depois de preencher tudo.
      if (militares.length === 0) {
         novos.militares = "Selecione ao menos um militar.";
         resumo.push(novos.militares);
      }
      setErros(novos);

      const valido = Object.keys(novos).length === 0;
      setValidationErrors(resumo);
      setShowValidationModal(!valido);
      return valido;
   }

   function tratarErroDaMutation(err: unknown, fallback: string) {
      setErros(
         gleFieldErrors(
            err,
            trechos.map((trecho) => trecho.uid)
         )
      );
      pushToast({
         type: "error",
         message: formatGleSaveError(err, fallback),
      });
   }

   async function salvar() {
      if (!validar()) return;

      try {
         if (ehNova) {
            const criada = await criar.mutateAsync(body);
            setSalvo(assinatura(body));
            pushToast({ type: "success", message: "Missão criada." });
            router.replace(`/cegep/gle/missoes/${criada.id}`);
         } else {
            const salva = await atualizar.mutateAsync({
               id: missaoId,
               data: body,
            });
            setApurado(salva);
            setSalvo(assinatura(body));
            pushToast({ type: "success", message: "Missão salva." });
         }
      } catch (e) {
         tratarErroDaMutation(e, "Erro ao salvar.");
      }
   }

   async function excluir() {
      if (ehNova) return;
      try {
         await remover.mutateAsync(missaoId);
         setSalvo(assinatura(body));
         pushToast({ type: "success", message: "Missão removida." });
         router.replace("/cegep/gle?tab=missoes");
      } catch (e) {
         tratarErroDaMutation(e, "Erro ao remover.");
      }
   }

   const salvando = criar.isPending || atualizar.isPending;

   if (!ehNova && isLoading) return <MissaoEditorSkeleton />;

   if (!ehNova && isError && !missao) {
      return (
         <DetailUnavailable
            backHref="/cegep/gle?tab=missoes"
            backLabel="Missões"
            eyebrow="Missões"
            title="Missão"
            notFound={isNotFoundError(error)}
            notFoundTitle="Missão não encontrada"
            errorTitle="Não foi possível carregar a missão"
            error={error}
            onRetry={refetch}
            retrying={isFetching}
         />
      );
   }

   return (
      <div className="space-y-2">
         <DetailHeader
            backHref="/cegep/gle?tab=missoes"
            backLabel="Missões"
            onBack={handleBack}
            eyebrow="Missões"
            title={ehNova ? "Nova missão" : descricao.trim() || "Missão"}
         >
            <MissaoGleActionBar
               isNew={ehNova}
               isLoading={salvando}
               missao={apurado}
               onSave={salvar}
               onDelete={() => setConfirmarExclusao(true)}
            />
         </DetailHeader>

         {!podeSalvar && (
            <p className="px-1 text-xs text-slate-500">
               Você não tem permissão para {ehNova ? "criar" : "editar"}{" "}
               missões.
            </p>
         )}

         {/* Travado no envio: missão nova troca de tela no sucesso e descartaria
             o que fosse digitado depois do clique. */}
         <fieldset disabled={salvando} className="min-w-0 space-y-2">
            <SectionWrapper title="Descrição">
               <Label htmlFor="missao-desc" className="sr-only">
                  Descrição
               </Label>
               <TextInput
                  id="missao-desc"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="OS 168-BAGL-26042026"
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
                  color={erros.descricao ? "failure" : undefined}
                  disabled={!podeSalvar}
               />
               {erros.descricao && (
                  <p className="mt-1 text-xs text-red-600" role="alert">
                     {erros.descricao}
                  </p>
               )}
            </SectionWrapper>

            <SectionWrapper
               title="Trechos"
               action={
                  podeSalvar && (
                     <button
                        type="button"
                        onClick={() =>
                           setTrechos((ts) => [...ts, novoTrecho()])
                        }
                        className="group text-primary-600 hover:text-primary-700 flex items-center gap-1.5 text-xs font-semibold transition-all"
                     >
                        <HiPlus className="h-3.5 w-3.5 transition-transform group-hover:scale-110" />
                        Adicionar
                     </button>
                  )
               }
            >
               <div className="space-y-2">
                  {trechos.map((trecho) => (
                     <TrechoRow
                        key={trecho.uid}
                        trecho={trecho}
                        localidades={localidades ?? []}
                        erro={erros[trecho.uid]}
                        podeRemover={trechos.length > 1 && podeSalvar}
                        onChange={(patch) =>
                           setTrechos((ts) =>
                              ts.map((t) =>
                                 t.uid === trecho.uid ? { ...t, ...patch } : t
                              )
                           )
                        }
                        onRemove={() =>
                           setTrechos((ts) =>
                              ts.filter((t) => t.uid !== trecho.uid)
                           )
                        }
                     />
                  ))}
               </div>
               {erros.trechos && (
                  <p className="mt-2 text-xs text-red-600" role="alert">
                     {erros.trechos}
                  </p>
               )}
               {/* Sem a lista de localidades o seletor do trecho fica vazio:
                diz por quê, em vez de parecer que nada está cadastrado. */}
               {erroLocalidades && !localidades && (
                  <p
                     role="status"
                     className="mt-2 flex items-center gap-2 text-xs text-red-700"
                  >
                     Não foi possível carregar as localidades.
                     <button
                        type="button"
                        onClick={() => recarregarLocalidades()}
                        disabled={buscandoLocalidades}
                        className="min-h-[24px] font-semibold underline underline-offset-2 disabled:opacity-50"
                     >
                        Tentar novamente
                     </button>
                  </p>
               )}
            </SectionWrapper>

            <SectionWrapper
               title="Militares"
               action={
                  podeSalvar && (
                     <Button
                        type="button"
                        color="light"
                        size="xs"
                        onClick={() => setBuscaMilitarAberta(true)}
                        disabled={buscaMilitarAberta}
                        aria-label="Adicionar militar"
                        aria-expanded={buscaMilitarAberta}
                        aria-haspopup="dialog"
                        className="text-primary-600 hover:text-primary-700 h-[24px] px-2"
                     >
                        <HiPlus className="h-3.5 w-3.5 sm:mr-1.5" />
                        <span>Adicionar</span>
                     </Button>
                  )
               }
            >
               <MilitaresPicker
                  selecionados={militares}
                  onChange={setMilitares}
                  buscaAberta={buscaMilitarAberta}
                  onBuscaAbertaChange={setBuscaMilitarAberta}
                  podeSalvar={podeSalvar}
               />
               {erros.militares && (
                  <p className="mt-1 text-xs text-red-600" role="alert">
                     {erros.militares}
                  </p>
               )}
            </SectionWrapper>
         </fieldset>

         {apurado && !ehNova && (
            <>
               <h2 className="px-1 pt-2 text-xs font-semibold text-slate-700">
                  Apuração salva
               </h2>
               <ResultadoGle calculo={apurado} />
            </>
         )}

         <ValidationModal
            show={showValidationModal}
            errors={validationErrors}
            onClose={() => setShowValidationModal(false)}
         />

         <ConfirmModal
            show={confirmarExclusao}
            onClose={() => setConfirmarExclusao(false)}
            onConfirm={excluir}
            isLoading={remover.isPending}
            title="Remover missão"
            description={`A missão "${descricao}" e todos os seus trechos e militares serão removidos. Esta ação não pode ser desfeita.`}
            confirmButtonText="Remover"
         />
      </div>
   );
}
