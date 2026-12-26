"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { Button, Drawer } from "flowbite-react";
import { HiChevronLeft, HiX } from "react-icons/hi";
import type {
   MissaoCustos,
   MissaoCustosComValores,
   Pernoite,
} from "services/routes/cegep/missoes";
import { SituacaoCustoAviso } from "../../../components/SituacaoCustoAviso";
import type { CorCidade } from "../../coresPernoites";
import { CustoGrupoSituacao } from "./CustoGrupoSituacao";
import {
   TEXTOS_CUSTO,
   acrescimosMissao,
   coresPernoitesCusto,
   detalheMilitar,
   estadoCusto,
   gruposPorSituacao,
   pernoitesCusto,
   rotuloMemoriaDe,
   temValores,
   textoApuradoEm,
   valorCheio,
   type DetalheMilitarCusto,
   type GrupoSituacaoCusto,
   type ParcelaCusto,
   type PernoiteCusto,
} from "./custosMissao";

interface CustoPainelProps {
   open: boolean;
   onClose: () => void;
   custos: MissaoCustos;
   /** `null` = lista "Todos". */
   militarId: number | null;
   onSelecionar: (userId: number | null) => void;
   pernoitesMissao: Pick<
      Pernoite,
      "id" | "data_ini" | "data_fim" | "cidade_id"
   >[];
}

/** Marcador de pernoite que não existe mais na missão (fora do mapa de cores). */
const COR_NEUTRA = "bg-slate-300";

/**
 * Painel lateral "Memória de cálculo" do custo da missão: Drawer do Flowbite
 * à direita, sempre montado (o conteúdo segue no DOM fechado, para a saída
 * deslizar com ele). Mostra a lista "Todos" (por situação e por pernoite) ou
 * o detalhe de um militar (`militarId`).
 *
 * Nenhuma conta aqui: todo valor e todo texto vêm de `custosMissao.ts`.
 */
