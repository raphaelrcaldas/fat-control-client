/**
 * Aba "Horas anteriores": saldo de horas voadas antes do FATCONTROL. Mostra só
 * o que foi cadastrado — nunca somado às etapas (decisão do produto). O
 * cadastro é da pessoa; a rota chega nela pelo tripulante. Ver
 * `docs/dominio/cadastro-horas-anteriores.md`.
 *
 * Não há rascunho na página: cada ação busca o cadastro atual, aplica sobre ele
 * aquela única alteração e envia o `PUT`.
 */

import { useEffect, useRef, useState } from "react";
import { Alert, Button } from "flowbite-react";
import { HiClock, HiExclamation, HiPlus, HiTrash } from "react-icons/hi";
import type {
   HorasAntLinha,
   ProjetoRef,
} from "services/routes/ops/horasAnteriores";
import { isNotFoundError } from "utils/apiErrors";
import { toastSucesso } from "utils/toastSucesso";
import { useToast } from "@/app/context/toast";
import {
   useBuscarHorasAnteriores,
   useExcluirHorasAnteriores,
   useHorasAnteriores,
   useSalvarHorasAnteriores,
} from "@/hooks/queries/useHorasAnteriores";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { HistoricoRefetchAviso } from "@/components/audit/HistoricoRefetchAviso";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { SectionCard } from "@/app/(home)/users/components/SectionCard";
import {
   CampoDataCadastro,
   CampoObservacao,
   type ResultadoGravacao,
} from "./HorasAnterioresCampos";
import { HorasAnterioresLinhaModal } from "./HorasAnterioresLinhaModal";
import {
   HorasAnterioresTabela,
   idEditarLinha,
   idRemoverLinha,
} from "./HorasAnterioresTabela";
import { TripHorasAnterioresSkeleton } from "./TripHorasAnterioresSkeleton";
import {
   AGUARDE,
   alterarData,
   alterarObs,
   conflitoComData,
   CONFLITOS,
   LINHAS_MAX,
   mensagemDeFalha,
   Recusa,
   removerLinha,
   type Alteracao,
} from "./horasAnterioresForm";

