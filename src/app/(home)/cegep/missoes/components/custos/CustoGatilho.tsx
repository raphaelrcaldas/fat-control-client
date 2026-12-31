import type { ComponentProps } from "react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { HiCheckCircle, HiCurrencyDollar, HiExclamation } from "react-icons/hi";
import type { MissaoCustos } from "services/routes/cegep/missoes";
import { textoSituacaoCusto } from "../../../components/SituacaoCustoAviso";
import { TEXTOS_CUSTO, temValores, textoGatilho } from "./custosMissao";

type CustoGatilhoProps = {
   custos: MissaoCustos;
   /**
    * A missão está sendo recarregada com o valor antigo em tela: o botão
    * esmaece (`opacity-50`), sem bloquear o clique.
    */
   atualizando?: boolean;
} & Omit<ComponentProps<typeof Button>, "children">;

/**
 * Botão "Custo da missão" do cabeçalho: selo da situação do cache + valor
 * compacto. Só o botão: as demais props vão para o `<Button>`.
 *
 * No celular fica só selo + ícone (troca por CSS, sem hook de breakpoint),
 * para o cabeçalho caber numa linha a 360px; o nome acessível vem do
 * `aria-label`, que leva o valor cheio e a situação quando não é `ok`.
 */
export function CustoGatilho({
   custos,
   atualizando = false,
   className,
   ...props
}: CustoGatilhoProps) {
   const { cheio, compacto } = textoGatilho(custos);
   const comValores = temValores(custos);
   const situacao = textoSituacaoCusto(custos.situacao);
   const grave = custos.situacao === "estrutura_invalida";

   const ariaLabel = [
      `${TEXTOS_CUSTO.titulo}: ${comValores ? cheio : TEXTOS_CUSTO.indisponivelNome}`,
      situacao,
   ]
      .filter(Boolean)
      .join(". ");
   const title = [cheio, situacao].filter(Boolean).join(" — ");

   return (
      <Button
         variant="outline"
         size="xs"
         aria-label={ariaLabel}
         title={title}
         className={clsx(
            "px-2 tabular-nums transition-opacity sm:px-3",
            atualizando && "opacity-50",
            className
         )}
         {...props}
      >
         {/* Selo: mesmos ícones e cores do selo de integridade e do
             `SituacaoCustoAviso` (verde ok, âmbar aviso, vermelho inválido). */}
         {situacao ? (
            <HiExclamation
               aria-hidden
               className={clsx(
                  "size-4 shrink-0",
                  grave ? "text-red-500" : "text-amber-500"
               )}
            />
         ) : (
            <HiCheckCircle
               aria-hidden
               className="size-4 shrink-0 text-green-700"
            />
         )}
         <HiCurrencyDollar
            aria-hidden
            className="size-4 shrink-0 text-slate-500 sm:hidden"
         />
         <span className="hidden sm:inline">{compacto}</span>
      </Button>
   );
}
