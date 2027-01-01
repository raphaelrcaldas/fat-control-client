"use client";

import {
   useState,
   useEffect,
   useRef,
   useMemo,
   useCallback,
   useId,
} from "react";
import { HiCheckCircle } from "react-icons/hi";
import { HiPaperAirplane } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { EtapaOut } from "services/routes/om/ordens";
import {
   extractDate,
   extractTime,
   toIsoDatetime,
   minutesToTime,
   roundTimeToFiveMinutes,
   calcularTempoVooMinutos,
   addMinutesToIsoDatetime,
} from "utils/dateHandler";
import {
   createNextEtapa,
   normalizeEtapaEsforcoAereo,
} from "./utils/ordemUtils";
import {
   getErroDataHora,
   getErroTempoVooMinimo,
   getErroTvooAltMinimo,
   getEtapaCamposFaltantes,
   isEtapaFieldMissing,
   type EtapaRequiredField,
} from "./utils/ordemValidation";
import { DateTimeField } from "./DateTimeField";
import { RouteSuggestionStrip } from "./RouteSuggestionStrip";
import { useRouteSuggestionAutofill } from "./hooks/useRouteSuggestionAutofill";

interface EtapaModalProps {
   onClose: () => void;
   onSave: (etapa: EtapaOut) => void;
   etapa: EtapaOut | null; // null = nova etapa
   etapaIndex: number | null; // null = adicionar, >= 0 = editar
   referenceEtapa?: EtapaOut; // Etapa de referência para pré-preencher nova etapa
}

// Códigos ICAO: protagonistas visuais do cartão de rota
const icaoClass =
   "h-[34px] px-0.5 text-center font-mono text-sm font-semibold tracking-[0.06em] uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-300 aria-invalid:placeholder:text-red-300 md:h-10 md:text-lg md:tracking-[0.18em]";

// No celular ICAO, data e hora dividem a linha; do md em diante o ICAO ocupa
// a linha de cima
const gradeRota =
   "grid grid-cols-[56px_minmax(0,1.25fr)_minmax(0,1fr)] items-start gap-1.5 min-[360px]:grid-cols-[74px_minmax(0,1.25fr)_minmax(0,1fr)] min-[360px]:gap-2 md:grid-cols-2 md:gap-3 [&>*:first-child]:md:col-span-2";

const sectionTitleClass =
   "text-xs font-semibold tracking-widest text-slate-500 uppercase";

// Só as letras, em caixa alta
const soIcao = (valor: string) => valor.replace(/[^a-zA-Z]/g, "").toUpperCase();

const etapaInicial = (
   etapa: EtapaOut | null,
   referenceEtapa?: EtapaOut
): Partial<EtapaOut> => {
   // Modo edição: carregar dados da etapa
   if (etapa) {
      return { ...etapa, esf_aer: normalizeEtapaEsforcoAereo(etapa.esf_aer) };
   }
   // Modo adicionar: pré-preencher com dados da etapa anterior
   if (referenceEtapa) return createNextEtapa(referenceEtapa);
   return {
      dt_dep: "",
      origem: "",
      dt_arr: "",
      dest: "",
      alternativa: "",
      tvoo_alt: 0,
      qtd_comb: 0,
      esf_aer: "",
   };
};

