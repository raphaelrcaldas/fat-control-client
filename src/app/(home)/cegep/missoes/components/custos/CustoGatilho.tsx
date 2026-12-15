import type { ComponentProps } from "react";
import clsx from "clsx";
import { Button } from "flowbite-react";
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
 * compacto. Só o botão — quem o envolve em Popover/Drawer é o `CustoMissao`.
 *
 * `ref` e as demais props (`aria-expanded`, `onClick`…) seguem para o
 * `<Button>`: o Popover do Flowbite clona o filho direto injetando as dele.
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
         color="alternative"
         size="sm"
         aria-label={ariaLabel}
         title={title}
         className={clsx(
            "focus-visible:outline-primary-500 min-h-[24px] shrink-0 gap-1.5 px-2 whitespace-nowrap tabular-nums transition-opacity focus:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid sm:px-3",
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
