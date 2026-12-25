"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { memo, useState } from "react";
import {
   Modal,
   ModalHeader,
   ModalBody,
   ModalFooter,
   Button,
   Label,
   TextInput,
   Spinner,
} from "flowbite-react";
import { HiTrash } from "react-icons/hi";
import {
   HiOutlineClipboardDocument,
   HiOutlineClipboardDocumentCheck,
} from "react-icons/hi2";
import { FaPassport } from "react-icons/fa";
import clsx from "clsx";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { formatPgDisplay } from "@/constants/militar/postos";
import { formatDateFull } from "@/../utils/dateHandler";
import { useUpsertPassaporte, useDeletePassaporte } from "@/hooks/queries";
import type {
   TripPassaporteOut,
   StatusPassaporte,
} from "services/routes/inteligencia/passaportes";
import { getDateStatus, getStatusConfig } from "../utils/dateStatus";
import {
   getStatusPassaporteConfig,
   STATUS_PASSAPORTE,
} from "../utils/statusPassaporte";
import { usePassaporteForm } from "../hooks/usePassaporteForm";
import { DocumentoImagem } from "./DocumentoImagem";

// ========================================
// DocumentStatusStrip — assinatura da tela
// ========================================

/**
 * Faixa de status no topo de cada documento: tingida pela cor do status de
 * validade (Regular/Atenção/Crítico/Vencido) com o tipo do documento e o
 * rótulo do status. É o sinal operacional da tela — fonte única de status (por
 * isso os campos abaixo não repetem essa informação). Atualiza ao vivo
 * conforme a data de validade é editada no formulário.
 */
function DocumentStatusStrip({
   titulo,
   validade,
}: {
   titulo: string;
   validade: string;
}) {
   const status = getDateStatus(validade || null);
   const config = getStatusConfig(status);
   const Icon = config.icon;

   return (
      <div
         className={clsx(
            "flex items-center justify-between gap-3 border-b px-3.5 py-2",
            config.bg,
            config.border
         )}
      >
         <span className="font-mono text-[10px] font-bold tracking-[0.3em] text-slate-600 uppercase">
            {titulo}
         </span>
         <div className={clsx("flex items-center gap-1.5", config.color)}>
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="text-xs font-semibold">{config.label}</span>
         </div>
      </div>
   );
}

// ========================================
// DocumentSection — card de um documento
// ========================================

function DocumentSection({
   titulo,
   tipo,
   tripId,
   imageUrl,
   validade,
   onConfirmandoChange,
   children,
}: {
   titulo: string;
   tipo: "passaporte" | "visa";
   tripId: number;
   imageUrl: string | null;
   validade: string;
   onConfirmandoChange: (confirmando: boolean) => void;
   children: React.ReactNode;
}) {
   return (
      <div className="overflow-hidden rounded border border-slate-200 shadow-sm">
         <DocumentStatusStrip titulo={titulo} validade={validade} />
         <div className="grid grid-cols-1 gap-3 p-3.5 md:grid-cols-[minmax(0,--spacing(52))_1fr]">
            <DocumentoImagem
               tripId={tripId}
               tipo={tipo}
               url={imageUrl}
               onConfirmandoChange={onConfirmandoChange}
            />
            <div className="space-y-3">{children}</div>
         </div>
      </div>
   );
}

// ========================================
// DateField — input de data rotulado
// ========================================

function DateField({
   label,
   name,
   value,
   onChange,
   min,
   max,
   disabled,
}: {
   label: string;
   name: string;
   value: string;
   onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
   min?: string;
   max?: string;
   disabled?: boolean;
}) {
   return (
      <div>
         <Label className="text-xs" htmlFor={name}>
            {label}
         </Label>
         <div className="mt-1">
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id={name}
               name={name}
               type="date"
               value={value}
               onChange={onChange}
               min={min || undefined}
               max={max || undefined}
               disabled={disabled}
            />
         </div>
      </div>
   );
}

// ========================================
// NumeroField — input de número do documento (serial, mono)
// ========================================