const ID_CADASTRAR = "horas-ant-cadastrar";
const ID_ADICIONAR = "horas-ant-adicionar";
const ID_EXCLUIR = "horas-ant-excluir";
const ID_ESGOTADO = "horas-ant-esgotado";
const NADA_EDITANDO = { data: false, obs: false };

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
   // Os dois campos podem estar abertos ao mesmo tempo, como na aba vizinha.
   const [editando, setEditando] = useState(NADA_EDITANDO);
   /** Linha em edição (`original: null` = nova); `null` = modal fechado. */
   const [modal, setModal] = useState<{
      original: HorasAntLinha | null;
   } | null>(null);
   const [removendo, setRemovendo] = useState<HorasAntLinha | null>(null);
   const [excluindo, setExcluindo] = useState(false);
   // O editor da data foi aberto por "Cadastrar horas". Guardado na abertura:
   // um refetch pode criar ou excluir o cadastro com o campo aberto.
   const criandoRef = useRef(false);
   // Vêm na resposta de cada `PUT`; vale sempre o último.
   const [avisos, setAvisos] = useState<ProjetoRef[]>([]);
   // Duas gravações em voo partiriam do mesmo cadastro e uma apagaria a outra.
   const gravandoRef = useRef(false);
   // Cobre a busca e o `PUT`; `salvar.isPending` só cobre o segundo.
   const [gravando, setGravando] = useState(false);

   const temPermissao = hasPerm("ops.tripulantes", "update");
   const podeEditar = temPermissao && ativo;
   // Desativado com algo aberto: fecha, a API recusaria a gravação.
   const comCampo = editando.data || editando.obs;
   if (!podeEditar && (comCampo || modal || removendo || excluindo)) {
      setEditando(NADA_EDITANDO);
      setModal(null);
      setRemovendo(null);
      setExcluindo(false);
   }

   // Foco para quando o botão de origem deixa de existir: espera o alvo
   // aparecer habilitado, já sem o modal por cima.
   const [foco, setFoco] = useState<string | null>(null);
   const ocupado = gravando || excluir.isPending;
   const comModal = !!(modal || removendo || excluindo);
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
            alvo = document.getElementById(ID_EXCLUIR);
         if (!alvo) return;
         alvo.focus();
         setFoco(null);
      });
      return () => cancelAnimationFrame(frame);
   }, [foco, visivel, comModal, ocupado, data]);

   if (!data) {
      if (!isError)
         return <TripHorasAnterioresSkeleton podeEditar={podeEditar} />;
      return (
         <div
            role="alert"
            className="flex flex-col items-center gap-3 py-14 text-center"
         >
            <p className="text-sm text-gray-500">
               Não foi possível carregar as horas anteriores.
            </p>
            <Button
               color="primary"
               size="xs"
               onClick={() => refetch()}
               disabled={isFetching}
            >
               Tentar novamente
            </Button>
         </div>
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
      setModal(null);
      setRemovendo(null);
      if (conflito === "excluido") {
         setEditando(NADA_EDITANDO);
         setAvisos([]);
         setFoco(ID_CADASTRAR);
         return;
      }
      // Quem cadastrava vê o cadastro do outro, sem o editor por cima.
      if (conflito === "ja-criado")
         setEditando((atual) => ({ ...atual, data: false }));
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
         setEditando(NADA_EDITANDO);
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

   const abrirCampo = (nome: "data" | "obs", aberto: boolean) =>
      setEditando((atual) => ({ ...atual, [nome]: aberto }));

   const campoProps = (nome: "data" | "obs") => ({
      podeEditar,
      editando: editando[nome],
      ocupado,
      onEditar: () => {
         if (nome === "data") criandoRef.current = false;
         abrirCampo(nome, true);
      },
      onFechar: () => abrirCampo(nome, false),
   });

   return (
      <div className="space-y-2">
         {isError && (
            <HistoricoRefetchAviso
               mensagem="Não foi possível atualizar as horas anteriores"
               onRetry={() => refetch()}
               isRetrying={isFetching}
            />
         )}
         {semLinha.length > 0 && (
            <Alert
               className="p-3.5 text-xs"
               color="warning"
               icon={HiExclamation}
               onDismiss={() => setAvisos([])}
            >
               Há voos anteriores à data de cadastro em{" "}
               <strong>
                  {semLinha.map((p) => p.modelo.toUpperCase()).join(", ")}
               </strong>{" "}
               sem linha no cadastro. As horas desses projetos antes da data
               deixam de contar.
            </Alert>
         )}

         {temCadastro || editando.data ? (
            <SectionCard
               title="Horas anteriores"
               icon={HiClock}
               bodyClassName="divide-y divide-slate-100"
            >
               <CampoDataCadastro
                  {...campoProps("data")}
                  valor={cadastro.data_cadastro}
                  conflito={(nova) => conflitoComData(cadastro.linhas, nova)}
                  onSalvar={async (nova) => {
                     const resultado = await gravar((atual) =>
                        alterarData(atual, nova, criandoRef.current)
                     );
                     // Criado o cadastro, "Cadastrar horas" deixa de existir.
                     if (resultado === "salvo" && !temCadastro)
                        setFoco(ID_ADICIONAR);
                     return resultado;
                  }}
                  onCancelar={() => {
                     // Cancelado o primeiro cadastro, o campo some junto.
                     if (!temCadastro) setFoco(ID_CADASTRAR);
                  }}
               />
               {temCadastro && (
                  <>
                     <CampoObservacao
                        {...campoProps("obs")}
                        valor={cadastro.obs}
                        onSalvar={(obs) =>
                           gravar((atual) => alterarObs(atual, obs))
                        }
                     />
                     {cadastro.linhas.length === 0 ? (
                        <p className="px-4 py-3.5 text-xs text-gray-500">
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
                     )}
                     {podeEditar && (
                        <div className="flex items-start justify-between gap-2 px-4 py-2.5">
                           <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <Button
                                 id={ID_ADICIONAR}
                                 color="light"
                                 size="xs"
                                 disabled={ocupado || semMaisProjetos}
                                 aria-describedby={
                                    semMaisProjetos ? ID_ESGOTADO : undefined
                                 }
                                 onClick={() => setModal({ original: null })}
                              >
                                 <HiPlus className="mr-1.5 h-4 w-4 text-gray-600" />
                                 Adicionar projeto
                              </Button>
                              {semMaisProjetos && (
                                 <p
                                    id={ID_ESGOTADO}
                                    className="text-xs text-gray-500"
                                 >
                                    {cadastro.linhas.length >= LINHAS_MAX
                                       ? `Máximo de ${LINHAS_MAX} projetos`
                                       : "Todos os projetos já foram incluídos"}
                                 </p>
                              )}
                           </div>
                           <Button
                              color="light"
                              size="xs"
                              className="shrink-0"
                              id={ID_EXCLUIR}
                              disabled={ocupado}
                              onClick={() => setExcluindo(true)}
                           >
                              <HiTrash className="mr-1.5 h-4 w-4 text-red-600" />
                              Excluir
                           </Button>
                        </div>
                     )}
                  </>
               )}
            </SectionCard>
         ) : (
            <EmptyState
               icon={HiClock}
               titleAs="h2"
               title="Sem horas anteriores cadastradas"
               description="Informe primeiro a data de cadastro (a do extrato do sistema oficial); depois, as horas de cada projeto voadas antes do FATCONTROL."
               action={
                  podeEditar && (
                     <Button
                        id={ID_CADASTRAR}
                        color="primary"
                        size="xs"
                        className="mx-auto"
                        onClick={() => {
                           criandoRef.current = true;
                           abrirCampo("data", true);
                        }}
                     >
                        Cadastrar horas
                     </Button>
                  )
               }
            />
         )}

         {temPermissao && !ativo && (
            <p className="px-1 text-xs text-gray-500">
               Tripulante inativo: ative-o para alterar as horas anteriores.
            </p>
         )}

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
               // No clique fora o Flowbite não devolve o foco sozinho.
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
               setFoco(ID_EXCLUIR);
               setExcluindo(false);
            }}
            onConfirm={confirmarExclusao}
         />
      </div>
   );
}
