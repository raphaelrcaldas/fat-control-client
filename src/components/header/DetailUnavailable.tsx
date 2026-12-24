import { HiOutlineSearch } from "react-icons/hi";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { DetailHeader, type DetailHeaderProps } from "./DetailHeader";

interface DetailUnavailableProps extends Pick<
   DetailHeaderProps,
   "backHref" | "backLabel" | "eyebrow" | "title"
> {
   /** O registro não existe (404): sem nova tentativa, que não resolveria. */
   notFound?: boolean;
   notFoundTitle?: string;
   notFoundDescription?: string;
   errorTitle: string;
   error?: unknown;
   onRetry: () => void;
   retrying?: boolean;
}

/** Tela de detalhe sem o registro: falhou ou não existe. O voltar continua. */
export function DetailUnavailable({
   notFound = false,
   notFoundTitle = "Registro não encontrado",
   notFoundDescription,
   errorTitle,
   error,
   onRetry,
   retrying,
   ...header
}: DetailUnavailableProps) {
   return (
      <div className="space-y-2">
         <DetailHeader {...header} />
         {notFound ? (
            <div role="status">
               <EmptyState
                  icon={HiOutlineSearch}
                  title={notFoundTitle}
                  description={notFoundDescription}
               />
            </div>
         ) : (
            <ErrorState
               title={errorTitle}
               error={error}
               onRetry={onRetry}
               retrying={retrying}
            />
         )}
      </div>
   );
}