function NumeroField({
   label,
   name,
   value,
   onChange,
   disabled,
}: {
   label: string;
   name: string;
   value: string;
   onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
   disabled?: boolean;
}) {
   return (
      <div>
         <Label className="text-xs" htmlFor={name}>
            {label}
         </Label>
         <div className="mt-1">
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id={name}
               name={name}
               type="text"
               placeholder="----"
               value={value}
               onChange={onChange}
               disabled={disabled}
               className="font-mono"
            />
         </div>
      </div>
   );
}

// ========================================
// StatusField — situação do passaporte físico
// ========================================

/**
 * Onde o caderno está *agora* (disponível / militar / missão / renovação).
 *
 * Fica acima dos dois cards, e não dentro do card do passaporte, porque o
 * visto é uma página *dentro* do passaporte: fisicamente há um documento só,
 * então a situação vale para os dois de uma vez.
 *
 * Botões em vez de select: são quatro opções fixas, e mudar a situação é a
 * edição mais frequente da tela — um clique, sem abrir lista. O realce do
 * ativo usa a cor de marca (padrão de segmento do sistema, ver QuadsToolbar);
 * a cor semântica de cada estado vive no chip da listagem.
 *
 * 2x2 no mobile pelo mesmo motivo da SummaryBar: em quatro colunas
 * "Disponível" não cabe na largura do modal em 390px.
 */
function StatusField({
   value,
   onChange,
   disabled,
}: {
   value: StatusPassaporte;
   onChange: (status: StatusPassaporte) => void;
   disabled?: boolean;
}) {
   return (
      <div className="rounded border border-slate-200 bg-white px-3 py-2 shadow-sm">
         <Label className="text-xs">Status do documento físico</Label>
         <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {STATUS_PASSAPORTE.map((status) => {
               const config = getStatusPassaporteConfig(status);
               const Icon = config.icon;
               const active = value === status;
               return (
                  <Button
                     key={status}
                     size="xs"
                     color={active ? "primary" : "light"}
                     aria-pressed={active}
                     disabled={disabled}
                     onClick={() => onChange(status)}
                     // `min-h-8.5` (34px) = altura do TextInput/date ao lado:
                     // o segmento fica na mesma régua dos campos.
                     className="h-auto min-h-8.5 w-full"
                  >
                     <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        {config.short}
                     </span>
                  </Button>
               );
            })}
         </div>
      </div>
   );
}

// ========================================
// EditPassaporteModal
// ========================================

interface EditPassaporteModalProps {
   show: boolean;
   onClose: () => void;
   item: TripPassaporteOut;
}

