import {
   MdCheckCircle,
   MdWarning,
   MdError,
   MdCancel,
   MdRemoveCircleOutline,
} from "react-icons/md";
import type { IconType } from "react-icons";
import { formatDateFull } from "utils/dateHandler";

/** `due` é o "a vencer" de quem usa um aviso só (`utils/cardValidity`), no
 *  lugar de `warning` e `critical`. */
export type DateStatus =
   "valid" | "due" | "warning" | "critical" | "expired" | "empty";

export function getDateStatus(dateStr: string | null | undefined): DateStatus {
   if (!dateStr) return "empty";
   const today = new Date();
   today.setHours(0, 0, 0, 0);
   const date = new Date(dateStr + "T00:00:00");
   const diffMs = date.getTime() - today.getTime();
   const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
   if (diffDays < 0) return "expired";
   if (diffDays <= 30) return "critical";
   if (diffDays <= 90) return "warning";
   return "valid";
}

// `color` (texto) usa tons 700 / gray-500: os 600/gray-400 reprovam contraste
// AA (4.5:1) sobre fundo branco. Os `dot`/`bg`/`barColor` seguem mais claros
// de propósito — são gráficos, não texto.
export function getStatusConfig(status: DateStatus): {
   color: string;
   bg: string;
   border: string;
   barColor: "green" | "yellow" | "red" | "gray";
   dot: string;
   icon: IconType;
   label: string;
} {
   switch (status) {
      case "valid":
         return {
            color: "text-green-700",
            bg: "bg-green-50",
            border: "border-green-200",
            barColor: "green" as const,
            dot: "bg-green-500",
            icon: MdCheckCircle,
            label: "Regular",
         };
      case "warning":
         return {
            color: "text-yellow-700",
            bg: "bg-yellow-50",
            border: "border-yellow-200",
            barColor: "yellow" as const,
            dot: "bg-yellow-400",
            icon: MdWarning,
            label: "Atenção",
         };
      case "due":
         return { ...getStatusConfig("warning"), label: "A vencer" };
      case "critical":
         return {
            color: "text-orange-700",
            bg: "bg-orange-50",
            border: "border-orange-200",
            barColor: "red" as const,
            dot: "bg-orange-500",
            icon: MdError,
            label: "Crítico",
         };
      case "expired":
         return {
            color: "text-red-600",
            bg: "bg-red-50",
            border: "border-red-200",
            barColor: "red" as const,
            dot: "bg-red-500",
            icon: MdCancel,
            label: "Vencido",
         };
      case "empty":
         return {
            color: "text-gray-500",
            bg: "bg-gray-50",
            border: "border-gray-200",
            barColor: "gray" as const,
            dot: "bg-gray-300",
            icon: MdRemoveCircleOutline,
            label: "Sem data",
         };
   }
}

export function formatDate(dateStr: string | null | undefined): string {
   return formatDateFull(dateStr) || "---";
}

export function getDaysRemaining(dateStr: string | null | undefined): string {
   if (!dateStr) return "";
   const today = new Date();
   today.setHours(0, 0, 0, 0);
   const date = new Date(dateStr + "T00:00:00");
   const diffMs = date.getTime() - today.getTime();
   const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
   if (diffDays < 0) return `${Math.abs(diffDays)}d atrás`;
   if (diffDays === 0) return "Hoje";
   return `${diffDays}d`;
}
