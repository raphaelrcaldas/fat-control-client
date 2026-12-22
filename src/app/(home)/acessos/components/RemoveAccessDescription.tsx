import type { Role } from "services/routes/security/roles";
import { roleLabel } from "../helpers/access";

/** Corpo da confirmação de retirar todo o acesso, pela lista ou pelo modal. */
export function RemoveAccessDescription({
   userName,
   orgName,
   roles,
}: {
   userName: string;
   orgName: string;
   roles: Role[];
}) {
   return (
      <>
         <strong className="uppercase">{userName}</strong> perderá, em{" "}
         <strong>{orgName}</strong>:{" "}
         {roles.map((r) => roleLabel(r.name)).join(", ")}.
      </>
   );
}