const EditPassaporteModal = memo(function EditPassaporteModal({
   show,
   onClose,
   item,
}: EditPassaporteModalProps) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const isEdit = !!item.passaporte;

   // Só-view abre o modal em modo leitura: sem a permissão de gravar
   // (update ao editar, create ao cadastrar) os campos ficam desabilitados.
   const canSave = hasPerm(
      "inteligencia.passaportes",
      isEdit ? "update" : "create"
   );
   const readOnly = !canSave;

   const upsertMutation = useUpsertPassaporte();
   const deleteMutation = useDeletePassaporte();

   const isLoading = upsertMutation.isPending || deleteMutation.isPending;
   const isDeleting = deleteMutation.isPending;

   const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
   const [removendoImagem, setRemovendoImagem] = useState(false);
   const [copied, setCopied] = useState(false);
   const {
      formData,
      handleChange,
      setStatus,
      validate,
      buildPayload,
      isDirty,
   } = usePassaporteForm(item, show);

   // Identidade exibida no bloco acima + os dados do documento que a tela não
   // mostra em linha (PASSAP · VAL · NASC) — é o texto que a seção cola em
   // ofício. Mesmo fallback de nome do bloco, para não copiar "—" de quem
   // aparece na tela pelo nome de guerra.
   const handleCopy = async () => {
      const identidade = [
         formatPgDisplay(item.p_g) || "—",
         item.nome_completo || item.nome_guerra,
      ].join(" ");
      const texto =
         `${identidade} (PASSAP ${formData.passaporte || "—"} VAL ${formatDateFull(formData.validade_passaporte) || "—"} NASC ${formatDateFull(item.nasc) || "—"})`.toUpperCase();
      try {
         await navigator.clipboard.writeText(texto);
         setCopied(true);
         setTimeout(() => setCopied(false), 2000);
      } catch {
         push({
            title: "Erro",
            message: "Não foi possível copiar os dados",
            type: "error",
         });
      }
   };

   const handleSave = async () => {
      const error = validate();
      if (error) {
         push({ title: "Erro", message: error, type: "error" });
         return;
      }

      try {
         await upsertMutation.mutateAsync({
            trip_id: item.trip_id,
            data: buildPayload(),
         });
         push({
            message: isEdit
               ? "Passaporte atualizado com sucesso"
               : "Passaporte cadastrado com sucesso",
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         const message =
            err instanceof Error ? err.message : "Erro ao salvar passaporte";
         push({ title: "Erro", message, type: "error" });
      }
   };

   const handleDelete = async () => {
      try {
         await deleteMutation.mutateAsync(item.trip_id);
         push({ message: "Passaporte removido com sucesso", type: "success" });
         onClose();
      } catch (err: unknown) {
         const message =
            err instanceof Error ? err.message : "Erro ao remover passaporte";
         push({ title: "Erro", message, type: "error" });
      } finally {
         setShowDeleteConfirm(false);
      }
   };

   return (
      <>
         <Modal
            show={show}
            onClose={isLoading ? undefined : onClose}
            size="xl"
            dismissible={!isLoading && !showDeleteConfirm && !removendoImagem}
         >
            {/* Cabeçalho-dossiê: identidade do militar como título */}
            <ModalHeader>
               <div className="flex w-full items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-3">
                     <span className="bg-primary-50 text-primary-600 ring-primary-100 grid h-9 w-9 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                        <FaPassport className="h-4 w-4" />
                     </span>
                     <span className="grid min-w-0 gap-1">
                        <span className="text-primary-600 block font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
                           Inteligência · Documentos
                        </span>
                        <span
                           className="block truncate text-base leading-tight font-extrabold tracking-tight text-slate-900 uppercase"
                           title={`${formatPgDisplay(item.p_g)} ${item.nome_guerra}`.toUpperCase()}
                        >
                           {formatPgDisplay(item.p_g)} {item.nome_guerra}
                        </span>
                     </span>
                  </span>
               </div>
            </ModalHeader>
            <ModalBody className="py-2">
               <div className="space-y-2">
                  {/* Identidade do militar: nome em primeiro plano, o resto
                      como metadado — é o que se lê antes de copiar. */}
                  <div className="flex items-center gap-2 rounded border border-slate-300 bg-slate-100 px-3 py-2">
                     <span className="min-w-0 flex-1">
                        <span
                           className="block truncate text-xs font-semibold text-slate-700 uppercase"
                           title={(
                              item.nome_completo || item.nome_guerra
                           ).toUpperCase()}
                        >
                           {item.nome_completo || item.nome_guerra}
                        </span>
                        <span
                           className="mt-0.5 block truncate font-mono text-xs text-slate-500 uppercase"
                           title={`${formatPgDisplay(item.p_g) || "—"} · NASC ${formatDateFull(item.nasc) || "—"}`.toUpperCase()}
                        >
                           {formatPgDisplay(item.p_g) || "—"} · NASC{" "}
                           {formatDateFull(item.nasc) || "—"}
                        </span>
                     </span>
                     <Button
                        color={copied ? "green" : "light"}
                        size="xs"
                        onClick={handleCopy}
                        title="Copiar dados do militar"
                        className="shrink-0"
                     >
                        <span className="flex items-center gap-1.5">
                           {copied ? (
                              <HiOutlineClipboardDocumentCheck className="h-4 w-4" />
                           ) : (
                              <HiOutlineClipboardDocument className="h-4 w-4" />
                           )}
                           {copied ? "Copiado" : "Copiar dados"}
                        </span>
                     </Button>
                  </div>

                  {/* Situação física do caderno — vale para passaporte e
                      visto ao mesmo tempo, por isso vem antes dos dois. */}
                  <StatusField
                     value={formData.status_passaporte}
                     onChange={setStatus}
                     disabled={readOnly}
                  />

                  {/* Documento — Passaporte */}
                  <DocumentSection
                     titulo="Passaporte"
                     tipo="passaporte"
                     tripId={item.trip_id}
                     imageUrl={item.passaporte?.passaporte_url ?? null}
                     validade={formData.validade_passaporte}
                     onConfirmandoChange={setRemovendoImagem}
                  >
                     <NumeroField
                        label="Nº Passaporte"
                        name="passaporte"
                        value={formData.passaporte}
                        onChange={handleChange}
                        disabled={readOnly}
                     />
                     {/* Expedição e validade dividem a linha: o par é lido
                         junto e o card não cresce a cada campo novo. */}
                     <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <DateField
                           label="Expedição"
                           name="data_expedicao_passaporte"
                           value={formData.data_expedicao_passaporte}
                           onChange={handleChange}
                           max={formData.validade_passaporte}
                           disabled={readOnly}
                        />
                        <DateField
                           label="Validade"
                           name="validade_passaporte"
                           value={formData.validade_passaporte}
                           onChange={handleChange}
                           min={formData.data_expedicao_passaporte}
                           disabled={readOnly}
                        />
                     </div>
                  </DocumentSection>

                  {/* Documento — Visto */}
                  <DocumentSection
                     titulo="Visto"
                     tipo="visa"
                     tripId={item.trip_id}
                     imageUrl={item.passaporte?.visa_url ?? null}
                     validade={formData.validade_visa}
                     onConfirmandoChange={setRemovendoImagem}
                  >
                     <NumeroField
                        label="Nº Visto"
                        name="visa"
                        value={formData.visa}
                        onChange={handleChange}
                        disabled={readOnly}
                     />
                     <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <DateField
                           label="Expedição"
                           name="data_expedicao_visa"
                           value={formData.data_expedicao_visa}
                           onChange={handleChange}
                           max={formData.validade_visa}
                           disabled={readOnly}
                        />
                        <DateField
                           label="Validade"
                           name="validade_visa"
                           value={formData.validade_visa}
                           onChange={handleChange}
                           min={formData.data_expedicao_visa}
                           disabled={readOnly}
                        />
                     </div>
                  </DocumentSection>
               </div>
            </ModalBody>
            <ModalFooter>
               {/* Três ações não cabem numa linha a 360px: quebra, e o
                   destrutivo fica sozinho, afastado das outras duas. */}
               <div className="flex w-full flex-wrap justify-between gap-2">
                  <div>
                     {isEdit && (
                        <PermBased
                           resource="inteligencia.passaportes"
                           requiredPerm="delete"
                        >
                           <Button
                              size="sm"
                              className="text-xs"
                              color="red"
                              onClick={() => setShowDeleteConfirm(true)}
                              disabled={isLoading}
                           >
                              <HiTrash className="mr-2" />
                              Deletar
                           </Button>
                        </PermBased>
                     )}
                  </div>
                  <div className="ml-auto flex gap-2">
                     <Button
                        size="sm"
                        className="text-xs"
                        color="gray"
                        onClick={onClose}
                        disabled={isLoading}
                     >
                        {readOnly || !isDirty ? "Fechar" : "Cancelar"}
                     </Button>
                     <PermBased
                        resource="inteligencia.passaportes"
                        requiredPerm={isEdit ? "update" : "create"}
                     >
                        <Button
                           size="sm"
                           className="text-xs"
                           color="primary"
                           onClick={handleSave}
                           disabled={isLoading || !isDirty}
                           aria-busy={isLoading}
                           title={
                              !isDirty && !isLoading
                                 ? "Nenhuma alteração para salvar"
                                 : undefined
                           }
                        >
                           {isLoading ? (
                              <div className="flex items-center gap-2">
                                 <Spinner size="sm" color="white" />
                                 <span>Salvando...</span>
                              </div>
                           ) : isEdit ? (
                              "Atualizar"
                           ) : (
                              "Cadastrar"
                           )}
                        </Button>
                     </PermBased>
                  </div>
               </div>
            </ModalFooter>
         </Modal>

         <ConfirmModal
            show={showDeleteConfirm}
            title="Confirmar Exclusão"
            description={`Remover o passaporte de ${item.p_g} ${item.nome_guerra}? Esta ação não pode ser desfeita.`}
            isLoading={isDeleting}
            onClose={() => setShowDeleteConfirm(false)}
            onConfirm={handleDelete}
            confirmButtonText="Remover"
            icon={HiTrash}
         />
      </>
   );
});

export default EditPassaporteModal;
