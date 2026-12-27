import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import {
   Modal,
   ModalBody,
   ModalHeader,
   Button,
   Checkbox,
   HelperText,
   Label,
   TextInput,
} from "flowbite-react";
import clsx from "clsx";
import { IoMdSearch } from "react-icons/io";
import { HiArrowRight } from "react-icons/hi";
import { useState, useMemo } from "react";
import { Cidade } from "services/routes/cities";
import {
   cidadePernoiteKeys,
   getCidadesPernoite,
   Pernoite,
} from "services/routes/cegep/missoes";
import { SearchLocal } from "@/components/location/SearchLocal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ValidationModal } from "@/app/(home)/cegep/components/ValidationModal";
import { formatNaiveDate } from "utils/dateHandler";
import {
   MSG_MEIA_GRATIFICACAO,
   MSG_MEIA_OBRIGATORIA,
   meiaDiariaExigida,
   type RegraMeiaDiaria,
} from "../../../../../meiaDiariaMesmoDia";

export function FormPernoite({
   showFormPnt,
   setShowFormPnt,
   pnt,
   pnts,
   afast,
   regres,
   setPnts,
   regraMeiaDiaria,
}: {
   showFormPnt: boolean;
   setShowFormPnt: React.Dispatch<React.SetStateAction<boolean>>;
   afast: string;
   regres: string;
   pnt?: Pernoite;
   pnts: Pernoite[];
   setPnts?: React.Dispatch<React.SetStateAction<any>>;
   /** Estado da missão inteira; o editor só orienta, não força a marcação. */
   regraMeiaDiaria: RegraMeiaDiaria;
}) {
   const [showSearchLocal, setShowSearchLocal] = useState(false);
   const [showDeleteModal, setShowDeleteModal] = useState(false);
   const [validationErrors, setValidationErrors] = useState<string[]>([]);

   // Valores padrões do pernoite
   const defaultValues = useMemo(
      () => ({
         dataIni: pnt ? pnt.data_ini : "",
         dataFim: pnt ? pnt.data_fim : "",
         meiaDiaria: pnt ? pnt.meia_diaria : false,
         acDesloc: pnt ? pnt.acrec_desloc : false,
         obs: pnt ? pnt.obs : "",
         local: pnt ? pnt.cidade : null,
      }),
      [pnt]
   );

   const [dataIni, setDataIni] = useState(defaultValues.dataIni);
   const [dataFim, setDataFim] = useState(defaultValues.dataFim);
   const [meiaDiaria, setMeiaDiaria] = useState(defaultValues.meiaDiaria);
   const [acDesloc, setAcDesloc] = useState(defaultValues.acDesloc);
   const [obs, setObs] = useState(defaultValues.obs);
   const [local, setLocal] = useState<Cidade | null>(defaultValues.local);

   const meiaExigida = meiaDiariaExigida(regraMeiaDiaria);
   const meiaPendente = meiaExigida && !meiaDiaria;
   const ajudaMeia = meiaExigida
      ? MSG_MEIA_OBRIGATORIA
      : regraMeiaDiaria === "somente_g"
        ? MSG_MEIA_GRATIFICACAO
        : null;

   // Verifica se houve alteração em relação aos valores padrões
   const isChanged =
      dataIni !== defaultValues.dataIni ||
      dataFim !== defaultValues.dataFim ||
      meiaDiaria !== defaultValues.meiaDiaria ||
      acDesloc !== defaultValues.acDesloc ||
      obs !== defaultValues.obs ||
      local?.codigo !== defaultValues.local?.codigo;

   function onClose() {
      setLocal(null);
      setDataIni("");
      setDataFim("");
      setAcDesloc(false);
      setMeiaDiaria(false);
      setObs("");
      setShowFormPnt(false);
   }

   interface HandleSubmitEvent extends React.FormEvent<HTMLFormElement> {}
   function handleSubmit(e: HandleSubmitEvent) {
      e.preventDefault();
      const errors: string[] = [];

      const ini = new Date(dataIni);
      const fim = new Date(dataFim);
      const afastDate = new Date(afast.split("T")[0]);
      const regresDate = new Date(regres.split("T")[0]);
      const iniValue = ini.valueOf();
      const fimValue = fim.valueOf();

      // ⏱ Validar datas
      validarDatas(ini, fim, afastDate, regresDate, errors);

      // Validar localidade
      if (!local?.codigo) {
         errors.push("- Localidade não selecionada");
      }

      // Validar conflitos com pernoites existentes
      if (conflitoDeDataComPernoites(pnts, iniValue, fimValue, pnt)) {
         errors.push("- Existe conflito de pernoites, revise as datas.");
      }

      // Validar conflito de acréscimo de deslocamento
      if (local && conflitoAcrescimoLocal(pnts, local.codigo, acDesloc, pnt)) {
         errors.push(
            "- Existe conflito de acréscimo de deslocamento nessa localidade."
         );
      }

      if (errors.length > 0) {
         setValidationErrors(errors);
         return;
      }

      onSave();
   }

   function onSave() {
      if (!local) return;

      const newPnt: Pernoite = {
         data_ini: dataIni,
         data_fim: dataFim,
         meia_diaria: meiaDiaria,
         acrec_desloc: acDesloc,
         obs: obs,
         cidade_id: local.codigo,
         cidade: local,
      };

      if (pnt) {
         // Atualiza o pernoite existente
         const idx = pnts.indexOf(pnt);
         if (idx !== -1) {
            const updated = [...pnts];
            updated[idx] = newPnt;
            setPnts(updated);
         }
      } else {
         // Adiciona novo pernoite
         setPnts([...pnts, newPnt]);
      }
      onClose();
   }

   function onDelete() {
      setShowDeleteModal(true);
   }

   function confirmDelete() {
      // Remove pela referência do pernoite aberto no form — comparar pelos
      // campos do estado apagaria o item errado (ou nenhum) caso o usuário
      // tenha editado as datas/cidade antes de clicar em Excluir.
      if (!pnt) return;
      setPnts(pnts.filter((p) => p !== pnt));
      onClose();
   }

   return (
      <Modal
         size="xl"
         show={showFormPnt}
         onClose={onClose}
         // Com uma janela por cima, o Esc é dela.
         dismissible={
            !showSearchLocal &&
            !showDeleteModal &&
            validationErrors.length === 0
         }
      >
         <ModalHeader className="border-b border-slate-200">
            <div className="flex items-center gap-2">
               <span className="text-lg font-bold text-gray-800">
                  {pnt ? "Editar Pernoite" : "Novo Pernoite"}
               </span>
            </div>
         </ModalHeader>
         <ModalBody className="p-3.5 sm:p-4">
            {/* Informação das datas da missão */}
            <div className="mb-3 rounded border border-amber-200 bg-amber-50 p-3">
               <h4 className="mb-2 text-xs font-semibold tracking-wide text-amber-800 uppercase">
                  Período da Missão
               </h4>
               <div className="flex items-center justify-center gap-3 sm:gap-6">
                  <div className="flex flex-col items-center">
                     <span className="mb-1 text-xs font-medium text-gray-600">
                        Afastamento
                     </span>
                     <span className="rounded bg-white px-2 py-1.5 text-xs font-bold text-gray-800 shadow-sm sm:px-4 sm:text-sm">
                        {afast ? formatNaiveDate(afast) : "Não informado"}
                     </span>
                  </div>
                  <div className="flex items-center">
                     <HiArrowRight className="h-4 w-4 text-amber-600 sm:h-5 sm:w-5" />
                  </div>
                  <div className="flex flex-col items-center">
                     <span className="mb-1 text-xs font-medium text-gray-600">
                        Regresso
                     </span>
                     <span className="rounded bg-white px-2 py-1.5 text-xs font-bold text-gray-800 shadow-sm sm:px-4 sm:text-sm">
                        {regres ? formatNaiveDate(regres) : "Não informado"}
                     </span>
                  </div>
               </div>
               <p className="mt-2 text-center text-xs font-medium text-amber-700">
                  O pernoite deve estar dentro deste período
               </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
               {/* Seção de Datas */}
               <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-700">
                     <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-600 text-xs text-white">
                        1
                     </span>
                     Período do Pernoite
                  </h3>
                  <div className="grid grid-cols-2 gap-2 sm:gap-4">
                     <div className="flex flex-col gap-2">
                        <Label
                           htmlFor="pnt-data-ini"
                           className="text-xs font-medium text-gray-700"
                        >
                           Data de Início
                        </Label>
                        <TextInput
                           sizing="sm"
                           theme={CAMPO_COMPACTO}
                           id="pnt-data-ini"
                           type="date"
                           value={dataIni}
                           min={afast ? afast.split("T")[0] : ""}
                           max={regres ? regres.split("T")[0] : ""}
                           onChange={(e) => {
                              setDataIni(e.target.value);
                           }}
                           required
                        />
                     </div>
                     <div className="flex flex-col gap-2">
                        <Label
                           htmlFor="pnt-data-fim"
                           className="text-xs font-medium text-gray-700"
                        >
                           Data de Fim
                        </Label>
                        <TextInput
                           sizing="sm"
                           theme={CAMPO_COMPACTO}
                           id="pnt-data-fim"
                           type="date"
                           value={dataFim}
                           min={afast ? afast.split("T")[0] : ""}
                           max={regres ? regres.split("T")[0] : ""}
                           onChange={(e) => {
                              setDataFim(e.target.value);
                           }}
                           required
                        />
                     </div>
                  </div>
               </div>

               {/* Seção de Localidade */}
               <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-700">
                     <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-600 text-xs text-white">
                        2
                     </span>
                     Localidade
                  </h3>
                  <div className="flex flex-row items-center justify-between gap-3">
                     {local?.nome ? (
                        <div className="flex-1 rounded border border-green-300 bg-white px-4 py-3 shadow-sm">
                           <div className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-green-500"></span>
                              <span className="text-sm font-semibold text-gray-800">
                                 {local.nome}, {local.uf}
                              </span>
                           </div>
                        </div>
                     ) : (
                        <div className="flex-1 rounded border border-red-300 bg-white px-4 py-3 shadow-sm">
                           <div className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-red-500"></span>
                              <span className="text-xs font-medium text-red-600">
                                 Nenhuma localidade selecionada
                              </span>
                           </div>
                        </div>
                     )}
                     <Button
                        size="sm"
                        pill
                        onClick={() => setShowSearchLocal(true)}
                        color="primary"
                        className="shadow-sm"
                        aria-label="Buscar localidade"
                     >
                        <IoMdSearch className="size-4" />
                     </Button>
                  </div>

                  <SearchLocal
                     show={showSearchLocal}
                     setShow={setShowSearchLocal}
                     setLocal={setLocal}
                     fetcher={getCidadesPernoite}
                     queryKey={cidadePernoiteKeys.search}
                     allowEmpty
                  />
               </div>

               {/* Seção de Opções */}
               <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-700">
                     <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-600 text-xs text-white">
                        3
                     </span>
                     Opções Adicionais
                  </h3>
                  <div className="grid grid-cols-2 gap-2 sm:gap-4">
                     <div
                        className="cursor-pointer rounded border border-slate-200 bg-white p-2.5 hover:border-green-300"
                        onClick={() => setAcDesloc(!acDesloc)}
                     >
                        <div className="flex items-center justify-between gap-2">
                           <div className="flex min-w-0 flex-col">
                              <span className="cursor-pointer text-xs font-semibold text-gray-800">
                                 Acréscimo Deslocamento
                              </span>
                              <span className="text-xs text-gray-500">
                                 + R$ 95,00
                              </span>
                           </div>
                           <Checkbox
                              checked={acDesloc}
                              color="green"
                              onChange={(e) => setAcDesloc(e.target.checked)}
                           />
                        </div>
                     </div>

                     <div
                        className={clsx(
                           "cursor-pointer rounded border bg-white p-2.5 hover:border-amber-300",
                           meiaPendente ? "border-red-300" : "border-slate-200"
                        )}
                        onClick={() => setMeiaDiaria(!meiaDiaria)}
                     >
                        <div className="flex items-center justify-between gap-2">
                           <div className="flex min-w-0 flex-col">
                              <span className="cursor-pointer text-xs font-semibold text-gray-800">
                                 Meia Diária
                              </span>
                              <span className="text-xs text-gray-500">
                                 50% do valor
                              </span>
                           </div>
                           <Checkbox
                              checked={meiaDiaria}
                              color="yellow"
                              onChange={(e) => setMeiaDiaria(e.target.checked)}
                              aria-label="Meia Diária"
                              aria-describedby={
                                 ajudaMeia ? "pnt-meia-ajuda" : undefined
                              }
                              aria-invalid={meiaPendente || undefined}
                           />
                        </div>
                     </div>
                  </div>
                  {ajudaMeia && (
                     <HelperText
                        id="pnt-meia-ajuda"
                        color={meiaPendente ? "failure" : "gray"}
                        className="mt-3"
                     >
                        {ajudaMeia}
                     </HelperText>
                  )}
               </div>

               {/* Botões de Ação */}
               <div className="flex justify-center gap-2 border-t border-slate-200 pt-3 sm:gap-3">
                  <Button
                     size="sm"
                     color="gray"
                     className="flex-1 px-2 text-xs sm:w-32 sm:flex-none"
                     onClick={onClose}
                     type="button"
                  >
                     Cancelar
                  </Button>

                  {pnt && (
                     <Button
                        size="sm"
                        onClick={onDelete}
                        className="flex-1 px-2 text-xs sm:w-32 sm:flex-none"
                        color="red"
                        type="button"
                     >
                        Excluir
                     </Button>
                  )}

                  <Button
                     size="sm"
                     color="primary"
                     className="flex-1 px-2 text-xs sm:w-32 sm:flex-none"
                     type="submit"
                     disabled={!isChanged}
                  >
                     {pnt ? "Atualizar" : "Salvar"}
                  </Button>
               </div>
            </form>
         </ModalBody>

         <ValidationModal
            show={validationErrors.length > 0}
            errors={validationErrors}
            onClose={() => setValidationErrors([])}
         />

         <ConfirmModal
            show={showDeleteModal}
            title="Excluir pernoite"
            confirmButtonText="Excluir"
            onClose={() => setShowDeleteModal(false)}
            onConfirm={() => {
               confirmDelete();
               setShowDeleteModal(false);
            }}
            description={
               <dl className="space-y-1.5 rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="flex gap-2">
                     <dt className="shrink-0">Cidade:</dt>
                     <dd className="font-semibold text-gray-800">
                        {local?.nome
                           ? `${local.nome}, ${local.uf}`
                           : "Não informado"}
                     </dd>
                  </div>
                  <div className="flex gap-2">
                     <dt className="shrink-0">Período:</dt>
                     <dd className="font-semibold text-gray-800">
                        {dataIni ? formatNaiveDate(dataIni) : "Não informado"} →{" "}
                        {dataFim ? formatNaiveDate(dataFim) : "Não informado"}
                     </dd>
                  </div>
               </dl>
            }
         />
      </Modal>
   );
}

