"use client";

import { useState } from "react";
import { FaCalendarCheck } from "react-icons/fa6";
import { HiOutlineUsers } from "react-icons/hi";

import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { FuncBadge } from "@/components/lista/FuncBadge";
import { ListaCadastro } from "@/components/lista/ListaCadastro";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { usePaop, usePaops } from "@/hooks/queries/usePaops";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import {
   getNumberParam,
   useSearchParamsUpdater,
} from "@/hooks/useSearchParamsState";
import { cn } from "@/lib/utils";
import type {
   PaopResumo,
   PaopSubprogramaItem,
} from "services/routes/instrucao/paops";
import { contar } from "utils/plural";
import {
   Codigo,
   Descricao,
   gruposPorTipo,
   LinhaSubprograma,
   TERMO_SUBPROGRAMA as TERMO,
   useFiltroSubprogramas,
} from "../subprogramas/components/filtroSubprogramas";
import { MontarPlanoModal } from "./components/MontarPlanoModal";
import { PaopAnoBar } from "./components/PaopAnoBar";
import { PaopModal } from "./components/PaopModal";

const RECURSO = "instrucao.paop";
const doItem = (item: PaopSubprogramaItem) => item.subprograma;

function Matriculados({ item }: { item: PaopSubprogramaItem }) {
   const total = item.tripulantes.length;
   return (
      <span
         className={cn(
            "inline-flex items-center gap-1 tabular-nums",
            total ? "font-semibold text-slate-900" : "text-slate-500"
         )}
      >
         <HiOutlineUsers aria-hidden className="size-4" />
         {total}
         <span className="sr-only">
            {total === 1 ? " matriculado" : " matriculados"}
         </span>
      </span>
   );
}

/**
 * PAOP — plano anual de operação e preparo da unidade.
 *
 * Um plano por ano (uq uae+ano), então a tela é um seletor de ano em vez de
 * listagem com página de detalhe: escolhe-se o ano e trabalha-se nele.
 */
