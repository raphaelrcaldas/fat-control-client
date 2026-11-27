"use client";

import { useId, useMemo } from "react";
import clsx from "clsx";
import { Checkbox, Label } from "flowbite-react";
import type { ExportColumn, SubgroupTone } from "./exportTypes";

const SEM_GRUPO = "Outras colunas";

/**
 * Trilhas da grade do seletor por breakpoint (1 / 2 / 4 / 5). Classes
 * literais porque o Tailwind so gera o que encontra escrito. Os `SPAN_*`
 * abaixo TEM de acompanhar esta string: o ultimo indice de cada um e o numero
 * de trilhas daquele breakpoint, e e ele que limita o span.
 */
const GRADE = "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5";
const SPAN_SM = ["", "sm:col-span-1", "sm:col-span-2"];
const SPAN_LG = [
   "",
   "lg:col-span-1",
   "lg:col-span-2",
   "lg:col-span-3",
   "lg:col-span-4",
];
const SPAN_XL = [
   "",
   "xl:col-span-1",
   "xl:col-span-2",
   "xl:col-span-3",
   "xl:col-span-4",
   "xl:col-span-5",
];

const limite = (spans: string[], n: number) =>
   spans[Math.min(n, spans.length - 1)];

/**
 * Ocupa `n` trilhas, limitado ao que cada breakpoint tem. Abaixo do lg ocupa
 * a linha inteira; `desdeSm` antecipa a divisao para o sm.
 */
function spanDe(n: number, desdeSm = false): string {
   return clsx(
      "col-span-full",
      desdeSm && limite(SPAN_SM, n),
      limite(SPAN_LG, n),
      limite(SPAN_XL, n)
   );
}

/** Cores das faixas de subgrupo. Classes literais, pelo mesmo motivo. */
const TONS: Record<SubgroupTone | "slate", string> = {
   slate: "border-slate-200 bg-slate-50",
   green: "border-green-200 bg-green-50/60",
   amber: "border-amber-200 bg-amber-50/60",
   red: "border-red-200 bg-red-50/60",
};

interface ColumnPickerProps<T> {
   /** Só as opcionais: as fixas não têm o que escolher. */
   columns: ExportColumn<T>[];
   checked: Set<string>;
   onToggle: (key: string) => void;
   onSetMany: (keys: string[], value: boolean) => void;
}

/**
 * Sequencias contiguas de mesmo `subgroup`, na ordem do catalogo. Colunas
 * sem subgrupo formam sequencias com `sub` indefinido.
 */
function sequenciasPorSubgrupo<T>(
   columns: ExportColumn<T>[]
): { sub?: string; cols: ExportColumn<T>[] }[] {
   const seqs: { sub?: string; cols: ExportColumn<T>[] }[] = [];
   for (const column of columns) {
      const ultima = seqs.at(-1);
      if (ultima && ultima.sub === column.subgroup) ultima.cols.push(column);
      else seqs.push({ sub: column.subgroup, cols: [column] });
   }
   return seqs;
}

/**
 * Seletor de colunas opcionais, agrupado por secao.
 *
 * O agrupamento e o mesmo do formulario de cadastro ("Dados Militares" /
 * "Dados Pessoais"): quem preenche o cadastro ja sabe onde cada campo mora, e
 * uma lista corrida de treze checkboxes obriga a reler todos para achar um.
 * Tela de dominio soma o proprio bloco (Passaporte, CRM, Cartao de Saude).
 *
 * Uma grade unica para todos os grupos: cada grupo ocupa so as trilhas de que
 * precisa (grupos curtos dividem a linha) e as caixas de todos caem nas
 * mesmas colunas, via subgrid.
 *
 * O titulo da secao e o "marcar todas" global moram no `ExportSection` do
 * modal — aqui ficam so os grupos.
 */
