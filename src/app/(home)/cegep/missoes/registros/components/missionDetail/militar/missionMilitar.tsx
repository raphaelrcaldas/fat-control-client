import { memo, useState } from "react";
import clsx from "clsx";
import { UserMission } from "services/routes/cegep/missoes";
import { FormMilitar } from "./formMilitar";
import { getSituacaoConfig } from "../../useSituacaoConfig";

export const MissionMilitar = memo(function MissionMilitar({
   userMis,
   edit = false,
   mils,
   setMils,
   simple = false,
}: {
   userMis: UserMission;
   edit?: boolean;
   mils?: UserMission[];
   simple?: boolean;
   setMils?: (mils: UserMission[]) => void;
}) {
   const [showUserForm, setShowUserForm] = useState(false);
   const config = getSituacaoConfig(userMis.sit);

   // O `fieldset` travado no envio não alcança uma `div`.
   function handleClick(e: React.MouseEvent) {
      if (edit && !e.currentTarget.closest("fieldset:disabled")) {
         setShowUserForm(true);
      }
   }

   return (
      <>
         <div
            className={clsx(
               "group relative flex items-center gap-3 rounded border px-2 py-1 shadow-sm select-none",
               config.bgColor,
               config.borderColor,
               {
                  "cursor-pointer": edit,
                  [config.hoverBg]: edit,
                  [config.hoverBorder]: edit,
                  "hover:shadow-sm": edit,
               }
            )}
            onClick={handleClick}
         >
            {/* Informações do militar */}
            <div className="flex min-w-0 flex-1 gap-1">
               {!simple && (
                  <span
                     className={clsx(
                        "rounded-md px-2 py-0.5 text-xs font-semibold uppercase",
                        config.badgeColor,
                        "text-white"
                     )}
                  >
                     {userMis.sit}
                  </span>
               )}
               <div
                  className={clsx(
                     "flex min-w-0 items-center gap-1 text-xs font-medium uppercase",
                     config.textColor
                  )}
               >
                  <span className="font-bold">{userMis.p_g}</span>{" "}
                  <span
                     className="truncate"
                     title={userMis.user.nome_guerra.toUpperCase()}
                  >
                     {userMis.user.nome_guerra}
                  </span>
               </div>
            </div>
         </div>

         {showUserForm && mils && setMils && (
            <FormMilitar
               show={showUserForm}
               setShow={setShowUserForm}
               userMis={userMis}
               mils={mils}
               setMils={setMils}
            />
         )}
      </>
   );
});
