"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import { HiCheck, HiPlus, HiTrash } from "react-icons/hi";

import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { ValidationModal } from "@/app/(home)/cegep/components/ValidationModal";
import { DetailHeader } from "@/components/header/DetailHeader";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import { HeaderAction } from "@/components/header/HeaderAction";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   useCreateMissaoGle,
   useDeleteMissaoGle,
   useLocalidades,
   useMissaoGle,
   useUpdateMissaoGle,
} from "@/hooks/queries/useGle";
import {
   confirmarSaida,
   useUnsavedChangesGuard,
} from "@/hooks/useUnsavedChangesGuard";
import { useVoltar } from "@/hooks/useVoltar";
import type { MissaoGle } from "services/routes/cegep/gleMissoes";
import { isNotFoundError } from "utils/apiErrors";

import { exclusaoDeMissao } from "../components/foco";
import { formatGleSaveError, gleFieldErrors } from "./gleErrors";
import { GerarGleDocxButton } from "./components/GerarGleDocxButton";
import { MilitaresPicker, type MilitarSel } from "./components/MilitaresPicker";
import { MissaoEditorSkeleton } from "./components/MissaoEditorSkeleton";
import { TrechoRow, type TrechoForm } from "./components/TrechoRow";

const CARTAO = "rounded border border-slate-200 bg-white shadow-sm";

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
   } = useLocalidades();
   const criar = useCreateMissaoGle();
   const atualizar = useUpdateMissaoGle();
   const remover = useDeleteMissaoGle();

   const [descricao, setDescricao] = useState("");
   const [trechos, setTrechos] = useState<TrechoForm[]>([novoTrecho()]);
   const [militares, setMilitares] = useState<MilitarSel[]>([]);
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
   // Excluída por outra pessoa: não há mais o que salvar.
   useUnsavedChangesGuard({ enabled: sujo && !isNotFoundError(error) });
   const { voltar } = useVoltar("/cegep/gle?tab=missoes");

   function handleBack() {
      if (!confirmarSaida()) return;
      voltar();
   }

   const trechosRef = useRef<HTMLElement>(null);
   // O segundo de dois cliques chega antes de o botão desabilitar.
   const enviando = useRef(false);

   // Missão com que o formulário foi sincronizado por último.
   const carregadaRef = useRef<number | null>(null);

   /** Põe na tela o que o servidor tem; `manter` preserva o que foi digitado. */
   function carregar(gravada: MissaoGle, manter: boolean) {
      carregadaRef.current = gravada.id;
      // A apuração é do que está salvo: acompanha o servidor sempre.
      setApurado(gravada);
      const carregados: TrechoForm[] = gravada.trechos.map((t, origem) => ({
         uid: `salvo-${origem}`,
         loc_esp_id: String(t.loc_esp_id),
         chegada: paraInput(t.chegada),
         afastamento: paraInput(t.afastamento),
         origem,
      }));
      if (carregados.length === 0) carregados.push(novoTrecho());
      const equipe = gravada.militares.map((m) => ({
         id: m.user_id,
         p_g: m.p_g,
         nome_guerra: m.nome_guerra,
      }));
      setSalvo(assinatura(montarBody(gravada.descricao, carregados, equipe)));
      if (manter) return;
      setDescricao(gravada.descricao);
      setTrechos(carregados);
      setMilitares(equipe);
   }

   useEffect(() => {
      if (missao) carregar(missao, carregadaRef.current === missao.id && sujo);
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
      if (enviando.current || !validar()) return;
      enviando.current = true;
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
            carregar(salva, false);
            pushToast({ type: "success", message: "Missão salva." });
         }
      } catch (e) {
         tratarErroDaMutation(e, "Erro ao salvar.");
      } finally {
         enviando.current = false;
      }
   }

   async function excluir() {
      if (ehNova) return;
      try {
         await remover.mutateAsync(missaoId);
         setSalvo(assinatura(body));
         pushToast({ type: "success", message: "Missão removida." });
         exclusaoDeMissao.feita = true;
         router.replace("/cegep/gle?tab=missoes");
      } catch (e) {
         setConfirmarExclusao(false);
         tratarErroDaMutation(e, "Erro ao remover.");
      }
   }

   function tirarTrecho(uid: string, indice: number) {
      flushSync(() => setTrechos((ts) => ts.filter((t) => t.uid !== uid)));
      const botoes =
         trechosRef.current!.querySelectorAll<HTMLElement>("[data-remover]");
      (
         botoes[Math.min(indice, botoes.length - 1)] ??
         trechosRef.current!.querySelector("button")
      )?.focus();
   }

   /**
    * O trecho salvo que este ainda é: mesma posição de origem e mesmo conteúdo
    * (a localidade pode repetir em dois trechos).
    */
   function apuracaoDe(trecho: TrechoForm) {
      const salvoEm = apurado?.trechos[trecho.origem ?? -1];
      return salvoEm &&
         String(salvoEm.loc_esp_id) === trecho.loc_esp_id &&
         paraInput(salvoEm.chegada) === trecho.chegada &&
         paraInput(salvoEm.afastamento) === trecho.afastamento
         ? salvoEm
         : undefined;
   }

   const salvando = criar.isPending || atualizar.isPending;
   const temApuracao = !ehNova && !!apurado;

   // O que veio na missão vale mesmo sem a lista de localidades, e é o grupo
   // com que o valor foi apurado.
   const locais = new Map(
      localidades?.map((l) => [
         String(l.id),
         { nome: `${l.cidade.nome} - ${l.cidade.uf}`, grupo: l.grupo },
      ])
   );
   apurado?.trechos.forEach((t) =>
      locais.set(String(t.loc_esp_id), {
         nome: `${t.cidade} - ${t.uf}`,
         grupo: t.grupo,
      })
   );

   if (!ehNova && isLoading) return <MissaoEditorSkeleton />;

   // Excluída, pode ainda estar no cache.
   if (!ehNova && isError && (!missao || isNotFoundError(error))) {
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
            {/* Sem permissão, o controle some em vez de só falhar no backend. */}
            {podeSalvar && (
               <HeaderAction
                  size="xs"
                  icon={HiCheck}
                  label={ehNova ? "Criar missão" : "Salvar"}
                  busy={salvando}
                  busyLabel="Salvando…"
                  onClick={salvar}
                  disabled={salvando || !sujo}
                  // Salvo, o botão se desabilita: `disabled` perderia o foco.
                  focusableWhenDisabled
                  className="data-disabled:opacity-50"
               />
            )}
            {temApuracao && (
               <PermBased resource="cegep.gle" requiredPerm="view">
                  <GerarGleDocxButton missao={apurado} disabled={sujo} />
               </PermBased>
            )}
            {!ehNova && (
               <PermBased resource="cegep.gle" requiredPerm="delete">
                  <HeaderAction
                     size="xs"
                     variant="outline"
                     iconClassName="text-red-700"
                     icon={HiTrash}
                     label="Excluir"
                     onClick={() => setConfirmarExclusao(true)}
                     disabled={salvando}
                  />
               </PermBased>
            )}
         </DetailHeader>

         {!ehNova && isError && (
            <StaleNotice
               message="Não foi possível atualizar a missão"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}
         {!podeSalvar && (
            <p className="px-1 text-xs text-slate-600">
               Você não tem permissão para {ehNova ? "criar" : "editar"}{" "}
               missões.
            </p>
         )}
         {temApuracao && sujo && (
            <Alert tone="warning">
               <strong>Alterações não salvas.</strong> Os valores abaixo são da
               última apuração salva e serão recalculados ao salvar.
            </Alert>
         )}

         {temApuracao && (
            <dl
               aria-label="Apuração salva"
               className={`${CARTAO} flex flex-wrap gap-x-7 gap-y-2 p-3.5 text-xs`}
            >
               {[
                  ["Percentual do soldo", apurado.percentual],
                  ["Multiplicador", apurado.multiplicador.replace(".", ",")],
                  [
                     "Dias contados",
                     apurado.trechos.reduce((n, t) => n + t.dias_contados, 0),
                  ],
               ].map(([rotulo, valor]) => (
                  <div key={rotulo}>
                     <dt className="text-slate-600">{rotulo}</dt>
                     <dd
                        className={`text-base font-bold tabular-nums ${sujo ? "text-slate-500" : "text-slate-900"}`}
                     >
                        {valor}
                     </dd>
                  </div>
               ))}
            </dl>
         )}

         {/* Travado no envio: missão nova troca de tela no sucesso e descartaria
             o que fosse digitado depois do clique. */}
         <fieldset disabled={salvando} className="min-w-0 space-y-2">
            <div className={`${CARTAO} p-3.5`}>
               <Field
                  id="missao-desc"
                  label="Descrição"
                  error={
                     erros.descricao ? { message: erros.descricao } : undefined
                  }
               >
                  <Input
                     value={descricao}
                     onChange={(e) => setDescricao(e.target.value)}
                     placeholder="OS 168-BAGL-26042026"
                     disabled={!podeSalvar}
                  />
               </Field>
            </div>

            <section
               ref={trechosRef}
               aria-labelledby="gle-trechos"
               className={CARTAO}
            >
               <div className="flex items-center gap-2 border-b border-slate-200 px-3.5 py-2">
                  <h2
                     id="gle-trechos"
                     className="text-sm font-bold text-slate-900"
                  >
                     Trechos
                  </h2>
                  {podeSalvar && (
                     <Button
                        variant="outline"
                        size="xs"
                        className="ml-auto"
                        aria-label="Adicionar trecho"
                        onClick={() =>
                           setTrechos((ts) => [...ts, novoTrecho()])
                        }
                     >
                        <HiPlus aria-hidden />
                        Adicionar
                     </Button>
                  )}
               </div>
               <ul className="divide-y divide-slate-200">
                  {trechos.map((trecho, i) => (
                     <TrechoRow
                        key={trecho.uid}
                        trecho={trecho}
                        numero={i + 1}
                        locais={locais}
                        carregandoLocais={!localidades && !erroLocalidades}
                        apurado={apuracaoDe(trecho)}
                        temApuracao={temApuracao}
                        erro={erros[trecho.uid]}
                        podeSalvar={podeSalvar}
                        onChange={(patch) =>
                           setTrechos((ts) =>
                              ts.map((t) =>
                                 t.uid === trecho.uid ? { ...t, ...patch } : t
                              )
                           )
                        }
                        onRemove={
                           trechos.length > 1 && podeSalvar
                              ? () => tirarTrecho(trecho.uid, i)
                              : undefined
                        }
                     />
                  ))}
               </ul>
               {erros.trechos && (
                  <p className="px-3.5 py-2 text-xs text-red-600" role="alert">
                     {erros.trechos}
                  </p>
               )}
               {/* Sem a lista o seletor do trecho fica vazio: diz por quê, em
                   vez de parecer que nada está cadastrado. */}
               {erroLocalidades && !localidades && (
                  <StaleNotice
                     role="alert"
                     className="m-2"
                     message="Não foi possível carregar as localidades"
                     onRetry={() => recarregarLocalidades()}
                     retrying={buscandoLocalidades}
                  />
               )}
            </section>

            <MilitaresPicker
               selecionados={militares}
               apurados={apurado?.militares}
               onChange={setMilitares}
               podeSalvar={podeSalvar}
               erro={erros.militares}
            />
         </fieldset>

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
