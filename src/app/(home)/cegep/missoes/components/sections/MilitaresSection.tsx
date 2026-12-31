import { useState } from "react";
import { HiPlus } from "react-icons/hi";
import { PeriodoMissao, UserMission } from "services/routes/cegep/missoes";
import { Alert } from "@/components/ui/alert";
import { StaleNotice } from "@/components/ui/StaleNotice";
import type { usePostosMissao } from "@/hooks/queries/useMissoes";
import { MissionMilitar } from "../../registros/components/missionDetail/militar/missionMilitar";
import { AvisoPosto, temAviso } from "../AvisoPosto";
import { FormMilitar } from "../../registros/components/missionDetail/militar/formMilitar";
import { SectionWrapper } from "../../../components/SectionWrapper";

interface MilitaresSectionProps {
   mils: UserMission[];
   setMils: React.Dispatch<React.SetStateAction<UserMission[]>>;
   periodo: PeriodoMissao;
   consulta: ReturnType<typeof usePostosMissao>;
   editMode: boolean;
}

export function MilitaresSection({
   mils,
   setMils,
   periodo,
   consulta,
   editMode,
}: MilitaresSectionProps) {
   const [formMil, setFormMil] = useState(false);
   const { data: postos, isError, isFetching, refetch } = consulta;
   const postoDe = (id: number) =>
      editMode ? postos?.find((p) => p.user_id === id) : undefined;
   const comAviso = mils.flatMap((m) => {
      const posto = postoDe(m.user_id);
      return posto && temAviso(posto)
         ? [{ nome: m.user.nome_guerra, ...posto }]
         : [];
   });

   return (
      <SectionWrapper
         title="Militares"
         action={
            editMode && (
               <button
                  id="missao-militares"
                  type="button"
                  onClick={() => setFormMil(true)}
                  className="group text-primary-600 hover:text-primary-700 flex min-h-[24px] items-center gap-1.5 text-xs font-semibold transition-all"
               >
                  <HiPlus className="h-4 w-4 transition-transform group-hover:scale-110" />
                  Adicionar
               </button>
            )
         }
      >
         {mils.length === 0 && (
            <div className="flex items-center justify-center rounded border border-slate-200 bg-white px-4 py-8">
               <p className="text-xs text-slate-400 italic">
                  Nenhum militar adicionado
               </p>
            </div>
         )}

         {editMode && isError && (
            <StaleNotice
               role="alert"
               className="mb-2"
               message="Não foi possível verificar os militares"
               onRetry={() => refetch()}
               retrying={isFetching}
            />
         )}
         {comAviso.length > 0 && (
            <Alert
               tone={comAviso.some((a) => a.bloqueia) ? "danger" : "warning"}
               className="mb-2"
            >
               <ul className="space-y-3">
                  {comAviso.map((a) => (
                     <li key={a.user_id}>
                        <strong className="uppercase">{a.nome}</strong>
                        <AvisoPosto posto={a} />
                     </li>
                  ))}
               </ul>
            </Alert>
         )}

         <div className="grid grid-cols-2 gap-2 font-medium uppercase md:grid-cols-3 lg:grid-cols-4">
            {mils.map((userMis) => (
               <MissionMilitar
                  key={userMis.user_id}
                  edit={editMode}
                  userMis={{
                     ...userMis,
                     p_g: postoDe(userMis.user_id)?.p_g ?? userMis.p_g,
                  }}
                  mils={mils}
                  setMils={setMils}
                  periodo={periodo}
               />
            ))}
         </div>

         {formMil && (
            <FormMilitar
               show={formMil}
               setShow={setFormMil}
               mils={mils}
               setMils={setMils}
               periodo={periodo}
            />
         )}
      </SectionWrapper>
   );
}
