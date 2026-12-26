/**
 * Seção "Horas anteriores": saldo de horas voadas antes do FATCONTROL. Mostra só
 * o que foi cadastrado — nunca somado às etapas (decisão do produto). O
 * cadastro é da pessoa; a rota chega nela pelo tripulante. Ver
 * `docs/dominio/cadastro-horas-anteriores.md`.
 *
 * Não há rascunho na página: cada ação busca o cadastro atual, aplica sobre ele
 * aquela única alteração e envia o `PUT`.
 */

import { useEffect, useRef, useState } from "react";
import { DetailSection } from "@/components/detalhe/DetailSection";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ActionMenu } from "@/components/ui/action-menu";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { HiPencil, HiPlus, HiTrash } from "react-icons/hi";
import type {
   HorasAntLinha,
   ProjetoRef,
} from "services/routes/ops/horasAnteriores";
import { isNotFoundError } from "utils/apiErrors";
import { formatDateFull } from "utils/dateHandler";
import { toastSucesso } from "utils/toastSucesso";
import { useToast } from "@/app/context/toast";
import {
   useBuscarHorasAnteriores,
   useExcluirHorasAnteriores,
   useHorasAnteriores,
   useSalvarHorasAnteriores,
} from "@/hooks/queries/useHorasAnteriores";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { HorasAnterioresCadastroModal } from "./HorasAnterioresCadastroModal";
import { HorasAnterioresLinhaModal } from "./HorasAnterioresLinhaModal";
import {
   HorasAnterioresTabela,
   idEditarLinha,
   idRemoverLinha,
} from "./HorasAnterioresTabela";
import {
   AGUARDE,
   CONFLITOS,
   LINHAS_MAX,
   mensagemDeFalha,
   Recusa,
   removerLinha,
   type Alteracao,
   type ResultadoGravacao,
} from "./horasAnterioresForm";
import { ErrorState } from "@/components/ui/ErrorState";

const ID_CADASTRAR = "horas-ant-cadastrar";
const ID_ADICIONAR = "horas-ant-adicionar";
const ID_MENU = "horas-ant-menu";
const ID_ESGOTADO = "horas-ant-esgotado";

const TITULO = "Horas anteriores";

export function HorasAnterioresSkeleton() {
   return (
      <DetailSection title={TITULO}>
         <div role="status" className="space-y-3">
            <span className="sr-only">Carregando horas anteriores…</span>
            <Skeleton className="h-4 w-72 max-w-full" />
            <Skeleton className="h-28 w-full" />
         </div>
      </DetailSection>
   );
}

interface TripHorasAnterioresProps {
   tripId: number;
   /** Vínculo ativo na organização: sem ele a API recusa a escrita. */
   ativo: boolean;
   /**
    * `false` com a aba escondida (voltar/avançar do navegador): os modais são
    * portais fora dela e precisam sair junto, sem perder o que têm.
    */
   visivel?: boolean;
}

