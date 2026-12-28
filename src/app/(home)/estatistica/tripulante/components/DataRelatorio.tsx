import {
   isoDateToString,
   formatDateFull,
   minutesToTime,
} from "@/../utils/dateHandler";

export function DataRelatorio({ data }: { data: string | null }) {
   if (!data) return "—";

   return (
      <time dateTime={data}>
         <span className="sm:hidden">{isoDateToString(data)}</span>
         <span className="hidden sm:inline">{formatDateFull(data)}</span>
      </time>
   );
}

/** Tempo de tabela: o zerado recua. */
export function Tempo({ minutos }: { minutos: number }) {
   return (
      <span className={minutos ? undefined : "text-slate-500"}>
         {minutesToTime(minutos)}
      </span>
   );
}
