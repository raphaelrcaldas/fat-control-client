"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { FaSave } from "react-icons/fa";
import { DetailHeader } from "@/components/header/DetailHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { getFiscalYears } from "../../../fiscalYears";
import { InlineNameInput } from "./InlineNameInput";

interface SandboxSubheaderProps {
   /** Ausente enquanto a proposta carrega. */
   nome?: string;
   onRename: (nome: string) => void;
   /** Exercício em análise (pode diferir do `ano_ref` da proposta). */
   ano: number;
   anoRef: number;
   onAnoChange: (ano: number) => void;
   isDirty: boolean;
   isSaving: boolean;
   /** Há linha a caminho: salvar agora a perderia no eco do servidor. */
   buscandoRemun: boolean;
   onSave: () => void;
   /**
    * Navegação para fora do simulador. Sempre pela página, que é quem sabe se há
    * rascunho pendente e mostra a confirmação de saída.
    */
   onNavigate: (href: string) => void;
   /** `comiss.propostas:update`. Sem ela o simulador é só de leitura. */
   podeEditar: boolean;
}

const VOLTAR_HREF = "/cegep/comiss?tab=propostas";

/**
 * Cabeçalho do simulador: nome da proposta (editável), exercício em análise e o
 * botão de salvar.
 */
export function SandboxSubheader({
   nome,
   onRename,
   ano,
   anoRef,
   onAnoChange,
   isDirty,
   isSaving,
   buscandoRemun,
   onSave,
   onNavigate,
   podeEditar,
}: SandboxSubheaderProps) {
   const anos = useMemo(() => getFiscalYears(), []);
   const analisandoOutro = ano !== anoRef;

   return (
      <DetailHeader
         backHref={VOLTAR_HREF}
         backLabel="Propostas"
         backTitle="Voltar para Propostas"
         onBack={() => onNavigate(VOLTAR_HREF)}
         eyebrow="Comissionamentos"
         title={nome}
         tituloCurto
         // Em modo leitura o nome é texto, sem convidar a uma edição que não
         // pode ser gravada.
         titleSlot={
            podeEditar && nome !== undefined ? (
               <InlineNameInput
                  value={nome}
                  onCommit={onRename}
                  ariaLabel="Nome da proposta"
                  /* Mesmo teto do schema (`nome: str max_length=120`). */
                  maxLength={120}
                  disabled={isSaving}
               />
            ) : undefined
         }
         // Linha de estado: só aparece quando há o que dizer.
         subtitle={
            !podeEditar || analisandoOutro || isDirty ? (
               <span className="whitespace-normal">
                  {!podeEditar &&
                     "Somente leitura — você não tem permissão para alterar propostas. "}
                  {analisandoOutro && `Analisando ${ano}`}
                  {isDirty && (
                     <span
                        className={clsx(
                           "font-medium text-amber-700",
                           analisandoOutro && "ml-2"
                        )}
                     >
                        alterações não salvas
                     </span>
                  )}
               </span>
            ) : undefined
         }
         secondary={
            <div className="flex items-center gap-2">
               <Label htmlFor="sandbox-exercicio" className="font-semibold">
                  Exercício
               </Label>
               <div className="w-28">
                  <NativeSelect
                     id="sandbox-exercicio"
                     value={ano}
                     onChange={(e) => onAnoChange(Number(e.target.value))}
                  >
                     {anos.map((y) => (
                        <option key={y} value={y}>
                           {y}
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            </div>
         }
      >
         {podeEditar && (
            <HeaderAction
               icon={FaSave}
               label="Salvar"
               busyLabel="Salvando…"
               busy={isSaving}
               onClick={onSave}
               disabled={!isDirty || isSaving || buscandoRemun}
               title={
                  buscandoRemun
                     ? "Buscando remuneração"
                     : isDirty
                       ? "Salvar as alterações da proposta"
                       : "Nenhuma alteração pendente"
               }
            />
         )}
      </DetailHeader>
   );
}
