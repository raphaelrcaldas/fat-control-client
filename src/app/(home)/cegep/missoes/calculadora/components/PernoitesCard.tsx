"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import {
   Checkbox,
   HelperText,
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeadCell,
   TableRow,
   TextInput,
   Tooltip,
} from "flowbite-react";
import { HiInformationCircle, HiLink, HiPlus, HiX } from "react-icons/hi";
import { CampoCidade } from "@/components/location/CampoCidade";
import {
   cidadePernoiteKeys,
   getCidadesPernoite,
   Pernoite,
} from "services/routes/cegep/missoes";
import { PernoiteRow } from "../hooks/useSimulacao";
import {
   MSG_MEIA_GRATIFICACAO,
   MSG_MEIA_OBRIGATORIA,
   meiaDiariaExigida,
   type RegraMeiaDiaria,
} from "../../meiaDiariaMesmoDia";

const AJUDA_MEIA_ID = "sim-meia-ajuda";

interface PernoitesCardProps {
   pnts: PernoiteRow[];
   setPnts: React.Dispatch<React.SetStateAction<PernoiteRow[]>>;
   /** Índices com conflito de data (fim<início ou sobreposição), do hook. */
   invalidIdx: Set<number>;
   /** Meia diária obrigatória numa única data com `c/d` (ver o hook). */
   regraMeiaDiaria: RegraMeiaDiaria;
}

// Pernoites são uma cadeia sequencial: o início de cada perna é o fim da
// anterior (derivado, não editável) — só o 1º tem início livre. Isso mantém
// a ordem automaticamente e evita sobreposição por construção.
function encadear(list: PernoiteRow[]): PernoiteRow[] {
   return list.map((p, i) =>
      i === 0 ? p : { ...p, data_ini: list[i - 1].data_fim }
   );
}

// Falta cidade ou alguma das datas para o pernoite entrar no cálculo.
function pernoiteIncompleto(p: Pernoite): boolean {
   return p.cidade_id === 0 || !p.data_ini || !p.data_fim;
}

