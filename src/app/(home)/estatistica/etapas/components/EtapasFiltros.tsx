import type { ReactNode } from "react";
import { DateFilterInput } from "@/components/DateFilterInput";
import { ListFilters } from "@/components/lista/ListFilters";
import { Input } from "@/components/ui/input";
import { MultiSelect, Select } from "@/components/ui/select";
import { useFuncoes } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { useEtapasFilters } from "../hooks/useEtapasFilters";

const Campo = ({
   rotulo,
   className,
   children,
}: {
   rotulo: string;
   className?: string;
   children: ReactNode;
}) => (
   <div className={cn("min-w-0 space-y-1", className)}>
      <span aria-hidden className="block text-xs font-medium text-slate-700">
         {rotulo}
      </span>
      {children}
   </div>
);

export function EtapasFiltros({
   filtros: f,
   resultado,
}: {
   filtros: ReturnType<typeof useEtapasFilters>;
   /** Botão que fecha o painel: "Ver 68 etapas". */
   resultado: string;
}) {
   const { funcoes } = useFuncoes();

   const data = (
      campo: "dataIni" | "dataFim",
      id: string,
      rotulo: string,
      gravar: (v: string) => boolean
   ) => (
      <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-slate-700 lg:flex-row lg:items-center lg:gap-1.5">
         {rotulo}
         <span className="block lg:w-36">
            <DateFilterInput
               id={id}
               value={f[campo]}
               min={campo === "dataFim" ? f.dataIni : undefined}
               max={campo === "dataIni" ? f.dataFim : undefined}
               onCommit={gravar}
            />
         </span>
      </label>
   );

   // Origem e destino: indicativo de 4 letras, em maiúsculas.
   const icao = (
      id: string,
      rotulo: string,
      exemplo: string,
      valor: string,
      mudar: (v: string) => void
   ) => (
      <label className="min-w-0 space-y-1 text-xs font-medium text-slate-700">
         <span className="block">{rotulo}</span>
         <Input
            id={id}
            placeholder={exemplo}
            value={valor}
            maxLength={4}
            onChange={(e) => mudar(e.target.value.slice(0, 4).toUpperCase())}
         />
      </label>
   );

   return (
      <ListFilters
         painelAbaixoDe="lg"
         busca={{
            label: "Buscar tripulante",
            placeholder: "Trigrama ou nome de guerra",
            value: f.filterTrip,
            onChange: f.setFilterTrip,
         }}
         naLinha={
            <div className="grid grid-cols-2 gap-3 lg:flex">
               {data("dataIni", "filtro-data-ini", "De", f.handleDataIniChange)}
               {data(
                  "dataFim",
                  "filtro-data-fim",
                  "Até",
                  f.handleDataFimChange
               )}
            </div>
         }
         chips={f.chips}
         onClear={f.clearFilters}
         resultado={resultado}
      >
         <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Aeronave">
               <MultiSelect
                  label="Aeronave"
                  placeholder="Todas"
                  options={f.aeronaveOptions}
                  selected={f.anv}
                  onChange={f.escolherAnv}
               />
            </Campo>
            <Campo rotulo="Situação">
               <Select
                  label="Situação"
                  placeholder="Todas"
                  options={f.faltaOptions}
                  value={f.falta}
                  onChange={f.escolherFalta}
               />
            </Campo>
            {icao(
               "filtro-origem",
               "Origem",
               "SBPA",
               f.filterOrigem,
               f.setFilterOrigem
            )}
            {icao(
               "filtro-destino",
               "Destino",
               "SBBE",
               f.filterDestino,
               f.setFilterDestino
            )}
            <Campo rotulo="Esforço aéreo" className="col-span-2">
               <Select
                  label="Esforço aéreo"
                  placeholder="Todos"
                  options={f.esfAerOptions}
                  value={f.esfAerId}
                  onChange={f.escolherEsfAer}
               />
            </Campo>
            <Campo rotulo="Tipo de missão (OI)" className="col-span-2">
               <MultiSelect
                  label="Tipo de missão"
                  placeholder="Todos"
                  options={f.tipoMissaoOptions}
                  selected={f.tipoMissao}
                  onChange={f.escolherTipoMissao}
               />
            </Campo>
            <Campo rotulo="Função do tripulante buscado" className="col-span-2">
               <Select
                  label="Função do tripulante"
                  placeholder="Qualquer"
                  disabled={!f.filterTrip}
                  options={funcoes.map((x) => ({
                     value: x.cod as string,
                     label: x.nome,
                  }))}
                  value={f.filterFuncao}
                  onChange={f.escolherFuncao}
               />
            </Campo>
         </div>
      </ListFilters>
   );
}
