"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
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

const COR_MEIA =
   "data-[checked]:border-yellow-400 data-[checked]:bg-yellow-400";
const COR_ACRESCIMO =
   "data-[checked]:border-green-600 data-[checked]:bg-green-600";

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
   // tela (a coluna muda com a janela, o menu e o layout de duas colunas). O
   // nome da cidade fica com o que sobra de ~451px: em 720px são ~269px, e
   // ~213px no Windows, onde cada campo de data é ~28px mais largo.
   return (
      <div className="@container rounded border border-slate-200 bg-white p-3 shadow-sm">
         <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
               Pernoites
            </p>
            <Button
               variant="ghost"
               size="xs"
               onClick={addRow}
               className="text-primary-600 hover:text-primary-700 -my-1 h-auto min-h-[24px] gap-1.5 px-2 font-semibold"
            >
               <HiPlus aria-hidden className="size-4" />
               adicionar
            </Button>
         </div>

         {pnts.length > 0 && (
            <div className="hidden @min-[720px]:block">
               <Table className="[--cell-px:--spacing(1.5)]">
                  <TableHeader>
                     <TableRow>
                        <TableHead>Início</TableHead>
                        <TableHead>Fim</TableHead>
                        <TableHead>Cidade</TableHead>
                        <TableHead className="text-center">½ diária</TableHead>
                        <TableHead
                           className="text-center"
                           title="Acréscimo de deslocamento"
                        >
                           Acrésc.
                        </TableHead>
                        <TableHead>
                           <span className="sr-only">Ações</span>
                        </TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {pnts.map((pnt, idx) => {
                        const isInvalid = invalidIdx.has(idx);
                        return (
                           <TableRow key={pnt._key}>
                              <TableCell>
                                 <DataIniInput
                                    idx={idx}
                                    value={pnt.data_ini}
                                    isInvalid={isInvalid}
                                    onChange={(data_ini) =>
                                       updateRow(idx, { data_ini })
                                    }
                                 />
                              </TableCell>
                              <TableCell>
                                 <DataFimInput
                                    idx={idx}
                                    value={pnt.data_fim}
                                    minDate={pnt.data_ini}
                                    isInvalid={isInvalid}
                                    onChange={(data_fim) =>
                                       updateRow(idx, { data_fim })
                                    }
                                 />
                              </TableCell>
                              <TableCell className="w-full">
                                 <CampoCidade
                                    aria-label={`Cidade do pernoite ${idx + 1}`}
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
                                    className="min-w-52"
                                 />
                              </TableCell>
                              <TableCell>
                                 <div className="flex justify-center">
                                    <Checkbox
                                       className={COR_MEIA}
                                       checked={pnt.meia_diaria}
                                       onCheckedChange={(meia_diaria) =>
                                          updateRow(idx, { meia_diaria })
                                       }
                                       aria-label={`Meia diária do pernoite ${idx + 1}`}
                                       aria-describedby={meiaA11y.describedBy}
                                       aria-invalid={
                                          meiaA11y.invalid || undefined
                                       }
                                    />
                                 </div>
                              </TableCell>
                              <TableCell>
                                 <div className="flex justify-center">
                                    <Checkbox
                                       className={COR_ACRESCIMO}
                                       checked={pnt.acrec_desloc}
                                       onCheckedChange={(acrec_desloc) =>
                                          updateRow(idx, { acrec_desloc })
                                       }
                                       aria-label={`Acréscimo de deslocamento do pernoite ${idx + 1}`}
                                    />
                                 </div>
                              </TableCell>
                              <TableCell>
                                 <RemoveButton
                                    numero={idx + 1}
                                    onClick={() => removeRow(idx)}
                                 />
                              </TableCell>
                           </TableRow>
                        );
                     })}
                  </TableBody>
               </Table>
               {pnts.length > 1 && (
                  <p className="mt-1.5 text-xs text-slate-500">
                     Só o 1º início é livre — os demais herdam o fim do pernoite
                     anterior.
                  </p>
               )}
            </div>
         )}

         {pnts.length > 0 && (
            <ul className="space-y-2 @min-[720px]:hidden">
               {pnts.map((pnt, idx) => {
                  const isInvalid = invalidIdx.has(idx);
                  return (
                     <li
                        key={pnt._key}
                        className="rounded border border-slate-200 bg-slate-50/60 p-2.5"
                     >
                        <div className="mb-2 flex items-center justify-between">
                           <span className="text-xs font-semibold text-slate-600">
                              Pernoite {idx + 1}
                           </span>
                           <RemoveButton
                              numero={idx + 1}
                              onClick={() => removeRow(idx)}
                           />
                        </div>

                        <div className="space-y-2">
                           <div>
                              <span className="mb-1 block text-xs font-medium text-slate-600">
                                 Cidade
                              </span>
                              <CampoCidade
                                 aria-label={`Cidade do pernoite ${idx + 1}`}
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
                                       <>
                                          <HiLink
                                             aria-hidden
                                             className="size-3 shrink-0 text-slate-400"
                                          />
                                          <span
                                             className="truncate font-normal text-slate-500"
                                             title="Início herdado do fim do pernoite anterior"
                                          >
                                             fim do anterior
                                          </span>
                                       </>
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
                                    idx={idx}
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
                              numero={idx + 1}
                              label="½ diária"
                              className={COR_MEIA}
                              checked={pnt.meia_diaria}
                              onChange={(meia_diaria) =>
                                 updateRow(idx, { meia_diaria })
                              }
                              {...meiaA11y}
                           />
                           <ToggleRow
                              numero={idx + 1}
                              label="Acréscimo de deslocamento"
                              className={COR_ACRESCIMO}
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
            <p
               id={AJUDA_MEIA_ID}
               className={cn(
                  "mt-2 text-xs",
                  meiaPendente ? "text-red-600" : "text-slate-500"
               )}
            >
               {ajudaMeia}
            </p>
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
      <Input
         type="date"
         value={value}
         disabled={idx > 0}
         icon={idx > 0 ? HiLink : undefined}
         title={
            idx > 0 ? "Início herdado do fim do pernoite anterior" : undefined
         }
         aria-invalid={isInvalid || undefined}
         aria-label={`Início do pernoite ${idx + 1}`}
         onChange={(e) => onChange(e.target.value)}
      />
   );
}

// Fim do pernoite — barreira: nunca antes do início.
function DataFimInput({
   idx,
   value,
   minDate,
   isInvalid,
   onChange,
}: {
   idx: number;
   value: string;
   minDate: string;
   isInvalid: boolean;
   onChange: (value: string) => void;
}) {
   return (
      <Input
         type="date"
         value={value}
         min={minDate || undefined}
         aria-invalid={isInvalid || undefined}
         aria-label={`Fim do pernoite ${idx + 1}`}
         onChange={(e) => onChange(e.target.value)}
      />
   );
}

// Toggle rotulado do mini-card: a linha inteira é o alvo de toque.
function ToggleRow({
   numero,
   label,
   className,
   checked,
   onChange,
   describedBy,
   invalid,
}: {
   numero: number;
   label: string;
   className: string;
   checked: boolean;
   onChange: (checked: boolean) => void;
   describedBy?: string;
   invalid?: boolean;
}) {
   return (
      <label className="flex min-h-[24px] cursor-pointer items-center justify-between gap-2">
         <span className="text-xs text-slate-700">{label}</span>
         <Checkbox
            className={className}
            checked={checked}
            onCheckedChange={onChange}
            // O texto visível abre o nome (comando de voz).
            aria-label={`${label} do pernoite ${numero}`}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
         />
      </label>
   );
}

function RemoveButton({
   numero,
   onClick,
}: {
   numero: number;
   onClick: () => void;
}) {
   return (
      <Button
         variant="ghost"
         size="icon"
         onClick={onClick}
         className="size-6 text-red-500 hover:bg-red-50 hover:text-red-600"
         title="Remover pernoite"
         aria-label={`Remover pernoite ${numero}`}
      >
         <HiX aria-hidden className="size-4" />
      </Button>
   );
}