export function ColumnPicker<T>({
   columns,
   checked,
   onToggle,
   onSetMany,
}: ColumnPickerProps<T>) {
   // Prefixo dos ids (titulos e checkboxes): dois seletores na mesma pagina
   // nao colidem.
   const baseId = useId();

   // Ordem dos grupos = ordem de aparicao no catalogo, e nao alfabetica: o
   // catalogo ja esta na ordem em que as colunas saem na planilha.
   const grupos = useMemo(() => {
      const mapa = new Map<string, ExportColumn<T>[]>();
      for (const column of columns) {
         const nome = column.group ?? SEM_GRUPO;
         const atual = mapa.get(nome);
         if (atual) atual.push(column);
         else mapa.set(nome, [column]);
      }
      return [...mapa.entries()];
   }, [columns]);

   /* O alvo e a <label> inteira — que ja abraca caixa e texto —, nunca o
      `size` do Checkbox: inflar o desenho da caixa pintava um quadrado de
      44px no mobile.

      Um tamanho so, identico no dedo e no mouse: ver
      `docs/ai/rules/frontend.md`. `min-h` em px, nunca `size-6`, porque a
      raiz do client e 87.5% e 1.5rem renderiza 21px. */
   const renderCheckbox = (column: ExportColumn<T>) => {
      const inputId = `${baseId}-col-${column.key}`;
      return (
         <Label
            key={column.key}
            htmlFor={inputId}
            className="flex min-h-[24px] cursor-pointer items-center gap-2 text-sm text-slate-700 transition-colors hover:text-slate-900"
         >
            <Checkbox
               id={inputId}
               className="shrink-0"
               color="primary"
               checked={checked.has(column.key)}
               onChange={() => onToggle(column.key)}
            />
            {column.label}
         </Label>
      );
   };

   const renderGrupo = (
      nome: string,
      doGrupo: ExportColumn<T>[],
      gi: number
   ) => {
      const keys = doGrupo.map((c) => c.key);
      const marcadas = keys.filter((k) => checked.has(k)).length;
      const todas = marcadas === keys.length;
      const tituloId = `${baseId}-g${gi}`;
      return (
         /* Subgrid: as caixas de todos os grupos caem nas mesmas trilhas da
            grade do seletor. `-mx-[12px]` + `px-[11px]` + 1px de borda somam
            zero — a borda se estende 12px para fora das trilhas, e o
            `gap-x-[32px]` da grade deixa 8px entre dois grupos vizinhos.

            `div role="group"`, e nao <fieldset>: o Chromium poe o conteudo
            da fieldset numa caixa anonima, e a subgrid de dentro recebia uma
            trilha so (medido: "subgrid [] []"). O titulo sobe para a borda
            com margem negativa, no lugar da <legend>. */
         <div
            key={nome}
            role="group"
            aria-labelledby={tituloId}
            className={clsx(
               "-mx-[12px] grid grid-cols-subgrid content-start gap-y-1 rounded border border-slate-200 px-[11px] pb-2.5",
               spanDe(doGrupo.length)
            )}
         >
            <div className="col-span-full -mt-[9px] -ml-1 flex items-center gap-2 justify-self-start bg-white px-1 text-xs font-bold tracking-wide whitespace-nowrap text-slate-500 uppercase">
               <span id={tituloId}>{nome}</span>
               {/* `aria-hidden`: o titulo e o NOME ACESSIVEL do grupo,
                   repetido pelo leitor de tela em cada checkbox dentro dele.
                   A contagem fica fora dele — senao o nome mudaria a cada
                   clique ("Dados Militares 3 barra 5") — e e redundante para
                   quem ja ouve o estado de cada caixa. */}
               <span
                  aria-hidden
                  className="rounded bg-slate-100 px-1 py-px text-[10px] font-semibold text-slate-600 normal-case tabular-nums"
               >
                  {marcadas}/{keys.length}
               </span>
               <button
                  type="button"
                  onClick={() => onSetMany(keys, !todas)}
                  className="text-primary-600 hover:text-primary-700 rounded text-[10px] font-semibold normal-case hover:underline"
               >
                  {todas ? "desmarcar todas" : "marcar todas"}
               </button>
            </div>
            {/* As caixas sao itens de subgrid — filhas diretas de uma grade,
                nunca de um flex, senao perdem as trilhas. Subgrupo vira uma
                faixa colorida que ocupa as colunas dele, tambem em subgrid:
                a cor separa, sem titulo. `-mx-[6px]` + `px-[5px]` + 1px de
                borda somam zero: a faixa fica 5px dentro da borda do grupo,
                e entre duas faixas sobram 20px do gap. */}
            <div className="col-span-full grid grid-cols-subgrid gap-y-2">
               {sequenciasPorSubgrupo(doGrupo).map(({ sub, cols }, i) =>
                  sub ? (
                     <div
                        key={`${sub}-${i}`}
                        role="group"
                        aria-label={sub}
                        className={clsx(
                           "-mx-[6px] grid grid-cols-subgrid gap-y-1 rounded border px-[5px] py-1",
                           spanDe(cols.length, true),
                           TONS[cols[0].subgroupTone ?? "slate"]
                        )}
                     >
                        {cols.map(renderCheckbox)}
                     </div>
                  ) : (
                     cols.map(renderCheckbox)
                  )
               )}
            </div>
         </div>
      );
   };

   // `pt`/`gap-y` de 9px a mais: o titulo de cada grupo sobe 9px acima da
   // borda e ocuparia o respiro entre grupos.
   return (
      <div
         className={clsx(
            "grid gap-x-[32px] gap-y-[16px] px-[12px] pt-[9px]",
            GRADE
         )}
      >
         {grupos.map(([nome, doGrupo], gi) => renderGrupo(nome, doGrupo, gi))}
      </div>
   );
}