// Montado só enquanto aberto: o estado nasce da etapa e morre ao fechar
export function EtapaModal({
   onClose,
   onSave,
   etapa,
   etapaIndex,
   referenceEtapa,
}: EtapaModalProps) {
   const isEditing = etapaIndex !== null && etapa !== null;
   const modalTitle = isEditing
      ? `Editar Etapa #${etapaIndex + 1}`
      : "Nova Etapa";

   const [inicial] = useState(() =>
      etapaInicial(isEditing ? etapa : null, referenceEtapa)
   );
   // Estado local do formulário
   const [formData, setFormData] = useState(inicial);
   const alterado = JSON.stringify(formData) !== JSON.stringify(inicial);
   const [descartando, setDescartando] = useState(false);
   const fechar = () => (alterado ? setDescartando(true) : onClose());
   const formId = useId();
   const origemRef = useRef<HTMLInputElement>(null);

   // Campos visitados pelo usuário — erro de obrigatório só aparece após blur,
   // para o formulário não "nascer" coberto de vermelho
   const [touched, setTouched] = useState<Record<string, boolean>>({});
   const markTouched = (field: string) =>
      setTouched((prev) => ({ ...prev, [field]: true }));

   // Extrair data e hora dos campos ISO
   const dataDecolagem = extractDate(formData.dt_dep || "");
   const horaDecolagem = extractTime(formData.dt_dep || "");
   const dataPouso = extractDate(formData.dt_arr || "");
   const horaPouso = extractTime(formData.dt_arr || "");
   const tempoVooAlternativa = minutesToTime(formData.tvoo_alt || 0);

   // Sugestão de rota baseada em missões anteriores, com auto-preenchimento
   // (lógica no hook useRouteSuggestionAutofill)
   const origem = formData.origem || "";
   const dest = formData.dest || "";
   const { routeSuggestion, isLoadingRoute, suggestionType, markTyped } =
      useRouteSuggestionAutofill({
         isEditing,
         origem,
         dest,
         setFormData,
      });

   // Mudou a data da decolagem: o pouso anda os mesmos dias, com a mesma hora.
   // `base` é a data da decolagem a que o pouso atual se refere. A tela, a
   // validação e o Salvar usam o pouso ajustado na hora; ele só é gravado ao
   // sair da data ("30/12" é passagem de "30/11").
   const [base, setBase] = useState({
      pouso: formData.dt_arr,
      data: dataDecolagem,
   });
   if (base.pouso !== formData.dt_arr)
      setBase({ pouso: formData.dt_arr, data: dataDecolagem });
   const ajustada = useMemo(() => {
      if (!dataPouso || !dataDecolagem || !base.data) return formData;
      const minutos =
         (Date.parse(dataDecolagem) - Date.parse(base.data)) / 60000;
      if (!minutos) return formData;
      return {
         ...formData,
         dt_arr: addMinutesToIsoDatetime(
            toIsoDatetime(dataPouso, horaPouso),
            minutos
         ),
      };
   }, [formData, dataDecolagem, dataPouso, horaPouso, base.data]);

   // Tempo de voo calculado
   const tempoVoo = useMemo(() => {
      if (!ajustada.dt_dep || !ajustada.dt_arr) return "00:00";
      const minutes = calcularTempoVooMinutos(ajustada.dt_dep, ajustada.dt_arr);
      return minutesToTime(minutes);
   }, [ajustada.dt_dep, ajustada.dt_arr]);

   // Validações (regras compartilhadas em utils/ordemValidation —
   // mesma fonte usada pelo useOrdemForm na validação agregada)
   const erroDataHora = useMemo(() => getErroDataHora(ajustada), [ajustada]);

   const erroTempoVooEtapa = useMemo(
      () => getErroTempoVooMinimo(ajustada),
      [ajustada]
   );

   const erroTempoVooAlternativa = useMemo(
      () => getErroTvooAltMinimo(formData.tvoo_alt),
      [formData.tvoo_alt]
   );

   // Validação de campos obrigatórios (rótulos para o rodapé)
   const camposObrigatorios = useMemo(
      () => getEtapaCamposFaltantes(formData),
      [formData]
   );

   const hasValidationErrors = !!(
      erroDataHora ||
      erroTempoVooEtapa ||
      erroTempoVooAlternativa
   );

   const hasRequiredFieldErrors = camposObrigatorios.length > 0;

   const cannotSave = hasValidationErrors || hasRequiredFieldErrors;
   const semAlteracao = isEditing && !alterado;

   // Handlers
   const updateDateTime = useCallback(
      (field: "dt_dep" | "dt_arr", date: string, time: string) => {
         const isoDatetime = toIsoDatetime(date, time);
         setFormData((prev) => ({ ...prev, [field]: isoDatetime }));
      },
      []
   );

   const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      // O portal propaga o submit pela árvore do React: não é o da OM
      e.stopPropagation();
      if (cannotSave || semAlteracao) return;
      onSave({
         ...ajustada,
         esf_aer: normalizeEtapaEsforcoAereo(formData.esf_aer),
      } as EtapaOut);
      onClose();
   };

   // Erros de obrigatoriedade (só após blur do campo)
   const obrigatorio = (field: EtapaRequiredField) =>
      touched[field] && isEtapaFieldMissing(formData, field)
         ? { message: "Obrigatório" }
         : undefined;

   const rotaCompleta = origem.length === 4 && dest.length === 4;
   const showSuggestionStrip = isLoadingRoute || rotaCompleta;

   return (
      <Dialog open onOpenChange={fechar} closeOnOutsideClick={!alterado}>
         <DialogContent size="3xl" initialFocus={origemRef}>
            <DialogHeader className="px-4 py-3">
               <DialogTitle className="flex items-center gap-2.5">
                  <HiPaperAirplane
                     aria-hidden
                     className="h-5 w-5 text-amber-500"
                  />
                  <span>{modalTitle}</span>
                  {rotaCompleta && (
                     <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium tracking-wider text-slate-500 sm:inline">
                        {origem} → {dest}
                     </span>
                  )}
               </DialogTitle>
            </DialogHeader>

            <DialogBody className="p-3 md:p-4">
               <form
                  id={formId}
                  noValidate
                  onSubmit={handleSave}
                  className="space-y-2.5 md:space-y-4 [&_label]:text-slate-500"
               >
                  {/* Cartão de rota: o trecho de voo como protagonista */}
                  <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
                     <div className="grid md:grid-cols-[1fr_auto_1fr]">
                        {/* Decolagem */}
                        <div className="px-3 py-2.5 md:p-4">
                           <div className="mb-1.5 flex items-center gap-2 md:mb-3">
                              <span className="h-2 w-2 rounded-full bg-sky-500" />
                              <h4 className={sectionTitleClass}>Decolagem</h4>
                           </div>
                           <div className={gradeRota}>
                              <Field
                                 id="origem"
                                 label="Origem"
                                 required
                                 className="gap-1"
                                 error={obrigatorio("origem")}
                              >
                                 <Input
                                    ref={origemRef}
                                    type="text"
                                    value={formData.origem || ""}
                                    onChange={(e) => {
                                       const value = soIcao(e.target.value);
                                       setFormData((prev) => ({
                                          ...prev,
                                          origem: value,
                                       }));
                                    }}
                                    onBlur={() => markTouched("origem")}
                                    placeholder="SBGL"
                                    maxLength={4}
                                    className={cn(
                                       icaoClass,
                                       "focus:border-sky-500 focus:ring-sky-500"
                                    )}
                                 />
                              </Field>
                              <DateTimeField
                                 idPrefix="dt_dep"
                                 date={dataDecolagem}
                                 time={horaDecolagem}
                                 focusClass="focus:border-sky-500 focus:ring-sky-500"
                                 dateMissing={!!obrigatorio("dt_dep")}
                                 onChange={(date, time) => {
                                    updateDateTime("dt_dep", date, time);
                                    // Mudou só a hora e passou do pouso
                                    const pouso = toIsoDatetime(
                                       dataPouso,
                                       horaPouso
                                    );
                                    const dep = toIsoDatetime(date, time);
                                    if (
                                       date === dataDecolagem &&
                                       time !== horaDecolagem &&
                                       pouso &&
                                       dep >= pouso
                                    )
                                       setFormData((prev) => ({
                                          ...prev,
                                          dt_arr: addMinutesToIsoDatetime(
                                             dep,
                                             5
                                          ),
                                       }));
                                 }}
                                 onDateBlur={(date) => {
                                    markTouched("dt_dep");
                                    // Data apagada: o pouso espera a próxima
                                    if (!date) return;
                                    // Pouso informado antes da decolagem
                                    if (!base.data)
                                       setBase({ ...base, data: date });
                                    if (ajustada !== formData)
                                       setFormData((prev) => ({
                                          ...prev,
                                          dt_arr: ajustada.dt_arr,
                                       }));
                                 }}
                              />
                           </div>
                        </div>

                        {/* Conector: tempo de voo do trecho */}
                        <div className="flex items-center justify-center border-y border-dashed border-slate-200 bg-slate-50/60 px-6 py-1.5 md:border-y-0 md:bg-transparent md:px-3 md:py-0">
                           <div className="flex items-center gap-3 md:flex-col md:gap-1">
                              <div className="flex items-center gap-1.5">
                                 <span className="hidden w-6 border-t border-dashed border-slate-300 md:block" />
                                 <HiPaperAirplane
                                    aria-hidden
                                    className="h-4 w-4 rotate-90 text-amber-500 md:rotate-0"
                                 />
                                 <span className="hidden w-6 border-t border-dashed border-slate-300 md:block" />
                              </div>
                              <span className="font-mono text-xl font-bold tracking-tight text-slate-900 tabular-nums">
                                 {tempoVoo}
                              </span>
                              <span className="text-[10px] font-medium tracking-widest text-slate-400 uppercase">
                                 Tempo de voo
                              </span>
                           </div>
                        </div>

                        {/* Pouso */}
                        <div className="px-3 py-2.5 md:p-4">
                           <div className="mb-1.5 flex items-center gap-2 md:mb-3">
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              <h4 className={sectionTitleClass}>Pouso</h4>
                           </div>
                           <div className={gradeRota}>
                              <Field
                                 id="dest"
                                 label="Destino"
                                 required
                                 className="gap-1"
                                 error={obrigatorio("dest")}
                              >
                                 <Input
                                    type="text"
                                    value={formData.dest || ""}
                                    onChange={(e) => {
                                       const value = soIcao(e.target.value);
                                       setFormData((prev) => ({
                                          ...prev,
                                          dest: value,
                                       }));
                                    }}
                                    onBlur={() => markTouched("dest")}
                                    placeholder="SBBR"
                                    maxLength={4}
                                    className={cn(
                                       icaoClass,
                                       "focus:border-emerald-500 focus:ring-emerald-500"
                                    )}
                                 />
                              </Field>
                              <DateTimeField
                                 idPrefix="dt_arr"
                                 date={extractDate(ajustada.dt_arr || "")}
                                 time={horaPouso}
                                 minDate={dataDecolagem}
                                 focusClass="focus:border-emerald-500 focus:ring-emerald-500"
                                 dateMissing={!!obrigatorio("dt_arr")}
                                 onChange={(date, time) => {
                                    if (date) markTyped("dt_arr");
                                    updateDateTime("dt_arr", date, time);
                                 }}
                                 onDateBlur={() => markTouched("dt_arr")}
                              />
                           </div>
                        </div>
                     </div>

                     {/* Faixa de sugestão de rota: integrada ao cartão, sem saltos de layout */}
                     {showSuggestionStrip && (
                        <RouteSuggestionStrip
                           isLoading={isLoadingRoute}
                           suggestionType={suggestionType}
                           suggestion={routeSuggestion}
                        />
                     )}
                  </div>

                  {/* Erros de validação de data/hora */}
                  {(erroDataHora || erroTempoVooEtapa) && (
                     <div className="space-y-1 rounded border border-red-200 bg-red-50 px-3 py-2">
                        {erroDataHora && (
                           <p className="text-xs text-red-600">
                              {erroDataHora}
                           </p>
                        )}
                        {erroTempoVooEtapa && (
                           <p className="text-xs text-red-600">
                              {erroTempoVooEtapa}
                           </p>
                        )}
                     </div>
                  )}

                  {/* Cartão de planejamento: alternativa, combustível e esforço aéreo */}
                  <div className="rounded border border-slate-200 bg-white shadow-sm">
                     {/* Celular: alternativa (ICAO + T. voo) e combustível numa
                         linha só — a coluna do combustível é estreita e fixa, o
                         esforço aéreo desce. Divisórias por borda explícita
                         porque o divide-* não entende grade de 2 colunas */}
                     <div className="grid grid-cols-[minmax(0,1fr)_88px] md:grid-cols-5">
                        {/* Alternativa */}
                        <div className="px-3 py-2.5 md:col-span-2 md:p-3.5">
                           <div className="mb-1.5 flex items-center gap-2 md:mb-3">
                              <span className="h-2 w-2 rounded-full bg-slate-300" />
                              <h4 className={sectionTitleClass}>Alternativa</h4>
                           </div>
                           <div className="grid grid-cols-2 items-start gap-2 md:gap-3">
                              <Field
                                 id="alternativa"
                                 label="ICAO"
                                 required
                                 className="gap-1"
                                 error={obrigatorio("alternativa")}
                              >
                                 <Input
                                    type="text"
                                    value={formData.alternativa || ""}
                                    onChange={(e) => {
                                       const value = soIcao(e.target.value);
                                       markTyped("alternativa");
                                       setFormData((prev) => ({
                                          ...prev,
                                          alternativa: value,
                                       }));
                                    }}
                                    onBlur={() => markTouched("alternativa")}
                                    placeholder="SBSP"
                                    maxLength={4}
                                    className="h-[34px] text-center font-mono uppercase placeholder:text-slate-300 aria-invalid:placeholder:text-red-300"
                                 />
                              </Field>
                              <Field
                                 id="tvoo_alt"
                                 label="T. Voo"
                                 required
                                 className="gap-1"
                                 error={
                                    obrigatorio("tvoo_alt") ??
                                    (erroTempoVooAlternativa
                                       ? { message: erroTempoVooAlternativa }
                                       : undefined)
                                 }
                              >
                                 <Input
                                    type="time"
                                    value={tempoVooAlternativa}
                                    onChange={(e) => {
                                       const rounded = roundTimeToFiveMinutes(
                                          e.target.value
                                       );
                                       const [hours, minutes] = rounded
                                          .split(":")
                                          .map(Number);
                                       const totalMinutes =
                                          (hours || 0) * 60 + (minutes || 0);
                                       markTyped("tvoo_alt");
                                       setFormData((prev) => ({
                                          ...prev,
                                          tvoo_alt: totalMinutes,
                                       }));
                                    }}
                                    onBlur={() => markTouched("tvoo_alt")}
                                    step="300"
                                    className="h-[34px] max-sm:pr-1 max-sm:pl-1.5"
                                 />
                              </Field>
                           </div>
                        </div>

                        {/* Combustível */}
                        <div className="border-l border-slate-100 px-3 py-2.5 md:col-span-1 md:p-3.5">
                           <div className="mb-1.5 flex items-center gap-2 md:mb-3">
                              <span className="h-2 w-2 rounded-full bg-slate-300" />
                              {/* "COMBUSTÍVEL" não cabe na coluna estreita do
                                  celular; o nome completo volta no md, junto com a grade de 5 */}
                              <h4 className={sectionTitleClass}>
                                 <span className="md:hidden">Comb.</span>
                                 <span className="hidden md:inline">
                                    Combustível
                                 </span>
                              </h4>
                           </div>
                           <Field
                              id="qtd_comb"
                              label={
                                 <>
                                    <span className="md:hidden">Ton.</span>
                                    <span className="hidden md:inline">
                                       Toneladas
                                    </span>
                                 </>
                              }
                              required
                              className="gap-1"
                              error={obrigatorio("qtd_comb")}
                           >
                              <Input
                                 type="number"
                                 min="1"
                                 max="30"
                                 value={formData.qtd_comb || ""}
                                 onChange={(e) => {
                                    const value = e.target.value.replace(
                                       /[^0-9]/g,
                                       ""
                                    );
                                    if (
                                       value === "" ||
                                       parseInt(value, 10) > 0
                                    ) {
                                       markTyped("qtd_comb");
                                       setFormData((prev) => ({
                                          ...prev,
                                          qtd_comb: value
                                             ? parseInt(value, 10)
                                             : 0,
                                       }));
                                    }
                                 }}
                                 onBlur={() => markTouched("qtd_comb")}
                                 placeholder="15"
                                 className="h-[34px] text-center font-mono placeholder:text-slate-300 aria-invalid:placeholder:text-red-300"
                              />
                           </Field>
                        </div>

                        {/* Esforço Aéreo */}
                        <div className="col-span-2 border-t border-slate-100 px-3 py-2.5 md:col-span-2 md:border-t-0 md:border-l md:p-3.5">
                           <div className="mb-1.5 flex items-center gap-2 md:mb-3">
                              <span className="h-2 w-2 rounded-full bg-slate-300" />
                              <h4 className={sectionTitleClass}>
                                 Esforço Aéreo
                              </h4>
                           </div>
                           <Field
                              id="esf_aer"
                              label="Descrição"
                              required
                              className="gap-1"
                              error={obrigatorio("esf_aer")}
                           >
                              <Input
                                 type="text"
                                 value={formData.esf_aer || ""}
                                 onChange={(e) =>
                                    setFormData((prev) => ({
                                       ...prev,
                                       esf_aer: e.target.value.toUpperCase(),
                                    }))
                                 }
                                 onBlur={() => {
                                    setFormData((prev) => ({
                                       ...prev,
                                       esf_aer: normalizeEtapaEsforcoAereo(
                                          prev.esf_aer
                                       ),
                                    }));
                                    markTouched("esf_aer");
                                 }}
                                 placeholder="ESFORÇO ALOCADO"
                                 className="h-[34px] uppercase placeholder:text-slate-300 aria-invalid:placeholder:text-red-300"
                              />
                           </Field>
                        </div>
                     </div>
                  </div>
               </form>
            </DialogBody>

            <DialogFooter className="flex-wrap items-center justify-between px-4 max-md:*:flex-none">
               <Button variant="outline" size="sm" onClick={fechar}>
                  Cancelar
               </Button>
               {hasRequiredFieldErrors ? (
                  // abaixo de sm ocupa a linha: ao lado dos botões sobrava "8 …"
                  <p
                     title={camposObrigatorios.join(", ")}
                     className="truncate text-xs text-slate-400 max-sm:order-first max-sm:w-full sm:min-w-0 sm:flex-1 sm:text-center"
                  >
                     <span className="font-medium text-amber-600">
                        {camposObrigatorios.length}{" "}
                        {camposObrigatorios.length === 1
                           ? "pendente"
                           : "pendentes"}
                        :
                     </span>{" "}
                     {camposObrigatorios.join(", ")}
                  </p>
               ) : hasValidationErrors ? (
                  <p className="truncate text-xs text-red-500 max-sm:order-first max-sm:w-full sm:min-w-0 sm:flex-1 sm:text-center">
                     Corrija os erros de data/hora para salvar
                  </p>
               ) : (
                  // Só confirmação: no celular sai para não apertar os botões
                  !semAlteracao && (
                     <p className="hidden min-w-0 items-center gap-1.5 text-xs font-medium text-emerald-600 sm:flex">
                        <HiCheckCircle
                           aria-hidden
                           className="h-4 w-4 shrink-0"
                        />
                        Etapa pronta para salvar
                     </p>
                  )
               )}
               <Button
                  type="submit"
                  form={formId}
                  size="sm"
                  disabled={cannotSave || semAlteracao}
                  title={
                     semAlteracao ? "Nenhuma alteração para salvar" : undefined
                  }
               >
                  {isEditing ? "Salvar" : "Adicionar etapa"}
               </Button>
            </DialogFooter>

            <ConfirmModal
               show={descartando}
               title="Descartar alterações?"
               description={
                  isEditing
                     ? "O que você mudou será perdido."
                     : "O que você preencheu será perdido."
               }
               onClose={() => setDescartando(false)}
               onConfirm={onClose}
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
            />
         </DialogContent>
      </Dialog>
   );
}