export function CustoPainel({
   open,
   onClose,
   custos,
   militarId,
   onSelecionar,
   pernoitesMissao,
}: CustoPainelProps) {
   const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
   const fecharRef = useRef<HTMLButtonElement>(null);
   const tituloRef = useRef<HTMLHeadingElement>(null);
   const corpoRef = useRef<HTMLDivElement>(null);
   const abridorRef = useRef<HTMLElement | null>(null);
   const estavaAberto = useRef(false);

   const estado = estadoCusto(custos);
   const comValores =
      temValores(custos) && estado === "comValores" ? custos : null;
   // `militarId` que não está no cache cai na lista "Todos".
   const detalhe =
      comValores && militarId !== null
         ? detalheMilitar(comValores, militarId)
         : null;
   const chaveVista = detalhe ? detalhe.militar.userId : null;
   const vistaAnterior = useRef(chaveVista);

   useEffect(() => setPortalTarget(document.body), []);

   // Foco e rolagem: ao abrir, o foco vai ao botão de fechar; ao fechar,
   // volta a quem abriu (se ainda estiver na página); ao trocar entre lista e
   // detalhe, o corpo volta ao topo e o foco vai ao título — o botão clicado
   // desmonta, e sem isso o foco cairia no `body`.
   useEffect(() => {
      if (!portalTarget) return;
      const abriu = open && !estavaAberto.current;
      const fechou = !open && estavaAberto.current;
      const trocou = vistaAnterior.current !== chaveVista;
      estavaAberto.current = open;
      vistaAnterior.current = chaveVista;

      if ((abriu || trocou) && corpoRef.current) corpoRef.current.scrollTop = 0;
      if (abriu) {
         const ativo = document.activeElement;
         abridorRef.current =
            ativo instanceof HTMLElement && ativo !== document.body
               ? ativo
               : null;
         fecharRef.current?.focus();
      } else if (fechou) {
         if (abridorRef.current?.isConnected) abridorRef.current.focus();
         abridorRef.current = null;
      } else if (open && trocou) {
         tituloRef.current?.focus();
      }
   }, [open, chaveVista, portalTarget]);

   if (!portalTarget) return null;

   // O título visível é sempre "Memória de cálculo" (o militar já aparece em
   // destaque no corpo); o nome acessível do dialog diz de quem é.
   const nomeAcessivel = detalhe
      ? rotuloMemoriaDe(detalhe.militar.identificacao)
      : TEXTOS_CUSTO.memoriaCalculo;
   const aviso = (
      <SituacaoCustoAviso situacao={custos.situacao} variant="linha" />
   );

   let corpo: ReactNode;
   if (estado === "invalido") {
      corpo = (
         <>
            <p className="text-sm font-semibold text-slate-700">
               {TEXTOS_CUSTO.indisponivel}
            </p>
            {aviso}
            <p className="text-xs text-slate-500">{TEXTOS_CUSTO.semValores}</p>
         </>
      );
   } else if (!comValores) {
      corpo = (
         <>
            {aviso}
            <p className="text-xs text-slate-500">
               {TEXTOS_CUSTO.semPernoites}
            </p>
         </>
      );
   } else {
      const cores = coresPernoitesCusto(comValores, pernoitesMissao);
      corpo = (
         <>
            {aviso}
            {detalhe ? (
               <VistaDetalhe
                  detalhe={detalhe}
                  grupo={gruposPorSituacao(comValores).find(
                     (g) => g.sit === detalhe.militar.sit
                  )}
                  cores={cores}
               />
            ) : (
               <VistaTodos
                  custos={comValores}
                  cores={cores}
                  onSelecionar={onSelecionar}
               />
            )}
         </>
      );
   }

   // Portal no `body`: o `translate` do wrapper de PageTransition prenderia o
   // `fixed` do Drawer à página (ver notes/frontend-armadilhas.md).
   return createPortal(
      <Drawer
         open={open}
         onClose={onClose}
         position="right"
         aria-label={nomeAcessivel}
         // O Drawer aponta `aria-describedby` para um id que só o
         // `DrawerHeader` cria; sem ele, a referência ficaria órfã.
         aria-describedby={undefined}
         // Fechado, o Flowbite só desloca o painel para fora da tela: ele segue
         // montado como dialog modal, com os botões focáveis. `inert` tira o
         // conteúdo do tab order e da árvore de acessibilidade.
         inert={!open}
         aria-hidden={!open}
         className="top-(--altura-topo) flex h-[calc(100dvh-var(--altura-topo))] w-full flex-col overflow-hidden p-0 sm:w-[420px]"
      >
         <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 px-3 py-2">
            {detalhe && (
               <Button
                  color="alternative"
                  size="xs"
                  className="focus-visible:outline-primary-500 shrink-0 focus:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid"
                  onClick={() => onSelecionar(null)}
               >
                  <HiChevronLeft aria-hidden className="mr-0.5 h-4 w-4" />
                  {TEXTOS_CUSTO.todos}
               </Button>
            )}
            <h2
               ref={tituloRef}
               tabIndex={-1}
               className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-800 outline-none"
            >
               {TEXTOS_CUSTO.memoriaCalculo}
            </h2>
            <button
               ref={fecharRef}
               type="button"
               onClick={onClose}
               aria-label={`${TEXTOS_CUSTO.fechar} ${TEXTOS_CUSTO.memoriaCalculo.toLowerCase()}`}
               className="focus-visible:outline-primary-500 grid size-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2"
            >
               <HiX aria-hidden className="h-5 w-5" />
            </button>
         </div>
         <div
            ref={corpoRef}
            data-testid="custo-painel-corpo"
            className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3"
         >
            {corpo}
         </div>
      </Drawer>,
      portalTarget
   );
}

// ============ Vistas ============

function VistaTodos({
   custos,
   cores,
   onSelecionar,
}: {
   custos: MissaoCustosComValores;
   cores: Map<number, CorCidade>;
   onSelecionar: (userId: number | null) => void;
}) {
   const grupos = gruposPorSituacao(custos);
   const pernoites = pernoitesCusto(custos);
   const acrescimos = acrescimosMissao(custos);
   const apuradoEm = textoApuradoEm(custos.calculado_em);

   return (
      <>
         <div className="flex items-baseline justify-between gap-3">
            <span className="shrink-0 text-xs text-slate-500">
               {TEXTOS_CUSTO.totalMissao}
            </span>
            <span className="text-lg font-bold whitespace-nowrap text-slate-900 tabular-nums">
               {valorCheio(custos.total)}
            </span>
         </div>

         <section className="space-y-2">
            <RotuloSecao>{TEXTOS_CUSTO.porSituacao}</RotuloSecao>
            {grupos.map((grupo) => (
               // `-mx-2`: o bloco tem `px-2` (linhas e cabeçalho grudado
               // ocupam a largura toda); o texto alinha ao rótulo da seção.
               <CustoGrupoSituacao
                  key={grupo.sit}
                  grupo={grupo}
                  nivelTitulo="h4"
                  // O corpo do painel tem `py-3`.
                  grudaEm="-top-3"
                  onSelecionar={onSelecionar}
                  className="-mx-2"
               />
            ))}
         </section>

         <section className="space-y-2">
            <RotuloSecao>{TEXTOS_CUSTO.porPernoite}</RotuloSecao>
            {custos.legado && (
               <p className="text-xs text-slate-500 italic">
                  {TEXTOS_CUSTO.semDetalhe}
               </p>
            )}
            <ul className="space-y-2">
               {pernoites.map((p) => (
                  <PernoiteTodos
                     key={p.pernoiteId}
                     pernoite={p}
                     cor={cores.get(p.pernoiteId)}
                  />
               ))}
            </ul>
            {acrescimos.length > 0 && (
               <ul className="divide-y divide-slate-100 rounded border border-slate-200 px-3 py-1 shadow-sm">
                  {acrescimos.map((a) => {
                     const rotulo = `${TEXTOS_CUSTO.acrescimoDeslocamento} · ${a.rotuloSituacao}`;
                     return (
                        <li
                           key={a.sit}
                           className="flex items-center gap-2 py-1.5 text-xs"
                        >
                           <span
                              title={rotulo}
                              className="min-w-0 flex-1 truncate text-slate-700"
                           >
                              {rotulo}
                           </span>
                           <Valor forte>{a.totalTexto}</Valor>
                        </li>
                     );
                  })}
               </ul>
            )}
         </section>

         {apuradoEm && (
            <p
               title={apuradoEm}
               className="truncate text-xs text-slate-500 tabular-nums"
            >
               {apuradoEm}
            </p>
         )}
      </>
   );
}

