import { useMemo, useState } from "react";
import { HiPlus } from "react-icons/hi";
import { Pernoite } from "services/routes/cegep/missoes";
import { MissionPernoite } from "../../registros/components/missionDetail/pernoite/missionPernoite";
import { FormPernoite } from "../../registros/components/missionDetail/pernoite/formPernoite";
import { SectionWrapper } from "../../../components/SectionWrapper";
import type { RegraMeiaDiaria } from "../../meiaDiariaMesmoDia";
import type { Ajuste } from "../../encadeamentoPernoites";
import { coresPorCidade } from "../../coresPernoites";
import {
   classificarDias,
   lacunas,
   motivoSemFaixa,
} from "../../periodoPernoites";
import { PeriodoPernoitesBar } from "./PeriodoPernoitesBar";
import { AjustesPernoites } from "./AjustesPernoites";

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
   /** Ajustes pendentes dos pernoites, os mesmos que bloqueiam o envio. */
   ajustesPnts: Ajuste<Pernoite>[];
}

type DatasSugeridas = { data_ini: string; data_fim: string };

export function PernoitesSection({
   sortedPnts,
   pnts,
   setPnts,
   afast,
   regres,
   editMode,
   regraMeiaDiaria,
   internacional,
   ajustesPnts,
}: PernoitesSectionProps) {
   const [formPnt, setFormPnt] = useState(false);
   // Faixa, ajustes e lista se destacam juntos (hover, foco ou dia fixado).
   const [destaque, setDestaque] = useState<Pernoite[]>([]);
   const [diaFixado, setDiaFixado] = useState<string | null>(null);
   // Cada abertura remonta o formulário com as datas sugeridas.
   const [abertura, setAbertura] = useState<{
      n: number;
      datas?: DatasSugeridas;
   }>({ n: 0 });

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

   function abrirNovo(datas?: DatasSugeridas) {
      setAbertura((a) => ({ n: a.n + 1, datas }));
      setFormPnt(true);
   }

   // Missão nacional: o novo pernoite preenche a primeira lacuna (ou começa
   // no afastamento, sem faixa); período já coberto não sugere nada.
   function sugestao(): DatasSugeridas | undefined {
      if (internacional) return undefined;
      if (motivo)
         return afast
            ? { data_ini: afast.split("T")[0], data_fim: "" }
            : undefined;
      const primeira = lacunas(dias)[0];
      return primeira
         ? { data_ini: primeira.data_ini, data_fim: primeira.data_fim }
         : undefined;
   }

   function aplicar(ajuste: Ajuste<Pernoite>) {
      if (!ajuste.acao) return;
      setPnts(ajuste.acao.aplicar(pnts));
      setDestaque([]);
      setDiaFixado(null);
   }

   return (
      <SectionWrapper
         title="Pernoites"
         action={
            editMode && (
               <button
                  type="button"
                  onClick={() => abrirNovo(sugestao())}
                  className="group text-primary-600 hover:text-primary-700 flex min-h-[24px] items-center gap-1.5 text-sm font-semibold transition-all"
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
               temPernoites={pnts.length > 0}
               nAjustes={ajustesPnts.length}
               internacional={internacional}
               onPreencherLacuna={editMode ? abrirNovo : undefined}
               destaque={destaque}
               onDestacar={setDestaque}
               diaFixado={diaFixado}
               setDiaFixado={setDiaFixado}
            />

            <AjustesPernoites
               ajustes={ajustesPnts}
               onAplicar={editMode ? aplicar : undefined}
               onDestacar={setDestaque}
               onSoltar={soltar}
            />

            {pnts.length === 0 && motivo && (
               <div className="flex items-center justify-center rounded border border-slate-200 bg-white px-4 py-8">
                  <p className="text-sm text-slate-500 italic">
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
         </div>

         <FormPernoite
            key={abertura.n}
            sugestao={abertura.datas}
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
