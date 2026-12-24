import { Skeleton } from "@/components/ui/Skeleton";

// Campos por seção, no mesmo grid de `FormSections` (2 colunas no sm+): Dados
// Pessoais = nome (linha inteira) + 4 campos; Dados Militares = 10 campos + o
// "Usuário ativo" (linha inteira), que só existe na edição, o único modo que
// carrega dado.
// `true` = ocupa a linha inteira.
const PESSOAIS = [true, false, false, false, false];
const MILITARES = [...Array(10).fill(false), true];

function CampoSkeleton({ inteira }: { inteira: boolean }) {
   return (
      <div className={inteira ? "sm:col-span-2" : undefined}>
         <Skeleton className="mb-1 h-4 w-24" />
         <Skeleton className="h-[34px] w-full" />
      </div>
   );
}

function SecaoSkeleton({ campos }: { campos: boolean[] }) {
   return (
      <div className="rounded border border-slate-200 bg-white shadow">
         <div className="border-b border-slate-100 px-4 py-2.5">
            <Skeleton className="h-4 w-28" />
         </div>
         <div className="grid grid-cols-1 gap-x-3.5 gap-y-3 p-3.5 sm:grid-cols-2">
            {campos.map((inteira, i) => (
               <CampoSkeleton key={i} inteira={inteira} />
            ))}
         </div>
      </div>
   );
}

/** Espelha o UserForm: duas seções em card + o rodapé com o botão. */
export function UserFormSkeleton() {
   return (
      <div role="status" className="space-y-3">
         <span className="sr-only">Carregando cadastro do usuário…</span>
         <SecaoSkeleton campos={PESSOAIS} />
         <SecaoSkeleton campos={MILITARES} />
         <div className="flex justify-end border-t border-gray-200 pt-4">
            <Skeleton className="h-10 w-36" />
         </div>
      </div>
   );
}