function VistaDetalhe({
   detalhe,
   grupo,
   cores,
}: {
   detalhe: DetalheMilitarCusto;
   grupo: GrupoSituacaoCusto | undefined;
   cores: Map<number, CorCidade>;
}) {
   const { militar } = detalhe;
   return (
      <>
         <div className="space-y-1">
            <div className="flex items-start gap-3">
               <div className="min-w-0 flex-1">
                  <p
                     title={militar.identificacao}
                     className="truncate text-sm text-slate-900 uppercase"
                  >
                     <span className="font-bold">{militar.posto}</span>{" "}
                     <span className="font-semibold">{militar.nomeGuerra}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-xs font-semibold">
                     <span
                        aria-hidden
                        className={clsx(
                           "h-2.5 w-2.5 shrink-0 rounded-full",
                           grupo?.cores.badgeColor ?? COR_NEUTRA
                        )}
                     />
                     <span
                        className={clsx(
                           "truncate",
                           grupo?.cores.textColor ?? "text-slate-700"
                        )}
                     >
                        {detalhe.rotuloSituacao}
                     </span>
                  </p>
               </div>
               <span className="shrink-0 text-lg font-bold whitespace-nowrap text-slate-900 tabular-nums">
                  {militar.totalTexto}
               </span>
            </div>
            {detalhe.ressalva && (
               // Sempre visível (nunca só `title`): é prosa e pode quebrar.
               <p className="text-xs text-slate-500">{detalhe.ressalva}</p>
            )}
         </div>

         <section className="space-y-2">
            <RotuloSecao>{TEXTOS_CUSTO.porPernoite}</RotuloSecao>
            <ul className="space-y-2">
               {detalhe.pernoites.map((p) => (
                  <li
                     key={p.pernoiteId}
                     className="rounded border border-slate-200 px-3 py-2 shadow-sm"
                  >
                     <CabecalhoPernoite
                        cidade={p.cidade}
                        cidadeConhecida={p.cidadeConhecida}
                        cor={cores.get(p.pernoiteId)}
                        totalTexto={p.subtotalTexto}
                     />
                     {/* No legado não há dias contados: fica o período. */}
                     {(p.diasContados ?? p.periodo) && (
                        <p className="pl-4.5 text-xs text-slate-500 tabular-nums">
                           {p.diasContados ?? p.periodo}
                        </p>
                     )}
                     {detalhe.semDetalhe ? (
                        <p className="mt-1.5 text-xs text-slate-500 italic">
                           {TEXTOS_CUSTO.semDetalhe}
                        </p>
                     ) : (
                        p.parcelas.length > 0 && (
                           <ul className="mt-1.5 space-y-1 border-t border-dashed border-slate-200 pt-1.5">
                              {p.parcelas.map((parcela, i) => (
                                 <ParcelaLinha
                                    key={`${parcela.tipo}-${i}`}
                                    parcela={parcela}
                                    comPeriodo
                                 />
                              ))}
                           </ul>
                        )
                     )}
                  </li>
               ))}
            </ul>
            {detalhe.acrescimoMissao && (
               <div className="flex items-center gap-2 rounded border border-slate-200 px-3 py-2 text-xs shadow-sm">
                  <span
                     title={detalhe.acrescimoMissao.rotulo}
                     className="min-w-0 flex-1 truncate text-slate-700"
                  >
                     {detalhe.acrescimoMissao.rotulo}
                  </span>
                  <Valor forte>{detalhe.acrescimoMissao.totalTexto}</Valor>
               </div>
            )}
         </section>
      </>
   );
}