export function TripHorasAnteriores({
   tripId,
   ativo,
   visivel = true,
}: TripHorasAnterioresProps) {
   const { data, isError, isFetching, refetch } = useHorasAnteriores(tripId);
   const salvar = useSalvarHorasAnteriores(tripId);
   const buscar = useBuscarHorasAnteriores(tripId);
   const excluir = useExcluirHorasAnteriores(tripId);
   const { hasPerm } = usePermBased();
   const { push } = useToast();
   /** Data e observação. */
   const [editando, setEditando] = useState(false);
   /** Linha em edição (`original: null` = nova); `null` = modal fechado. */
   const [modal, setModal] = useState<{
      original: HorasAntLinha | null;
   } | null>(null);
   const [removendo, setRemovendo] = useState<HorasAntLinha | null>(null);
   const [excluindo, setExcluindo] = useState(false);
   // Vêm na resposta de cada `PUT`; vale sempre o último.
   const [avisos, setAvisos] = useState<ProjetoRef[]>([]);
   // Duas gravações em voo partiriam do mesmo cadastro e uma apagaria a outra.
   const gravandoRef = useRef(false);
   // Cobre a busca e o `PUT`; `salvar.isPending` só cobre o segundo.
   const [gravando, setGravando] = useState(false);

   const temPermissao = hasPerm("ops.tripulantes", "update");
   const podeEditar = temPermissao && ativo;
   // Desativado com algo aberto: fecha, a API recusaria a gravação.
   if (!podeEditar && (editando || modal || removendo || excluindo)) {
      setEditando(false);
      setModal(null);
      setRemovendo(null);
      setExcluindo(false);
   }

   // Foco para quando o botão de origem deixa de existir: espera o alvo
   // aparecer habilitado, já sem o modal por cima.
   const [foco, setFoco] = useState<string | null>(null);
   const ocupado = gravando || excluir.isPending;
   const comModal = !!(editando || modal || removendo || excluindo);
   useEffect(() => {
      // Aba escondida: o pedido espera ela voltar.
      if (!foco || !visivel || comModal || ocupado) return;
      const frame = requestAnimationFrame(() => {
         let alvo = document.getElementById(foco);
         // A linha sumiu num refetch: o pedido não fica guardado.
         const deLinha =
            foco.startsWith(idEditarLinha("")) ||
            foco.startsWith(idRemoverLinha(""));
         if (!alvo && deLinha) alvo = document.getElementById(ID_ADICIONAR);
         // "Adicionar" fica desabilitado quando o catálogo se esgota.
         if (alvo?.matches(":disabled"))
            alvo = document.getElementById(ID_MENU);
         if (!alvo) return;
         alvo.focus();
         setFoco(null);
      });
      return () => cancelAnimationFrame(frame);
   }, [foco, visivel, comModal, ocupado, data]);

   if (!data) {
      if (!isError) return <HorasAnterioresSkeleton />;
      return (
         <DetailSection title={TITULO}>
            <ErrorState
               embedded
               title="Não foi possível carregar as horas anteriores"
               onRetry={refetch}
               retrying={isFetching}
            />
         </DetailSection>
      );
   }

   const cadastro = data;
   const temCadastro = !!cadastro.data_cadastro;
   const semMaisProjetos =
      cadastro.linhas.length >= Math.min(LINHAS_MAX, cadastro.catalogo.length);
   // Projeto que já ganhou linha (ex.: incluído por fora) sai do alerta.
   const semLinha = temCadastro
      ? avisos.filter(
           (p) => !cadastro.linhas.some((l) => l.projeto === p.projeto)
        )
      : [];

   function travar(valor: boolean) {
      gravandoRef.current = valor;
      setGravando(valor);
   }

   /** Outra sessão mudou o que se ia alterar: fecha e avisa; nada é enviado. */
   function descartar(conflito: keyof typeof CONFLITOS) {
      push({ message: CONFLITOS[conflito], type: "warning" });
      setEditando(false);
      setModal(null);
      setRemovendo(null);
      if (conflito === "excluido") {
         setAvisos([]);
         setFoco(ID_CADASTRAR);
         return;
      }
      setFoco(ID_ADICIONAR);
   }

   /** Aplica a alteração sobre o cadastro atual e envia. Falha é lançada. */
   async function gravar(alterar: Alteracao): Promise<ResultadoGravacao> {
      if (gravandoRef.current) return "ocupado";
      travar(true);
      try {
         const preparo = alterar(await buscar());
         if ("conflito" in preparo) {
            descartar(preparo.conflito);
            return "descartado";
         }
         if ("recusa" in preparo)
            throw new Recusa(preparo.recusa, preparo.erros);
         const { data: salvo, message } = await salvar.mutateAsync(
            preparo.payload
         );
         setAvisos(salvo.avisos);
         push(toastSucesso(message, "Horas anteriores salvas"));
         return "salvo";
      } finally {
         travar(false);
      }
   }

   async function confirmarRemocao() {
      const linha = removendo;
      if (!linha) return;
      let vizinha: string | undefined;
      try {
         const resultado = await gravar((atual) => {
            const i = atual.linhas.findIndex(
               (l) => l.projeto === linha.projeto
            );
            vizinha = (atual.linhas[i + 1] ?? atual.linhas[i - 1])?.projeto;
            return removerLinha(atual, linha.projeto);
         });
         if (resultado === "ocupado")
            return push({ message: AGUARDE, type: "warning" });
         if (resultado === "salvo")
            setFoco(vizinha ? idEditarLinha(vizinha) : ID_ADICIONAR);
         setRemovendo(null);
      } catch (err: unknown) {
         push({
            message: mensagemDeFalha(err, "Erro ao remover o projeto"),
            type: "error",
         });
         setRemovendo(null);
      }
   }

   async function confirmarExclusao() {
      if (gravandoRef.current)
         return push({ message: AGUARDE, type: "warning" });
      travar(true);
      try {
         const { message } = await excluir.mutateAsync();
         setAvisos([]);
         setFoco(ID_CADASTRAR);
         push(toastSucesso(message, "Horas anteriores excluídas"));
      } catch (err: unknown) {
         // Já excluído por outra sessão: mesmo desfecho do conflito.
         if (isNotFoundError(err)) return descartar("excluido");
         push({
            message: mensagemDeFalha(
               err,
               "Erro ao excluir as horas anteriores"
            ),
            type: "error",
         });
      } finally {
         travar(false);
         setExcluindo(false);
      }
   }

   return (
      <DetailSection
         title={TITULO}
         description={
            cadastro.data_cadastro ? (
               <>
                  Voadas antes de {formatDateFull(cadastro.data_cadastro)}, data
                  do extrato oficial
                  {cadastro.obs && (
                     <span className="block wrap-anywhere whitespace-pre-line">
                        {cadastro.obs}
                     </span>
                  )}
               </>
            ) : (
               "Nenhuma hora voada antes do FATCONTROL foi cadastrada."
            )
         }
         actions={
            podeEditar &&
            (temCadastro ? (
               <>
                  <HeaderAction
                     id={ID_ADICIONAR}
                     variant="outline"
                     size="xs"
                     icon={HiPlus}
                     label="Adicionar projeto"
                     disabled={ocupado || semMaisProjetos}
                     aria-describedby={
                        semMaisProjetos ? ID_ESGOTADO : undefined
                     }
                     onClick={() => setModal({ original: null })}
                  />
                  <ActionMenu
                     id={ID_MENU}
                     label="Mais ações das horas anteriores"
                     disabled={ocupado}
                     actions={[
                        {
                           label: "Editar data e observação",
                           icon: HiPencil,
                           onSelect: () => setEditando(true),
                        },
                        {
                           label: "Excluir horas anteriores",
                           icon: HiTrash,
                           danger: true,
                           onSelect: () => setExcluindo(true),
                        },
                     ]}
                  />
               </>
            ) : (
               <Button
                  id={ID_CADASTRAR}
                  variant="outline"
                  size="xs"
                  onClick={() => setEditando(true)}
               >
                  Cadastrar horas
               </Button>
            ))
         }
      >
         {isError && (
            <StaleNotice
               message="Não foi possível atualizar as horas anteriores"
               onRetry={() => refetch()}
               retrying={isFetching}
            />
         )}
         {semLinha.length > 0 && (
            <Alert tone="warning" onDismiss={() => setAvisos([])}>
               Há voos anteriores à data de cadastro em{" "}
               <strong>
                  {semLinha.map((p) => p.modelo.toUpperCase()).join(", ")}
               </strong>{" "}
               sem linha no cadastro. As horas desses projetos antes da data
               deixam de contar.
            </Alert>
         )}
         {temCadastro &&
            (cadastro.linhas.length === 0 ? (
               <p className="text-xs text-slate-500">
                  Nenhum projeto informado: o saldo anterior é zero.
               </p>
            ) : (
               <HorasAnterioresTabela
                  linhas={cadastro.linhas}
                  podeEditar={podeEditar}
                  ocupado={ocupado}
                  onEditar={(original) => setModal({ original })}
                  onRemover={setRemovendo}
               />
            ))}
         {temCadastro && podeEditar && semMaisProjetos && (
            <p id={ID_ESGOTADO} className="text-xs text-slate-500">
               {cadastro.linhas.length >= LINHAS_MAX
                  ? `Máximo de ${LINHAS_MAX} projetos`
                  : "Todos os projetos já foram incluídos"}
            </p>
         )}
         {temPermissao && !ativo && (
            <p className="text-xs text-slate-500">
               Tripulante inativo: ative-o para alterar as horas anteriores.
            </p>
         )}

         <HorasAnterioresCadastroModal
            show={editando}
            visivel={visivel}
            cadastro={cadastro}
            salvando={gravando}
            onGravar={gravar}
            onSalvo={() => {
               setFoco(temCadastro ? ID_MENU : ID_ADICIONAR);
               setEditando(false);
            }}
            onFechar={() => {
               setFoco(temCadastro ? ID_MENU : ID_CADASTRAR);
               setEditando(false);
            }}
         />
         <HorasAnterioresLinhaModal
            show={!!modal}
            visivel={visivel}
            cadastro={cadastro}
            original={modal?.original ?? null}
            salvando={gravando}
            onGravar={gravar}
            onSalvo={(projeto, total) => {
               // "Adicionar" fica indisponível quando o catálogo se esgota.
               const esgotou =
                  total >= Math.min(LINHAS_MAX, cadastro.catalogo.length);
               setFoco(
                  modal?.original || esgotou
                     ? idEditarLinha(projeto)
                     : ID_ADICIONAR
               );
               setModal(null);
            }}
            onFechar={() => {
               // A janela não devolve o foco sozinha (`finalFocus`).
               setFoco(
                  modal?.original
                     ? idEditarLinha(modal.original.projeto)
                     : ID_ADICIONAR
               );
               setModal(null);
            }}
         />
         <ConfirmModal
            show={visivel && !!removendo}
            title="Remover projeto?"
            description={
               <>
                  As horas anteriores de{" "}
                  <strong>{removendo?.modelo.toUpperCase()}</strong> serão
                  apagadas do cadastro.
               </>
            }
            confirmButtonText="Remover"
            isLoading={gravando}
            onClose={() => {
               if (removendo) setFoco(idRemoverLinha(removendo.projeto));
               setRemovendo(null);
            }}
            onConfirm={confirmarRemocao}
         />
         <ConfirmModal
            show={visivel && excluindo}
            title="Excluir horas anteriores?"
            description="A data de cadastro e as horas de todos os projetos serão apagadas. Os totais voltam a contar só as etapas lançadas no FATCONTROL."
            confirmButtonText="Excluir"
            isLoading={excluir.isPending}
            onClose={() => {
               setFoco(ID_MENU);
               setExcluindo(false);
            }}
            onConfirm={confirmarExclusao}
         />
      </DetailSection>
   );
}
