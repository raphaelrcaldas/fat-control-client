"use client";

import { useState } from "react";
import { HiDocumentDownload } from "react-icons/hi";

import { useToast } from "@/app/context/toast";
import { downloadBlob } from "utils/downloadBlob";
import type { MissaoGle } from "services/routes/cegep/gleMissoes";

import { gerarDocumentoGleDocx } from "../utils/exportGleDocx";
import { HeaderAction } from "@/components/header/HeaderAction";

interface GerarGleDocxButtonProps {
   missao: MissaoGle;
   /** Com alteração por salvar, o documento sairia diferente da tela. */
   disabled: boolean;
}

/**
 * Nome do arquivo a partir da descrição (a OS), que é como a apuração é
 * reconhecida no papel.
 *
 * `descricao` é texto livre: `/` e `\` quebrariam o caminho no download, e
 * `:` inviabiliza o arquivo no Windows. O `id` entra como sufixo porque não
 * há unicidade de descrição — duas apurações podem descrever a mesma OS, e
 * sem ele a segunda sobrescreveria a primeira na pasta de downloads.
 */
function nomeDoArquivo(missao: MissaoGle): string {
   const base = missao.descricao
      .replace(/[/\\:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
   return `${base || "GLE"}_${missao.id}.docx`;
}

/**
 * Emite o documento direto, sem etapa intermediária: tudo o que o modelo
 * pede já está na apuração salva, inclusive a identificação do documento,
 * que vem da descrição (a OS).
 */
export function GerarGleDocxButton({
   missao,
   disabled,
}: GerarGleDocxButtonProps) {
   const { push: pushToast } = useToast();
   const [gerando, setGerando] = useState(false);

   async function gerar() {
      setGerando(true);
      try {
         const blob = await gerarDocumentoGleDocx(missao);
         downloadBlob(blob, nomeDoArquivo(missao));
         pushToast({ type: "success", message: "Documento GLE gerado." });
      } catch (error) {
         console.error("Erro ao emitir documento GLE:", error);
         pushToast({
            type: "error",
            message: "Não foi possível gerar o documento GLE. Tente novamente.",
         });
      } finally {
         setGerando(false);
      }
   }

   return (
      <HeaderAction
         size="xs"
         variant="outline"
         icon={HiDocumentDownload}
         label="Documento"
         busy={gerando}
         busyLabel="Gerando…"
         onClick={gerar}
         disabled={disabled || gerando}
      />
   );
}
