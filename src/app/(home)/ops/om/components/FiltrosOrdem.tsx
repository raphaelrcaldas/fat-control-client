"use client";

import { HiOutlineCalendar } from "react-icons/hi";
import { FiltrosOrdem } from "../types";
import {
   STATUS_OPTIONS as statusOptions,
   STATUS_LABELS as statusLabels,
   type StatusType,
} from "@/constants/ops/ordens-missao/status";
import { useEtiquetas } from "@/hooks/queries";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { DateFilterInput } from "@/components/DateFilterInput";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { ListFilters } from "@/components/lista/ListFilters";
import { Button } from "@/components/ui/button";
import {
   Popover,
   PopoverContent,
   PopoverTrigger,
} from "@/components/ui/popover";
import { MultiSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatDateFull, isDataIsoValida } from "utils/dateHandler";

// Status disponíveis para filtro (sem rascunho, pois tem tab própria)
const statusOptionsAprovadas = statusOptions
   .filter((s) => s !== "rascunho")
   .map((s) => ({ value: s as string, label: statusLabels[s] }));

interface FiltrosOrdemProps {
   /**
    * O que a tela mostra (busca digitada e escolhas ainda não comitadas), não
    * a URL: o pai guarda os valores otimistas para o "Limpar" zerá-los junto.
    */
   filtros: FiltrosOrdem;
   /**
    * Emite SÓ o campo que mudou. Um objeto completo regravaria os outros campos
    * como este componente os viu no render, desfazendo escolhas ainda não
    * comitadas — e, comparado com a URL, descartaria o desfazer de uma delas.
    */
   onFiltrosChange: (patch: Partial<FiltrosOrdem>) => void;
   onClearFiltros: () => void;
   // Valores default de período — não contam como filtro ativo
   defaultDates: { dataInicio: string; dataFim: string };
   /** Botão que fecha o painel: "Ver 41 ordens". */
   resultado: string;
}

