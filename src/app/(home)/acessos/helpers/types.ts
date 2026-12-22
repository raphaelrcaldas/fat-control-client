import type { Role } from "services/routes/security/roles";
import type { UserPublic } from "services/routes/users";

/** Uma linha da lista: os perfis de um militar em uma organização. */
export interface AccessRow {
   key: string;
   user: UserPublic;
   organizacaoId: string | null;
   roles: Role[];
}

export interface AccessUser {
   id: number;
   label: string;
}
