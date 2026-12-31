import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import clsx from "clsx";
import { useState, useMemo } from "react";
import { Cidade } from "services/routes/cities";
import {
   cidadePernoiteKeys,
   getCidadesPernoite,
   Pernoite,
} from "services/routes/cegep/missoes";
import { CampoCidade } from "@/components/location/CampoCidade";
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

   const [afastDia, regresDia] = [afast, regres].map((d) => d.split("T")[0]);

   return (
      <Dialog open={showFormPnt} onOpenChange={onClose}>
         <DialogContent size="xl">
            <DialogHeader>
               <DialogTitle>
                  {pnt ? "Editar pernoite" : "Novo pernoite"}
               </DialogTitle>
               <DialogDescription className="mt-1">
                  Dentro do período da missão:{" "}
                  <strong className="whitespace-nowrap text-slate-900">
                     {afast ? formatNaiveDate(afast) : "não informado"} a{" "}
                     {regres ? formatNaiveDate(regres) : "não informado"}
                  </strong>
               </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
               <DialogBody className="space-y-4 p-5">
                  <div className="grid grid-cols-2 gap-3">
                     <Field id="pnt-data-ini" label="Data de início">
                        <Input
                           type="date"
                           value={dataIni}
                           min={afastDia || undefined}
                           max={regresDia || "9999-12-31"}
                           onChange={(e) => setDataIni(e.target.value)}
                           required
                        />
                     </Field>
                     <Field id="pnt-data-fim" label="Data de fim">
                        <Input
                           type="date"
                           value={dataFim}
                           min={afastDia || undefined}
                           max={regresDia || "9999-12-31"}
                           onChange={(e) => setDataFim(e.target.value)}
                           required
                        />
                     </Field>
                  </div>

                  <div className="space-y-2">
                     <p aria-hidden className="text-xs font-semibold">
                        Localidade
                     </p>
                     <CampoCidade
                        aria-label="Localidade"
                        value={local}
                        onChange={setLocal}
                        fetcher={getCidadesPernoite}
                        queryKey={cidadePernoiteKeys.search}
                        allowEmpty
                     />
                  </div>

                  <div className="divide-y divide-slate-200 rounded border border-slate-200">
                     <Label className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
                        <Checkbox
                           checked={acDesloc}
                           onCheckedChange={setAcDesloc}
                        />
                        <span className="flex-1">
                           Acréscimo de deslocamento
                        </span>
                        <span className="font-normal text-slate-600 tabular-nums">
                           + R$ 95,00
                        </span>
                     </Label>
                     <Label className="flex cursor-pointer items-center gap-3 px-3 py-2.5">
                        <Checkbox
                           checked={meiaDiaria}
                           onCheckedChange={setMeiaDiaria}
                           aria-describedby={
                              ajudaMeia ? "pnt-meia-ajuda" : undefined
                           }
                           aria-invalid={meiaPendente || undefined}
                           className="aria-invalid:border-red-600"
                        />
                        <span className="flex-1">Meia diária</span>
                        <span className="font-normal text-slate-600">
                           50% do valor
                        </span>
                     </Label>
                  </div>
                  {ajudaMeia && (
                     <p
                        id="pnt-meia-ajuda"
                        className={clsx(
                           "text-xs",
                           meiaPendente ? "text-red-700" : "text-slate-600"
                        )}
                     >
                        {ajudaMeia}
                     </p>
                  )}
               </DialogBody>
               <DialogFooter>
                  {pnt && (
                     <Button
                        variant="ghost"
                        size="sm"
                        onClick={onDelete}
                        className="text-red-700 md:mr-auto"
                     >
                        Excluir
                     </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={onClose}>
                     Cancelar
                  </Button>
                  <Button type="submit" size="sm" disabled={!isChanged}>
                     {pnt ? "Salvar" : "Adicionar"}
                  </Button>
               </DialogFooter>
            </form>
         </DialogContent>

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
      </Dialog>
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
