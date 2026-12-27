"use client";

import { useEffect, useRef, useState } from "react";
import { FaPlus } from "react-icons/fa6";
import { TbMapPin } from "react-icons/tb";

import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { Tabs } from "@/components/ui/tabs";
import { useLocalidades, useMissoesGle } from "@/hooks/queries/useGle";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { GRUPO_A, type LocEsp } from "services/routes/cegep/gle";
import { contar } from "utils/plural";

import { exclusaoDeMissao, focarAba } from "./components/foco";
import { LocEspFormModal } from "./localidades/components/LocEspFormModal";
import { LocalidadesPage, SEM_FILTRO } from "./localidades/LocalidadesPage";
import { MissoesPage } from "./missoes/MissoesPage";
import { PesquisaPage } from "./pesquisa/PesquisaPage";
import { usePesquisa } from "./pesquisa/usePesquisa";

const ABAS = ["pesquisa", "missoes", "localidades"] as const;
type Aba = (typeof ABAS)[number];

export default function GlePage() {
   const { searchParams, setParams } = useSearchParamsUpdater();
   const daUrl = ABAS.find((a) => a === searchParams.get("tab")) ?? "pesquisa";
   // `push`: trocar de aba é navegação, desfeita pelo voltar.
   const [aba, setAba] = useEscolhaDaUrl<Aba>(daUrl, (valor) =>
      setParams(
         { tab: valor === "pesquisa" ? undefined : valor },
         { push: true }
      )
   );

   const localidades = useLocalidades();
   const pesquisa = usePesquisa(daUrl === "pesquisa", localidades.data);
   const missoes = useMissoesGle(daUrl === "missoes");
   // Aqui, e não na aba, para sobreviverem à troca de aba.
   const [filtroLoc, setFiltroLoc] = useState(SEM_FILTRO);
   const [aberta, setAberta] = useState<{ item: LocEsp | null } | null>(null);
   const origemRef = useRef<HTMLElement | null>(null);

   const abrirLocalidade = (item: LocEsp | null) => {
      origemRef.current = document.activeElement as HTMLElement;
      setAberta({ item });
   };

   useEffect(() => {
      if (!exclusaoDeMissao.feita) return;
      exclusaoDeMissao.feita = false;
      focarAba();
   }, []);

   const total = pesquisa.data?.total_missoes;
   const todas = localidades.data;
   const noGrupoA = todas?.filter((l) => l.grupo === GRUPO_A).length;
   const contagem = {
      pesquisa:
         total !== undefined &&
         !pesquisa.isPlaceholderData &&
         `${contar(total, ["missão", "missões"])} no período`,
      missoes:
         missoes.data && contar(missoes.data.length, ["missão", "missões"]),
      localidades:
         todas &&
         `${contar(todas.length, ["localidade", "localidades"])} · ${noGrupoA} no grupo A, ${todas.length - noGrupoA} no B`,
   }[aba];

   return (
      <div className="space-y-2">
         <PageHeader icon={TbMapPin} section="Gestão CEGEP" title="GLE">
            {contagem && (
               <span className="text-xs text-slate-600 max-sm:hidden">
                  {contagem}
               </span>
            )}
            <PermBased resource="cegep.gle" requiredPerm="create">
               {aba === "missoes" && (
                  <HeaderAction
                     icon={FaPlus}
                     label="Nova missão"
                     href="/cegep/gle/missoes/nova"
                  />
               )}
               {aba === "localidades" && (
                  <HeaderAction
                     icon={FaPlus}
                     label="Nova localidade"
                     onClick={() => abrirLocalidade(null)}
                  />
               )}
            </PermBased>
         </PageHeader>

         <Tabs<Aba>
            label="Seções da GLE"
            value={aba}
            onChange={setAba}
            tabs={[
               {
                  key: "pesquisa",
                  label: "Pesquisa",
                  content: (
                     <PesquisaPage
                        pesquisa={pesquisa}
                        localidades={localidades}
                        onIrParaLocalidades={() => setAba("localidades")}
                     />
                  ),
               },
               {
                  key: "missoes",
                  label: "Missões",
                  content: <MissoesPage consulta={missoes} />,
               },
               {
                  key: "localidades",
                  label: "Localidades",
                  content: (
                     <LocalidadesPage
                        consulta={localidades}
                        filtro={filtroLoc}
                        onFiltrar={setFiltroLoc}
                        onAbrir={abrirLocalidade}
                     />
                  ),
               },
            ]}
         />

         {aberta && (
            <LocEspFormModal
               localidade={aberta.item}
               onClose={() => setAberta(null)}
               // Excluída (ou fora do filtro), a linha que abriu a janela some;
               // só depois de a lista se redesenhar dá para saber.
               finalFocus={() => {
                  const origem = origemRef.current;
                  setTimeout(() => {
                     if (origem?.isConnected && origem !== document.body) {
                        origem.focus({ preventScroll: true });
                     } else focarAba();
                  });
                  return false;
               }}
            />
         )}
      </div>
   );
}
