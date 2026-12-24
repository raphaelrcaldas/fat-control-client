import clsx from "clsx";
import { Alert } from "flowbite-react";
import { HiExclamation } from "react-icons/hi";
import type { SituacaoCusto } from "services/routes/cegep/missoes";

/**
 * Texto de cada situação do cache de custo da missão. Fonte única do
 * mapeamento: toda tela que avisa "custo possivelmente desatualizado" passa
 * por aqui, em vez de repetir a frase (e o risco de divergir).
 */
const TEXTO: Record<Exclude<SituacaoCusto, "ok">, string> = {
   formula_anterior:
      "Calculado com fórmula anterior; será atualizado na próxima reconciliação",
   dados_alterados: "Dados da missão mudaram após o cálculo",
   estrutura_invalida: "Cache de custo inválido; acione o suporte",
};

/** Texto do aviso, ou `null` quando o custo está `ok` (ou não informado). */
export function textoSituacaoCusto(situacao?: SituacaoCusto): string | null {
   if (!situacao || situacao === "ok") return null;
   return TEXTO[situacao];
}

interface SituacaoCustoAvisoProps {
   situacao?: SituacaoCusto;
   /** `faixa`: bloco com o texto visível. `icone`: ícone inline, texto no
    * `title` (tabelas e cartões, onde não há espaço para a frase). `linha`:
    * linha discreta, ícone + frase visível em `text-xs` (prévia e painel do
    * custo da missão); a frase pode quebrar — é prosa, e cortá-la esconderia
    * o aviso. */
   variant?: "faixa" | "icone" | "linha";
   className?: string;
}

/**
 * Aviso do estado do cache de custo. Não renderiza nada para `ok`. Só
 * `estrutura_invalida` é vermelho: as outras duas se resolvem sozinhas
 * (reconciliação) ou com uma nova gravação da missão.
 */
export function SituacaoCustoAviso({
   situacao,
   variant = "faixa",
   className,
}: SituacaoCustoAvisoProps) {
   const texto = textoSituacaoCusto(situacao);
   if (!texto) return null;
   const grave = situacao === "estrutura_invalida";

   if (variant === "icone") {
      return (
         <span title={texto} className={clsx("inline-flex", className)}>
            <HiExclamation
               aria-hidden
               className={clsx(
                  "h-4 w-4",
                  grave ? "text-red-500" : "text-amber-500"
               )}
            />
            <span className="sr-only">{texto}</span>
         </span>
      );
   }

   if (variant === "linha") {
      // O ícone fica `aria-hidden`: a frase já está visível ao lado, e o
      // `sr-only` do `icone` a faria ser lida duas vezes.
      return (
         <p
            className={clsx(
               "flex items-start gap-1.5 text-xs leading-snug",
               grave ? "text-red-700" : "text-amber-800",
               className
            )}
         >
            <HiExclamation
               aria-hidden
               className={clsx(
                  "mt-px h-4 w-4 shrink-0",
                  grave ? "text-red-500" : "text-amber-500"
               )}
            />
            <span>{texto}</span>
         </p>
      );
   }

   // Alert do Flowbite: `warning` (âmbar) para o que se resolve sozinho,
   // `failure` (vermelho) só para a estrutura inválida.
   return (
      <Alert
         color={grave ? "failure" : "warning"}
         icon={HiExclamation}
         role="status"
         className={clsx("p-3.5 text-xs", className)}
      >
         {texto}
      </Alert>
   );
}
