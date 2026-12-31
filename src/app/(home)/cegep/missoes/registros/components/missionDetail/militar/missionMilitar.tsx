import { memo, useState } from "react";
import clsx from "clsx";
import { PeriodoMissao, UserMission } from "services/routes/cegep/missoes";
import { FormMilitar } from "./formMilitar";
import { getSituacaoConfig, nomeMilitar, SELO } from "../../useSituacaoConfig";

export const MissionMilitar = memo(function MissionMilitar({
   userMis,
   edit = false,
   mils,
   setMils,
   periodo,
   simple = false,
}: {
   userMis: UserMission;
   edit?: boolean;
   mils?: UserMission[];
   simple?: boolean;
   setMils?: (mils: UserMission[]) => void;
   periodo?: PeriodoMissao;
}) {
   const [showUserForm, setShowUserForm] = useState(false);
   const config = getSituacaoConfig(userMis.sit);

   // Listas (cartão e tabela): só o selo. A situação vai também no `title` e
   // para o leitor de tela, que a cor sozinha não informa.
   if (simple) {
      const nome = nomeMilitar(userMis.user.nome_guerra);
      return (
         <span
            className={clsx(
               SELO,
               config.bgColor,
               config.borderColor,
               config.textColor
            )}
            title={[`${userMis.p_g.toUpperCase()} ${nome}`, config.label]
               .filter(Boolean)
               .join(" · ")}
         >
            <span className="truncate">
               <span className="font-bold uppercase">{userMis.p_g}</span> {nome}
            </span>
            {config.label && <span className="sr-only">, {config.label}</span>}
         </span>
      );
   }

   const Cartao = edit ? "button" : "div";
   return (
      <>
         <Cartao
            {...(edit && {
               type: "button" as const,
               // Travado no envio: o clique no texto de dentro ainda chega aqui.
               onClick: (e: React.MouseEvent) => {
                  if (!e.currentTarget.matches(":disabled"))
                     setShowUserForm(true);
               },
               "aria-label": `Editar ${userMis.p_g} ${userMis.user.nome_guerra}, ${config.label}`,
            })}
            className={clsx(
               "flex min-w-0 items-center gap-1 rounded border px-2 py-1 text-left text-xs font-medium uppercase shadow-sm",
               config.bgColor,
               config.borderColor,
               config.textColor,
               edit && [
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900",
                  config.hoverBg,
                  config.hoverBorder,
               ]
            )}
         >
            <span
               className={clsx(
                  "rounded px-2 py-0.5 font-semibold text-white",
                  config.badgeColor
               )}
            >
               {userMis.sit}
            </span>
            <span className="font-bold">{userMis.p_g}</span>
            <span
               className="truncate"
               title={userMis.user.nome_guerra.toUpperCase()}
            >
               {userMis.user.nome_guerra}
            </span>
         </Cartao>

         {showUserForm && mils && setMils && periodo && (
            <FormMilitar
               show={showUserForm}
               setShow={setShowUserForm}
               userMis={userMis}
               mils={mils}
               setMils={setMils}
               periodo={periodo}
            />
         )}
      </>
   );
});
