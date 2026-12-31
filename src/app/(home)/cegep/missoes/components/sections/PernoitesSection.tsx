import { useMemo, useState } from "react";
import { HiPlus } from "react-icons/hi";
import { Alert } from "@/components/ui/alert";
import { Pernoite } from "services/routes/cegep/missoes";
import { MissionPernoite } from "../../registros/components/missionDetail/pernoite/missionPernoite";
import { FormPernoite } from "../../registros/components/missionDetail/pernoite/formPernoite";
import { SectionWrapper } from "../../../components/SectionWrapper";
import { erroMeiaDiaria, type RegraMeiaDiaria } from "../../meiaDiariaMesmoDia";
import { coresPorCidade } from "../../coresPernoites";
import { classificarDias, motivoSemFaixa } from "../../periodoPernoites";
import { PeriodoPernoitesBar } from "./PeriodoPernoitesBar";

interface PernoitesSectionProps {
   sortedPnts: Pernoite[];
   pnts: Pernoite[];
   setPnts: React.Dispatch<React.SetStateAction<Pernoite[]>>;
   afast: string;
   regres: string;
   editMode: boolean;
   regraMeiaDiaria: RegraMeiaDiaria;
   /** Internacional dispensa o encadeamento; a faixa trata lacuna como neutra. */
   internacional: boolean;
   /** Há militar em diária ou comissionado: para eles o regresso só paga com
    *  meia diária. */
   comDiaria: boolean;
}

export function PernoitesSection({
   sortedPnts,
   pnts,
   setPnts,
   afast,
   regres,
   editMode,
   regraMeiaDiaria,
   internacional,
   comDiaria,
}: PernoitesSectionProps) {
   const [formPnt, setFormPnt] = useState(false);
   // Faixa e lista se destacam juntas (hover, foco ou dia fixado).
   const [destaque, setDestaque] = useState<Pernoite[]>([]);
   const [diaFixado, setDiaFixado] = useState<string | null>(null);

   // A lista vira legenda da faixa, com as mesmas cores.
   const cores = useMemo(() => coresPorCidade(pnts), [pnts]);
   const motivo = motivoSemFaixa(afast, regres);
   const dias = useMemo(
      () =>
         motivo
            ? []
            : classificarDias(pnts, afast, regres, cores, { internacional }),
      [motivo, pnts, afast, regres, cores, internacional]
   );
   const pernoitesFixados =
      dias.find((d) => d.iso === diaFixado)?.pernoites ?? [];
   const soltar = () => setDestaque(pernoitesFixados);
   // Só orienta quem está editando: o histórico continua legível sem alarme.
   const erroMeia = editMode ? erroMeiaDiaria(regraMeiaDiaria) : null;
   const noRegresso = pnts.filter((p) => p.data_fim === regres.split("T")[0]);
   const regressoSemMeia =
      editMode &&
      !erroMeia &&
      !internacional &&
      comDiaria &&
      noRegresso.length > 0 &&
      !noRegresso.some((p) => p.meia_diaria);

   return (
      <SectionWrapper
         title="Pernoites"
         action={
            editMode && (
               <button
                  id="missao-pernoites"
                  type="button"
                  onClick={() => setFormPnt(true)}
                  className="group text-primary-600 hover:text-primary-700 flex min-h-[24px] items-center gap-1.5 text-xs font-semibold transition-all"
               >
                  <HiPlus className="h-4 w-4 transition-transform group-hover:scale-110" />
                  Adicionar
               </button>
            )
         }
      >
         <div className="space-y-2">
            <PeriodoPernoitesBar
               afast={afast}
               regres={regres}
               dias={dias}
               motivoSemFaixa={motivo}
               internacional={internacional}
               destaque={destaque}
               onDestacar={setDestaque}
               diaFixado={diaFixado}
               setDiaFixado={setDiaFixado}
            />

            {pnts.length === 0 && (
               <div className="flex items-center justify-center rounded border border-slate-200 bg-white px-4 py-8">
                  <p className="text-xs text-slate-500 italic">
                     Nenhum pernoite adicionado
                  </p>
               </div>
            )}

            {/* Um só onMouseLeave no contêiner: cruzar o vão entre itens
                não apaga e reacende o destaque. */}
            <div className="space-y-2" onMouseLeave={soltar}>
               {sortedPnts.map((pnt) => (
                  <MissionPernoite
                     key={pnt.id ?? `${pnt.data_ini}-${pnt.cidade_id}`}
                     pnt={pnt}
                     cor={cores.get(pnt.cidade_id)}
                     destacado={destaque.includes(pnt)}
                     onDestacar={setDestaque}
                     edit={editMode}
                     afast={afast}
                     regres={regres}
                     pnts={pnts}
                     setPnts={setPnts}
                     regraMeiaDiaria={regraMeiaDiaria}
                  />
               ))}
            </div>

            {erroMeia && (
               <div id="missao-meia-diaria-erro">
                  <Alert tone="danger">{erroMeia}</Alert>
               </div>
            )}
            {regressoSemMeia && (
               <Alert tone="info">
                  O último pernoite termina no regresso, sem meia diária.
                  Confira se está certo.
               </Alert>
            )}
         </div>

         <FormPernoite
            afast={afast}
            regres={regres}
            showFormPnt={formPnt}
            setShowFormPnt={setFormPnt}
            pnts={pnts}
            setPnts={setPnts}
            regraMeiaDiaria={regraMeiaDiaria}
         />
      </SectionWrapper>
   );
}