export function FiltrosOrdemComponent({
   filtros,
   onFiltrosChange,
   onClearFiltros,
   defaultDates,
   resultado,
}: FiltrosOrdemProps) {
   const compacto = useAbaixoDe("lg");
   const allLabels = useEtiquetas().data ?? [];

   const { status: statusSel, etiquetas_ids: etiquetasSel } = filtros;
   const escolherEtiquetas = (ids: number[]) =>
      onFiltrosChange({ etiquetas_ids: ids });

   // Fim antes do início retorna lista vazia sem explicação — avisar
   const intervaloInvalido =
      !!filtros.dataInicio &&
      !!filtros.dataFim &&
      filtros.dataInicio > filtros.dataFim;

   // O campo de data só entrega data completa e válida (ver
   // `DateFilterInput`): anos parciais da digitação nunca chegam à URL.
   const commitData = (campo: "dataInicio" | "dataFim", valor: string) => {
      // Só o fim pode ficar vazio: período sem data fim.
      const semFim = campo === "dataFim" && valor === "";
      if (!semFim && !isDataIsoValida(valor)) return false;
      onFiltrosChange({ [campo]: valor });
      return true;
   };

   // Datas iguais ao default não contam como filtro ativo
   const chips = [
      ...(filtros.dataInicio !== defaultDates.dataInicio
         ? [
              {
                 key: "inicio",
                 label: `Início: ${formatDateFull(filtros.dataInicio)}`,
                 onRemove: () =>
                    onFiltrosChange({ dataInicio: defaultDates.dataInicio }),
              },
           ]
         : []),
      ...(filtros.dataFim !== defaultDates.dataFim
         ? [
              {
                 key: "fim",
                 label: `Fim: ${formatDateFull(filtros.dataFim)}`,
                 onRemove: () =>
                    onFiltrosChange({ dataFim: defaultDates.dataFim }),
              },
           ]
         : []),
      ...statusSel.map((s) => ({
         key: s,
         label: statusLabels[s as StatusType] || s,
         onRemove: () =>
            onFiltrosChange({ status: statusSel.filter((v) => v !== s) }),
      })),
      ...etiquetasSel.map((id) => ({
         key: `etiqueta-${id}`,
         // Catálogo ainda carregando: o número no lugar do nome.
         label: allLabels.find((e) => e.id === id)?.nome ?? `Etiqueta ${id}`,
         onRemove: () =>
            escolherEtiquetas(etiquetasSel.filter((v) => v !== id)),
      })),
   ];

   const datas = (
      <div className="grid grid-cols-2 gap-3">
         {(
            [
               ["dataInicio", "om-data-inicio", "De"],
               ["dataFim", "om-data-fim", "Até"],
            ] as const
         ).map(([campo, id, rotulo]) => (
            <label
               key={campo}
               className="min-w-0 space-y-1 text-xs font-medium text-slate-700"
            >
               <span className="block">{rotulo}</span>
               <DateFilterInput
                  id={id}
                  value={filtros[campo]}
                  min={campo === "dataFim" ? filtros.dataInicio : undefined}
                  max={(campo === "dataInicio" && filtros.dataFim) || undefined}
                  invalid={intervaloInvalido}
                  limpavel={campo === "dataFim"}
                  onCommit={(valor) => commitData(campo, valor)}
               />
            </label>
         ))}
         {intervaloInvalido && (
            <p className="col-span-2 text-xs text-red-700">
               Data fim anterior à data início
            </p>
         )}
      </div>
   );

   const status = (
      <MultiSelect
         label="Status"
         placeholder={compacto && !statusSel.length ? "Todos" : "Status"}
         options={statusOptionsAprovadas}
         selected={statusSel}
         onChange={(v) => onFiltrosChange({ status: v })}
         className={compacto ? undefined : "w-32"}
      />
   );

   const de = formatDateFull(filtros.dataInicio);
   const periodo = filtros.dataFim
      ? `${de} a ${formatDateFull(filtros.dataFim)}`
      : `A partir de ${de}`;

   return (
      <ListFilters
         className="rounded border bg-white p-2 shadow-sm"
         painelAbaixoDe="lg"
         busca={{
            label: "Buscar ordem de missão",
            placeholder: "Número, ICAO, descrição ou nome de guerra",
            value: filtros.busca,
            onChange: (busca) => onFiltrosChange({ busca }),
         }}
         chips={chips}
         onClear={onClearFiltros}
         resultado={resultado}
      >
         {compacto ? (
            <>
               {datas}
               <div className="space-y-1">
                  <span
                     aria-hidden
                     className="block text-xs font-medium text-slate-700"
                  >
                     Status
                  </span>
                  {status}
               </div>
               {allLabels.length > 0 && (
                  <div
                     role="group"
                     aria-label="Etiquetas"
                     className="space-y-1"
                  >
                     <span
                        aria-hidden
                        className="block text-xs font-medium text-slate-700"
                     >
                        Etiquetas
                     </span>
                     <div className="flex flex-wrap gap-2">
                        {allLabels.map((etiqueta) => {
                           const marcada = etiquetasSel.includes(etiqueta.id);
                           return (
                              <EtiquetaChip
                                 key={etiqueta.id}
                                 etiqueta={etiqueta}
                                 selected={marcada}
                                 onToggle={() =>
                                    escolherEtiquetas(
                                       marcada
                                          ? etiquetasSel.filter(
                                               (id) => id !== etiqueta.id
                                            )
                                          : [...etiquetasSel, etiqueta.id]
                                    )
                                 }
                              />
                           );
                        })}
                     </div>
                  </div>
               )}
            </>
         ) : (
            <>
               <Popover
                  onOpenChange={(aberto) => {
                     // Fechado por Esc, o campo desmontaria sem `blur` e a data
                     // ainda em pausa se perderia. Só ele: num clique fora, o
                     // foco já pode ser de outro campo.
                     const foco =
                        document.activeElement as HTMLInputElement | null;
                     if (!aberto && foco?.type === "date") foco.blur();
                  }}
               >
                  <PopoverTrigger
                     aria-label={`Período: ${periodo}`}
                     title={
                        intervaloInvalido
                           ? "Data fim anterior à data início"
                           : undefined
                     }
                     render={<Button variant="outline" />}
                     className={cn(
                        "h-[34px] gap-2 px-2 text-xs font-normal",
                        intervaloInvalido &&
                           "border-red-500 bg-red-50 text-red-900"
                     )}
                  >
                     <HiOutlineCalendar aria-hidden />
                     {periodo}
                  </PopoverTrigger>
                  <PopoverContent aria-label="Período" className="w-80 p-3">
                     {datas}
                  </PopoverContent>
               </Popover>
               {status}
               {allLabels.length > 0 && (
                  <MultiSelect
                     label="Etiquetas"
                     options={allLabels.map((e) => ({
                        value: String(e.id),
                        label: e.nome,
                        cor: e.cor,
                     }))}
                     selected={etiquetasSel.map(String)}
                     onChange={(v) => escolherEtiquetas(v.map(Number))}
                     className="w-36"
                  />
               )}
            </>
         )}
      </ListFilters>
   );
}
