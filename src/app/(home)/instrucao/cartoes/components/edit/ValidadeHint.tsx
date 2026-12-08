import { STATUS_LABELS } from "../../cartoes.config";
import { getCartaoStatus, getDaysLabel } from "../../utils/cartaoStatus";
import { getStatusColors } from "../../utils/statusColors";
import { dataIncompleta } from "../../utils/dataIncompleta";

/**
 * Situação de uma validade, recalculada a cada tecla: quem edita vê na hora
 * se a data digitada já está vencida ou dentro da janela de aviso. O `id`
 * entra no `aria-describedby` do campo, então o leitor de tela lê a situação
 * junto do rótulo — sem região viva, que falaria a cada dígito.
 */
export default function ValidadeHint({
   id,
   value,
}: {
   id: string;
   value: string;
}) {
   // Ano pela metade (`0002-06-01`) não é data vencida há 740 mil dias: fica
   // no cinza neutro até o ano estar completo.
   const incompleta = dataIncompleta(value);
   const colors = getStatusColors(
      incompleta ? "empty" : getCartaoStatus(value || null)
   );
   const texto = !value
      ? STATUS_LABELS.empty
      : incompleta
        ? "Data incompleta"
        : getDaysLabel(value);

   return (
      <p
         id={id}
         className="mt-1 flex items-center gap-1.5 text-xs font-medium"
         style={{ color: colors.text }}
      >
         <span
            aria-hidden
            className="inline-block shrink-0 rounded-full"
            style={{ backgroundColor: colors.dot, width: 7, height: 7 }}
         />
         {texto}
      </p>
   );
}