export default function PaopPage() {
   const anos = usePaops();
   const paops = anos.data ?? [];
   const { hasPerm } = usePermBased();
   const podeCriar = hasPerm(RECURSO, "create");
   const podeEditar = hasPerm(RECURSO, "update");
   const podeExcluir = hasPerm(RECURSO, "delete");

   // O ano mora na URL, para voltar do subprograma no mesmo plano. Sem ele, ou
   // com um que não existe: o que já está em tela; na abertura, o corrente, que
   // é o de trabalho, ou o mais recente.
   const { searchParams, setParams } = useSearchParamsUpdater();
   const anoDaUrl = getNumberParam(searchParams, "ano");
   const [anoExibido, escolherAno] = useEscolhaDaUrl(anoDaUrl, (ano) =>
      setParams({ ano: String(ano) })
   );
   const [emTela, setEmTela] = useState<number | null>(null);
   const planoDe = (ano: number | undefined): PaopResumo | undefined =>
      paops.find((p) => p.ano === ano) ??
      paops.find((p) => p.id === emTela) ??
      paops.find((p) => p.ano === new Date().getFullYear()) ??
      paops[0];
   const selecionado = planoDe(anoDaUrl);

   const plano = usePaop(selecionado?.id ?? null);
   const paop = selecionado ? plano.data : undefined;
   // Releitura em andamento ou falha: o plano em tela pode estar velho.
   const planoAtualizado = !!paop && !plano.isError && !plano.isFetching;

   const semPlanos = anos.data?.length === 0;
   const itens = semPlanos ? [] : paop?.subprogramas;
   const fonte = selecionado ? plano : anos;
   const { lista, temFiltro, barra, semResultado } = useFiltroSubprogramas(
      itens,
      doItem,
      fonte.isError
   );

   const [editando, setEditando] = useState<PaopResumo | null>(null);
   // É o id, e não um booleano: se a seleção mudar por baixo, a janela some em
   // vez de gravar no outro plano.
   const [montando, setMontando] = useState<number | null>(null);
   // Sem fixar, o plano do ano corrente criado por outra pessoa tomaria a tela
   // de quem está montando outro.
   if (selecionado && selecionado.id !== emTela) {
      setEmTela(selecionado.id);
      setMontando(null);
   }

   const anosVelhos = anos.isError && !!anos.data;
   const planoVelho = plano.isError && !!paop;

   return (
      <ListaCadastro
         tone="brand"
         section="Instrução"
         icon={FaCalendarCheck}
         title="PAOP"
         nome={selecionado ? "o plano" : "os PAOPs"}
         termo={TERMO}
         nota={
            !selecionado || !itens
               ? ""
               : temFiltro
                 ? `${lista.length} de ${contar(itens.length, TERMO)}`
                 : contar(itens.length, TERMO)
         }
         // O dado antigo segue em tela, com o aviso daqui, que diz o que falhou.
         consulta={{
            data: lista,
            isError: !itens && fonte.isError,
            isFetching: fonte.isFetching,
            isPlaceholderData: false,
            error: fonte.error,
            refetch: fonte.refetch,
         }}
         filtros={
            <>
               {(anosVelhos || planoVelho) && (
                  <StaleNotice
                     message={`${
                        anosVelhos && planoVelho
                           ? "Não foi possível atualizar a lista de anos e o plano"
                           : anosVelhos
                             ? "Não foi possível atualizar a lista de anos"
                             : "Não foi possível atualizar o plano"
                     } — mostrando os últimos dados.`}
                     onRetry={() => {
                        if (anosVelhos) anos.refetch();
                        if (planoVelho) plano.refetch();
                     }}
                     retrying={
                        (anosVelhos && anos.isFetching) ||
                        (planoVelho && plano.isFetching)
                     }
                  />
               )}
               {selecionado ? (
                  <PaopAnoBar
                     paops={paops}
                     selecionado={selecionado}
                     anoExibido={planoDe(anoExibido).ano}
                     onAno={escolherAno}
                     onEditar={
                        podeEditar || podeExcluir
                           ? () => setEditando(selecionado)
                           : undefined
                     }
                     onMontar={
                        podeEditar
                           ? () => setMontando(selecionado.id)
                           : undefined
                     }
                     // Salvar substitui a relação inteira: partir de um plano
                     // ausente ou velho removeria o que já está nele.
                     montarTravado={!planoAtualizado}
                  />
               ) : (
                  !anos.data &&
                  !anos.isError && <Skeleton className="h-14 w-full" />
               )}
               {barra}
            </>
         }
         grupos={gruposPorTipo(lista, doItem)}
         chave={(item) => item.id}
         rotulo={(item) => `subprograma ${item.subprograma.codigo}`}
         href={(item) => `/instrucao/paop/${selecionado.id}/${item.id}`}
         colunas={[
            {
               label: "Código",
               className: "whitespace-nowrap",
               esqueleto: "w-14",
               celula: (item) => <Codigo s={item.subprograma} />,
            },
            {
               label: "Descrição",
               className: "w-full max-w-0",
               esqueleto: "w-56",
               celula: (item) => <Descricao s={item.subprograma} />,
            },
            {
               label: "Matriculados",
               className: "whitespace-nowrap",
               esqueleto: "w-8",
               celula: (item) => <Matriculados item={item} />,
            },
            {
               label: "Função",
               className: "whitespace-nowrap",
               esqueleto: "h-5 w-11",
               celula: (item) => <FuncBadge func={item.subprograma.func} />,
            },
         ]}
         linha={(item) => (
            <LinhaSubprograma
               s={item.subprograma}
               extra={<Matriculados item={item} />}
            />
         )}
         linhasNoCelular={2}
         novoEmDestaque
         novo={podeCriar ? "Novo PAOP" : undefined}
         // Criar só depende dos anos, não do plano em tela.
         podeAbrirNovo={!!anos.data}
         vazio={
            semResultado ??
            (semPlanos
               ? {
                    title: "Nenhum PAOP aberto",
                    description:
                       "Abra o plano do ano para montar a relação de subprogramas.",
                 }
               : {
                    title: "Plano sem subprogramas",
                    description: podeEditar
                       ? "Use “Montar plano” para montar a relação deste ano."
                       : "A relação deste ano ainda não foi montada.",
                 })
         }
         janela={(_, onClose) => (
            <PaopModal
               plano={null}
               anosOcupados={paops.map((p) => p.ano)}
               onCriado={escolherAno}
               onClose={onClose}
            />
         )}
      >
         {editando && (
            <PaopModal
               plano={paops.find((p) => p.id === editando.id) ?? editando}
               readOnly={!podeEditar}
               podeExcluir={podeExcluir}
               onClose={() => setEditando(null)}
            />
         )}
         {paop && montando === paop.id && (
            <MontarPlanoModal
               paop={paop}
               plano={{
                  atualizado: planoAtualizado,
                  falhou: plano.isError,
                  buscando: plano.isFetching,
                  tentar: plano.refetch,
               }}
               onClose={() => setMontando(null)}
            />
         )}
      </ListaCadastro>
   );
}