export function PernoitesCard({
   pnts,
   setPnts,
   invalidIdx,
   regraMeiaDiaria,
}: PernoitesCardProps) {
   const temIncompleto = pnts.some(pernoiteIncompleto);
   const meiaPendente = regraMeiaDiaria === "sem_meia";
   const ajudaMeia = meiaDiariaExigida(regraMeiaDiaria)
      ? MSG_MEIA_OBRIGATORIA
      : regraMeiaDiaria === "somente_g"
        ? MSG_MEIA_GRATIFICACAO
        : null;
   const meiaA11y = {
      describedBy: ajudaMeia ? AJUDA_MEIA_ID : undefined,
      invalid: meiaPendente,
   };
   function addRow() {
      setPnts((prev) => {
         const anterior = prev[prev.length - 1];
         return [
            ...prev,
            {
               _key: crypto.randomUUID(),
               // Início herda o fim do pernoite anterior (não controlável).
               data_ini: anterior?.data_fim ?? "",
               data_fim: "",
               cidade_id: 0,
               cidade: undefined,
               meia_diaria: false,
               acrec_desloc: false,
               obs: "",
            },
         ];
      });
   }

   function updateRow(index: number, patch: Partial<Pernoite>) {
      setPnts((prev) =>
         encadear(prev.map((p, i) => (i === index ? { ...p, ...patch } : p)))
      );
   }

   function removeRow(index: number) {
      setPnts((prev) => encadear(prev.filter((_, i) => i !== index)));
   }

   // `@container`: tabela ou mini-cards pela largura do PRÓPRIO card, não da
   // tela — a coluna do formulário vai de ~450px a ~900px conforme a tela, a
   // sidebar e o layout de duas colunas, e o input de data muda de largura
   // entre navegadores (~111px no Chromium Linux, ~139px no Windows). Abaixo
   // do limiar a tabela transbordava com scroll horizontal.
   return (
      <div className="@container rounded border border-slate-200 bg-white p-3.5 shadow-sm">
         <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
               Pernoites
            </p>
            <button
               type="button"
               onClick={addRow}
               className="group text-primary-600 hover:text-primary-700 flex min-h-[24px] items-center gap-1.5 text-xs font-semibold transition-all"
            >
               <HiPlus className="h-4 w-4 transition-transform group-hover:scale-110" />
               adicionar
            </button>
         </div>

         {/* Card largo: tabela densa. */}
         {pnts.length > 0 && (
            <div className="hidden @min-[660px]:block">
               <Table>
                  <TableHead>
                     <TableRow>
                        <TableHeadCell className="px-2 py-1.5">
                           <span className="flex items-center gap-1">
                              Início
                              <Tooltip content="Só o 1º início é livre — os demais herdam o fim do pernoite anterior">
                                 <HiInformationCircle className="h-3.5 w-3.5 text-slate-400" />
                              </Tooltip>
                           </span>
                        </TableHeadCell>
                        <TableHeadCell className="px-2 py-1.5">
                           Fim
                        </TableHeadCell>
                        <TableHeadCell className="px-2 py-1.5">
                           Cidade
                        </TableHeadCell>
                        <TableHeadCell className="px-2 py-1.5 text-center whitespace-nowrap">
                           ½ diária
                        </TableHeadCell>
                        <TableHeadCell
                           className="px-2 py-1.5 text-center whitespace-nowrap"
                           title="Acréscimo de deslocamento"
                        >
                           Acrésc.
                        </TableHeadCell>
                        <TableHeadCell className="px-2 py-1.5">
                           <span className="sr-only">Ações</span>
                        </TableHeadCell>
                     </TableRow>
                  </TableHead>
                  <TableBody>
                     {pnts.map((pnt, idx) => {
                        const isInvalid = invalidIdx.has(idx);
                        return (
                           <TableRow key={pnt._key} className="bg-white">
                              <TableCell className="px-2 py-1.5">
                                 <DataIniInput
                                    idx={idx}
                                    value={pnt.data_ini}
                                    isInvalid={isInvalid}
                                    onChange={(data_ini) =>
                                       updateRow(idx, { data_ini })
                                    }
                                 />
                              </TableCell>
                              <TableCell className="px-2 py-1.5">
                                 <DataFimInput
                                    value={pnt.data_fim}
                                    minDate={pnt.data_ini}
                                    isInvalid={isInvalid}
                                    onChange={(data_fim) =>
                                       updateRow(idx, { data_fim })
                                    }
                                 />
                              </TableCell>
                              <TableCell className="px-2 py-1.5">
                                 <CampoCidade
                                    aria-label="Cidade"
                                    value={pnt.cidade ?? null}
                                    onChange={(c) =>
                                       updateRow(idx, {
                                          cidade_id: c.codigo,
                                          cidade: c,
                                       })
                                    }
                                    fetcher={getCidadesPernoite}
                                    queryKey={cidadePernoiteKeys.search}
                                    allowEmpty
                                    className="min-w-48"
                                 />
                              </TableCell>
                              <TableCell className="px-2 py-1.5 text-center">
                                 <div className="flex justify-center">
                                    <ToggleCheckbox
                                       color="yellow"
                                       checked={pnt.meia_diaria}
                                       onChange={(meia_diaria) =>
                                          updateRow(idx, { meia_diaria })
                                       }
                                       ariaLabel="Meia diária"
                                       {...meiaA11y}
                                    />
                                 </div>
                              </TableCell>
                              <TableCell className="px-2 py-1.5 text-center">
                                 <div className="flex justify-center">
                                    <ToggleCheckbox
                                       color="green"
                                       checked={pnt.acrec_desloc}
                                       onChange={(acrec_desloc) =>
                                          updateRow(idx, { acrec_desloc })
                                       }
                                       ariaLabel="Acréscimo deslocamento"
                                    />
                                 </div>
                              </TableCell>
                              <TableCell className="px-2 py-1.5 text-center">
                                 <RemoveButton onClick={() => removeRow(idx)} />
                              </TableCell>
                           </TableRow>
                        );
                     })}
                  </TableBody>
               </Table>
            </div>
         )}

         {/* Card estreito (celular ou coluna apertada): cada pernoite vira um
             mini-card empilhado, sem scroll horizontal escondido. */}
         {pnts.length > 0 && (
            <ul className="space-y-3 @min-[660px]:hidden">
               {pnts.map((pnt, idx) => {
                  const isInvalid = invalidIdx.has(idx);
                  return (
                     <li
                        key={pnt._key}
                        className="rounded border border-slate-200 bg-slate-50/60 p-3"
                     >
                        <div className="mb-2 flex items-center justify-between">
                           <span className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                              Pernoite {idx + 1}
                           </span>
                           <RemoveButton onClick={() => removeRow(idx)} />
                        </div>

                        <div className="space-y-2">
                           <div>
                              <span className="mb-1 block text-xs font-medium text-slate-600">
                                 Cidade
                              </span>
                              <CampoCidade
                                 aria-label="Cidade"
                                 value={pnt.cidade ?? null}
                                 onChange={(c) =>
                                    updateRow(idx, {
                                       cidade_id: c.codigo,
                                       cidade: c,
                                    })
                                 }
                                 fetcher={getCidadesPernoite}
                                 queryKey={cidadePernoiteKeys.search}
                                 allowEmpty
                              />
                           </div>

                           <div className="grid grid-cols-2 gap-2">
                              <div>
                                 <span className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-600">
                                    Início
                                    {idx > 0 && (
                                       <HiLink className="h-3 w-3 text-slate-400" />
                                    )}
                                 </span>
                                 <DataIniInput
                                    idx={idx}
                                    value={pnt.data_ini}
                                    isInvalid={isInvalid}
                                    onChange={(data_ini) =>
                                       updateRow(idx, { data_ini })
                                    }
                                 />
                              </div>
                              <div>
                                 <span className="mb-1 block text-xs font-medium text-slate-600">
                                    Fim
                                 </span>
                                 <DataFimInput
                                    value={pnt.data_fim}
                                    minDate={pnt.data_ini}
                                    isInvalid={isInvalid}
                                    onChange={(data_fim) =>
                                       updateRow(idx, { data_fim })
                                    }
                                 />
                              </div>
                           </div>

                           <ToggleRow
                              label="½ diária"
                              color="yellow"
                              checked={pnt.meia_diaria}
                              onChange={(meia_diaria) =>
                                 updateRow(idx, { meia_diaria })
                              }
                              {...meiaA11y}
                           />
                           <ToggleRow
                              label="Acréscimo de deslocamento"
                              color="green"
                              checked={pnt.acrec_desloc}
                              onChange={(acrec_desloc) =>
                                 updateRow(idx, { acrec_desloc })
                              }
                           />
                        </div>
                     </li>
                  );
               })}
            </ul>
         )}

         {ajudaMeia && (
            <HelperText
               id={AJUDA_MEIA_ID}
               color={meiaPendente ? "failure" : "gray"}
               className="mt-2 text-xs"
            >
               {ajudaMeia}
            </HelperText>
         )}

         {invalidIdx.size > 0 && (
            <p className="mt-2 text-xs text-red-600">
               Há pernoites com data de fim anterior ao início ou sobrepostos —
               ajuste antes de calcular.
            </p>
         )}

         {temIncompleto && invalidIdx.size === 0 && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700">
               <HiInformationCircle className="h-4 w-4 shrink-0" />
               Preencha a cidade e as duas datas de cada pernoite para calcular.
            </p>
         )}

         {pnts.length === 0 && (
            <p className="text-xs text-slate-500">
               Adicione ao menos um pernoite para calcular.
            </p>
         )}
      </div>
   );
}