// ============ Blocos ============

function PernoiteTodos({
   pernoite,
   cor,
}: {
   pernoite: PernoiteCusto;
   cor: CorCidade | undefined;
}) {
   return (
      <li className="rounded border border-slate-200 px-3 py-2 shadow-sm">
         <CabecalhoPernoite
            cidade={pernoite.cidade}
            cidadeConhecida={pernoite.cidadeConhecida}
            cor={cor}
            totalTexto={pernoite.totalTexto}
         />
         {pernoite.periodo && (
            <p className="pl-4.5 text-xs text-slate-500 tabular-nums">
               {pernoite.periodo}
            </p>
         )}
         <ul className="mt-1.5 divide-y divide-dashed divide-slate-200 border-t border-dashed border-slate-200">
            {pernoite.combinacoes.map((c) => {
               // O valor da linha é o do grupo; com mais de um militar, o
               // valor de cada um vem ao lado dos dias (as parcelas abaixo
               // são por militar).
               const legenda = [
                  c.diasContados,
                  c.qtd > 1 ? `${c.subtotalTexto} ${TEXTOS_CUSTO.cada}` : null,
               ]
                  .filter(Boolean)
                  .join(" · ");
               return (
                  <li key={c.chave} className="space-y-0.5 py-1.5">
                     <div className="flex items-center gap-2 text-xs">
                        <span
                           title={c.rotulo}
                           className="min-w-0 flex-1 truncate font-medium text-slate-700"
                        >
                           {c.rotulo}
                        </span>
                        <Valor forte>{c.totalTexto}</Valor>
                     </div>
                     {legenda && (
                        <p
                           title={legenda}
                           className="truncate text-xs text-slate-500 tabular-nums"
                        >
                           {legenda}
                        </p>
                     )}
                     {c.parcelas.length > 0 && (
                        <ul className="space-y-0.5 pl-2">
                           {c.parcelas.map((parcela, i) => (
                              <ParcelaLinha
                                 key={`${parcela.tipo}-${i}`}
                                 parcela={parcela}
                              />
                           ))}
                        </ul>
                     )}
                  </li>
               );
            })}
         </ul>
      </li>
   );
}

function CabecalhoPernoite({
   cidade,
   cidadeConhecida,
   cor,
   totalTexto,
}: {
   cidade: string;
   cidadeConhecida: boolean;
   cor: CorCidade | undefined;
   totalTexto: string;
}) {
   return (
      <div className="flex items-center gap-2 text-xs">
         <span
            aria-hidden
            className={clsx(
               "h-2.5 w-2.5 shrink-0 rounded-sm",
               cor?.fundo ?? COR_NEUTRA
            )}
         />
         <span
            title={cidade}
            className={clsx(
               "min-w-0 flex-1 truncate",
               cidadeConhecida
                  ? "font-semibold text-slate-900"
                  : "text-slate-500 italic"
            )}
         >
            {cidade}
         </span>
         <Valor forte>{totalTexto}</Valor>
      </div>
   );
}

/** "7 diárias × R$ 380,00 … R$ 2.660,00"; com `comPeriodo`, a faixa abaixo. */
function ParcelaLinha({
   parcela,
   comPeriodo = false,
}: {
   parcela: ParcelaCusto;
   comPeriodo?: boolean;
}) {
   return (
      <li className="flex items-start gap-2 text-xs">
         <div className="min-w-0 flex-1">
            <p title={parcela.conta} className="truncate text-slate-600">
               {parcela.conta}
            </p>
            {comPeriodo && parcela.periodo && (
               <p className="text-xs text-slate-500 tabular-nums">
                  {parcela.periodo}
               </p>
            )}
         </div>
         <Valor>{parcela.totalTexto}</Valor>
      </li>
   );
}

function Valor({
   forte = false,
   children,
}: {
   forte?: boolean;
   children: ReactNode;
}) {
   return (
      <span
         className={clsx(
            "shrink-0 whitespace-nowrap tabular-nums",
            forte ? "font-semibold text-slate-900" : "text-slate-700"
         )}
      >
         {children}
      </span>
   );
}

function RotuloSecao({ children }: { children: ReactNode }) {
   return (
      <h3 className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
         {children}
      </h3>
   );
}
