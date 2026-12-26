import { useRef, useState, type ChangeEvent } from "react";
import {
   HiDocumentText,
   HiExternalLink,
   HiOutlineUpload,
   HiTrash,
} from "react-icons/hi";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   useAtasByUser,
   useDeleteAta,
   type useExtrairAta,
   type useUploadAta,
} from "@/hooks/queries";
import type {
   AtaInspecaoWithUrl,
   DadosConfirmados,
} from "services/routes/aeromedica/atas";
import type { UserCartaoSaude } from "services/routes/aeromedica/cartoesSaude";
import { formatDateFull } from "utils/dateHandler";
import { ConferirAta, type AtaEmConferencia } from "./ConferirAta";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const LINHA = "flex items-center gap-3 px-3.5 py-2.5";

/**
 * Atas de inspeção do militar: anexar e excluir gravam na hora, sem esperar o
 * Salvar da janela. Anexar é `create` do cartão, e excluir, `delete`: a ata não
 * tem recurso próprio.
 */
export function AtasSecao({
   item,
   conferindo,
   setConferindo,
   leitura,
   envio,
   onCemal,
}: {
   item: UserCartaoSaude;
   conferindo: AtaEmConferencia | null;
   setConferindo: (ata: AtaEmConferencia | null) => void;
   leitura: ReturnType<typeof useExtrairAta>;
   envio: ReturnType<typeof useUploadAta>;
   /** A ata anexada avançou o CEMAL do cartão. */
   onCemal: (cemal: string) => void;
}) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const podeAnexar = hasPerm("aeromedica.cartoes", "create");
   const podeExcluir = hasPerm("aeromedica.cartoes", "delete");
   const userId = item.user.id;

   const {
      data: atas,
      isLoading,
      isError,
      isFetching,
      refetch,
   } = useAtasByUser(userId);
   const exclusao = useDeleteAta();
   const [excluindo, setExcluindo] = useState<AtaInspecaoWithUrl | null>(null);

   const secaoRef = useRef<HTMLElement>(null);
   const inputRef = useRef<HTMLInputElement>(null);
   const enviando = useRef(false);
   const lixeiraRef = useRef<HTMLButtonElement>(null);

   const erro = (err: unknown, padrao: string) =>
      push({
         message: err instanceof Error ? err.message : padrao,
         type: "error",
      });

   /** O botão em foco sai da tela: sem isto o foco se perderia. Quem já foi para
    *  outro campo continua lá. */
   function trocar(ata: AtaEmConferencia | null) {
      if (secaoRef.current?.contains(document.activeElement))
         secaoRef.current.focus();
      setConferindo(ata);
   }

   async function ler(e: ChangeEvent<HTMLInputElement>) {
      const file = e.target.files?.[0];
      e.target.value = ""; // permite escolher o mesmo arquivo de novo
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(".pdf"))
         return push({ message: "Envie a ata em PDF", type: "error" });
      if (file.size > MAX_FILE_SIZE)
         return push({
            message: "O arquivo excede o limite de 10 MB",
            type: "error",
         });
      try {
         trocar({ ...(await leitura.mutateAsync({ userId, file })), file });
      } catch (err: unknown) {
         erro(err, "Erro ao ler a ata");
      }
   }

   async function anexar(file: File, dados: DadosConfirmados) {
      if (enviando.current) return; // clique duplo
      enviando.current = true;
      try {
         const res = await envio.mutateAsync({ userId, file, dados });
         if (res.cemal_atualizado) onCemal(dados.validade_inspsau);
         push({ message: "Ata anexada com sucesso", type: "success" });
         trocar(null);
      } catch (err: unknown) {
         erro(err, "Erro ao anexar ata");
      } finally {
         enviando.current = false;
      }
   }

   async function excluir() {
      if (!excluindo) return;
      try {
         await exclusao.mutateAsync(excluindo.id);
         push({ message: "Ata excluída com sucesso", type: "success" });
      } catch (err: unknown) {
         erro(err, "Erro ao excluir ata");
      } finally {
         setExcluindo(null);
      }
   }

   return (
      <section
         ref={secaoRef}
         tabIndex={-1}
         aria-labelledby="atas-titulo"
         className="space-y-3 outline-hidden"
      >
         <div className="flex min-h-8 items-center justify-between gap-2">
            <h3 id="atas-titulo" className="text-sm font-medium text-slate-900">
               Atas de inspeção
            </h3>
            {podeAnexar && !conferindo && (
               <Button
                  variant="outline"
                  size="xs"
                  disabled={leitura.isPending}
                  aria-busy={leitura.isPending}
                  onClick={() => inputRef.current?.click()}
               >
                  {leitura.isPending ? <Spinner /> : <HiOutlineUpload />}
                  {leitura.isPending ? "Lendo a ata…" : "Anexar ata (PDF)"}
               </Button>
            )}
            <input
               ref={inputRef}
               type="file"
               accept=".pdf"
               aria-label="Arquivo da ata"
               className="hidden"
               onChange={ler}
            />
         </div>

         {conferindo && (
            <ConferirAta
               ata={conferindo}
               enviando={envio.isPending}
               onAnexar={(dados) => anexar(conferindo.file, dados)}
               onDescartar={() => trocar(null)}
            />
         )}

         {isError && atas && (
            <StaleNotice
               message="Atas desatualizadas"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}
         {isLoading ? (
            <div
               role="status"
               className={`${LINHA} rounded border border-slate-200`}
            >
               <span className="sr-only">Carregando atas…</span>
               <div className="flex h-8 flex-1 flex-col justify-between py-0.5">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-3 w-44" />
               </div>
            </div>
         ) : !atas ? (
            <ErrorState
               embedded
               compact
               title="Não foi possível carregar as atas"
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : atas.length === 0 ? (
            <p className="rounded border border-dashed border-slate-300 px-3.5 py-5 text-center text-xs text-slate-600">
               Nenhuma ata anexada.
               {podeAnexar &&
                  " Os dados do PDF são lidos automaticamente e atualizam o CEMAL."}
            </p>
         ) : (
            <ul className="divide-y divide-slate-200 rounded border border-slate-200">
               {atas.map((ata) => {
                  const validade = formatDateFull(ata.validade_inspsau) || "—";
                  return (
                     <li key={ata.id} className={LINHA}>
                        <HiDocumentText
                           aria-hidden
                           className="size-5 shrink-0 text-slate-400"
                        />
                        <div className="min-w-0 flex-1 text-xs text-slate-600">
                           <p className="text-slate-800">
                              Validade{" "}
                              <span className="font-semibold tabular-nums">
                                 {validade}
                              </span>
                           </p>
                           <p>
                              Finalidade {ata.letra_finalidade || "—"} ·
                              realizada em{" "}
                              {formatDateFull(ata.data_realizacao) || "—"}
                           </p>
                           {/* A API liga a ata ao CEMAL pela data igual. */}
                           {ata.validade_inspsau &&
                              ata.validade_inspsau === item.cartao?.cemal && (
                                 <p className="font-medium text-green-700">
                                    Vale para o CEMAL
                                 </p>
                              )}
                        </div>
                        <a
                           href={ata.url}
                           target="_blank"
                           rel="noopener noreferrer"
                           aria-label={`Abrir ata com validade ${validade}`}
                           className={buttonVariants({
                              variant: "outline",
                              size: "xs",
                           })}
                        >
                           <HiExternalLink />
                           Abrir
                        </a>
                        {podeExcluir && (
                           <Button
                              variant="ghost"
                              size="xs"
                              className="px-2"
                              aria-label={`Excluir ata com validade ${validade}`}
                              title="Excluir ata"
                              disabled={envio.isPending}
                              onClick={(e) => {
                                 lixeiraRef.current = e.currentTarget;
                                 setExcluindo(ata);
                              }}
                           >
                              <HiTrash />
                           </Button>
                        )}
                     </li>
                  );
               })}
            </ul>
         )}

         <ConfirmModal
            show={!!excluindo}
            title="Excluir ata"
            description={`Excluir a ata com validade ${formatDateFull(excluindo?.validade_inspsau) || "não informada"}? O PDF é apagado, e a data do CEMAL não muda. Esta ação não pode ser desfeita.`}
            isLoading={exclusao.isPending}
            onClose={() => setExcluindo(null)}
            onConfirm={excluir}
            // Excluída a ata, a lixeira dela some.
            finalFocus={() =>
               lixeiraRef.current?.isConnected
                  ? lixeiraRef.current
                  : secaoRef.current
            }
            confirmButtonText="Excluir"
            icon={HiTrash}
         />
      </section>
   );
}