function validarDatas(
   ini: Date,
   fim: Date,
   afast: Date,
   regres: Date,
   errors: string[]
) {
   if (!ini || isNaN(ini.getTime())) {
      errors.push("- Data de início inválida");
   }
   if (!fim || isNaN(fim.getTime())) {
      errors.push("- Data de fim inválida");
   }
   if (ini > fim) {
      errors.push("- Data de início não pode ser maior que a data de fim");
   }
   // Só cobra a janela quando afast/regres já estão definidos. Sem eles, o
   // pernoite pode ser adicionado antes de fixar o período — a janela é
   // reimposta no submit da missão (validarForm) e no backend
   // (validar_regras_missao).
   const janelaDefinida = !isNaN(afast.getTime()) && !isNaN(regres.getTime());
   if (janelaDefinida && !(afast <= ini && fim <= regres)) {
      errors.push("- O pernoite deve estar contido no período da missão.");
   }
}

function conflitoDeDataComPernoites(
   pnts: Pernoite[],
   iniValue: number,
   fimValue: number,
   pnt?: Pernoite
): boolean {
   return pnts.some((p) => {
      if (
         pnt &&
         p.data_ini === pnt.data_ini &&
         p.data_fim === pnt.data_fim &&
         p.cidade?.codigo === pnt.cidade?.codigo
      )
         return false;

      const pIni = new Date(p.data_ini).getTime();
      const pFim = new Date(p.data_fim).getTime();
      return iniValue < pFim && pIni < fimValue;
   });
}

function conflitoAcrescimoLocal(
   pnts: Pernoite[],
   codigoLocal: number,
   acDesloc: boolean,
   pnt?: Pernoite
): boolean {
   return pnts.some((p) => {
      if (
         pnt &&
         p.data_ini === pnt.data_ini &&
         p.data_fim === pnt.data_fim &&
         p.cidade?.codigo === pnt.cidade?.codigo
      )
         return false;

      return p.cidade?.codigo === codigoLocal && p.acrec_desloc && acDesloc;
   });
}