// Início do pernoite: só o 1º é livre; os demais herdam o fim do anterior
// (bloqueado, com ícone de elo). Compartilhado entre tabela e mini-card.
function DataIniInput({
   idx,
   value,
   isInvalid,
   onChange,
}: {
   idx: number;
   value: string;
   isInvalid: boolean;
   onChange: (value: string) => void;
}) {
   return (
      <TextInput
         sizing="sm"
         theme={CAMPO_COMPACTO}
         type="date"
         value={value}
         disabled={idx > 0}
         icon={idx > 0 ? HiLink : undefined}
         title={
            idx > 0 ? "Início herdado do fim do pernoite anterior" : undefined
         }
         color={isInvalid ? "failure" : "gray"}
         aria-label={idx === 0 ? "Início do pernoite" : undefined}
         onChange={(e) => onChange(e.target.value)}
      />
   );
}

// Fim do pernoite — barreira: nunca antes do início.
function DataFimInput({
   value,
   minDate,
   isInvalid,
   onChange,
}: {
   value: string;
   minDate: string;
   isInvalid: boolean;
   onChange: (value: string) => void;
}) {
   return (
      <TextInput
         sizing="sm"
         theme={CAMPO_COMPACTO}
         type="date"
         value={value}
         min={minDate || undefined}
         color={isInvalid ? "failure" : "gray"}
         aria-label="Fim do pernoite"
         onChange={(e) => onChange(e.target.value)}
      />
   );
}

// Checkbox nu, usado na tabela densa.
function ToggleCheckbox({
   color,
   checked,
   onChange,
   ariaLabel,
   describedBy,
   invalid,
}: {
   color: "yellow" | "green";
   checked: boolean;
   onChange: (checked: boolean) => void;
   ariaLabel: string;
   describedBy?: string;
   invalid?: boolean;
}) {
   return (
      <label className="inline-flex cursor-pointer items-center justify-center">
         <Checkbox
            color={color}
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            aria-label={ariaLabel}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
         />
      </label>
   );
}

// Toggle rotulado do mini-card: a linha inteira é o alvo de toque.
function ToggleRow({
   label,
   color,
   checked,
   onChange,
   describedBy,
   invalid,
}: {
   label: string;
   color: "yellow" | "green";
   checked: boolean;
   onChange: (checked: boolean) => void;
   describedBy?: string;
   invalid?: boolean;
}) {
   return (
      <label className="flex cursor-pointer items-center justify-between gap-2">
         <span className="text-xs text-slate-700">{label}</span>
         <Checkbox
            color={color}
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
         />
      </label>
   );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
   return (
      <button
         type="button"
         onClick={onClick}
         className="flex min-h-[24px] min-w-[24px] items-center justify-center rounded p-1 text-red-500 hover:bg-red-50"
         title="Remover pernoite"
         aria-label="Remover pernoite"
      >
         <HiX className="h-4 w-4" />
      </button>
   );
}
