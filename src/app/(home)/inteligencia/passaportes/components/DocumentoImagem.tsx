import { useRef, useState, type ChangeEvent } from "react";
import { HiOutlineUpload, HiPhotograph, HiTrash } from "react-icons/hi";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Spinner } from "@/components/ui/spinner";
import {
   useDeletePassaporteImagem,
   useUploadPassaporteImagem,
} from "@/hooks/queries";
import { DOC_LABEL, type Documento } from "../types";

const TIPOS_ACEITOS = ["image/jpeg", "image/png"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const VAZIO =
   "flex h-20 w-full flex-col items-center justify-center gap-1 rounded border border-dashed border-slate-300 text-xs text-slate-600 md:h-50";

/**
 * Imagem de um documento: grava na hora, sem esperar o Salvar da janela.
 *
 * As permissões são as do recurso próprio da imagem, separadas das do
 * passaporte. Quem não pode vê-la recebe `url` nula, igual a "sem imagem".
 */
export function DocumentoImagem({
   tripId,
   tipo,
   url,
}: {
   tripId: number;
   tipo: Documento;
   url: string | null;
}) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const pode = (acao: string) =>
      hasPerm("inteligencia.passaportes.imagem", acao);

   const areaRef = useRef<HTMLDivElement>(null);
   const inputRef = useRef<HTMLInputElement>(null);
   const removerRef = useRef<HTMLButtonElement>(null);
   const [removendo, setRemovendo] = useState(false);
   // A janela guarda o militar de quando abriu; a troca aparece por aqui.
   const [atual, setAtual] = useState(url);

   const upload = useUploadPassaporteImagem();
   const remocao = useDeletePassaporteImagem();
   const ocupado = upload.isPending || remocao.isPending;
   const nome = `imagem do ${DOC_LABEL[tipo].toLowerCase()}`;

   const erro = (err: unknown, padrao: string) =>
      push({
         message: err instanceof Error ? err.message : padrao,
         type: "error",
      });

   async function enviar(e: ChangeEvent<HTMLInputElement>) {
      const file = e.target.files?.[0];
      e.target.value = ""; // permite escolher o mesmo arquivo de novo
      if (!file) return;
      if (!TIPOS_ACEITOS.includes(file.type))
         return push({ message: "Envie uma imagem JPG ou PNG", type: "error" });
      if (file.size > MAX_FILE_SIZE)
         return push({
            message: "A imagem excede o limite de 10 MB",
            type: "error",
         });
      try {
         const res = await upload.mutateAsync({ trip_id: tripId, tipo, file });
         setAtual(res[`${tipo}_url`]);
         push({ message: "Imagem enviada com sucesso", type: "success" });
         // O botão de enviar dá lugar à imagem: sem isto o foco se perderia. Quem
         // já foi digitar em outro campo continua lá.
         if (areaRef.current?.contains(document.activeElement))
            areaRef.current.focus();
      } catch (err: unknown) {
         erro(err, "Erro ao enviar imagem");
      }
   }

   async function remover() {
      try {
         await remocao.mutateAsync({ trip_id: tripId, tipo });
         setAtual(null);
         push({ message: "Imagem removida com sucesso", type: "success" });
      } catch (err: unknown) {
         erro(err, "Erro ao remover imagem");
      } finally {
         setRemovendo(false);
      }
   }

   const escolher = () => inputRef.current?.click();
   const iconeEnvio = upload.isPending ? <Spinner /> : <HiOutlineUpload />;

   return (
      <div ref={areaRef} tabIndex={-1} className="outline-hidden">
         <input
            ref={inputRef}
            type="file"
            accept={TIPOS_ACEITOS.join(",")}
            aria-label={`Arquivo da ${nome}`}
            className="hidden"
            onChange={enviar}
         />
         {atual ? (
            <div className="flex h-50 flex-col gap-2">
               <a
                  href={atual}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Abrir em outra aba"
                  className="focus-visible:ring-primary min-h-0 flex-1 rounded outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2"
               >
                  <img
                     src={atual}
                     alt={`Imagem do ${DOC_LABEL[tipo].toLowerCase()}`}
                     className="size-full rounded border border-slate-200 bg-slate-50 object-cover text-xs text-slate-600"
                  />
               </a>
               {(pode("update") || pode("delete")) && (
                  <div className="flex justify-center gap-2">
                     {pode("update") && (
                        <Button
                           variant="outline"
                           size="xs"
                           aria-label={`Trocar ${nome}`}
                           disabled={ocupado}
                           aria-busy={upload.isPending}
                           onClick={escolher}
                        >
                           {iconeEnvio}
                           {upload.isPending ? "Enviando…" : "Trocar"}
                        </Button>
                     )}
                     {pode("delete") && (
                        <Button
                           ref={removerRef}
                           variant="ghost"
                           size="xs"
                           aria-label={`Remover ${nome}`}
                           disabled={ocupado}
                           onClick={() => setRemovendo(true)}
                        >
                           <HiTrash />
                           Remover
                        </Button>
                     )}
                  </div>
               )}
            </div>
         ) : pode("create") ? (
            <Button
               variant="ghost"
               aria-label={`Enviar ${nome}`}
               disabled={ocupado}
               aria-busy={upload.isPending}
               onClick={escolher}
               className={`${VAZIO} [&_svg]:size-6!`}
            >
               {iconeEnvio}
               {upload.isPending ? "Enviando…" : "Enviar imagem"}
            </Button>
         ) : (
            <div className={VAZIO}>
               <HiPhotograph aria-hidden className="size-6 text-slate-400" />
               Sem imagem
            </div>
         )}

         <ConfirmModal
            show={removendo}
            title="Remover imagem"
            description={`Remover a ${nome}? Esta ação não pode ser desfeita.`}
            isLoading={remocao.isPending}
            onClose={() => setRemovendo(false)}
            onConfirm={remover}
            // Removida a imagem, o botão que abriu some.
            finalFocus={() => removerRef.current ?? areaRef.current}
            confirmButtonText="Remover"
            icon={HiTrash}
         />
      </div>
   );
}
