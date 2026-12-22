import { useAuth } from "@/app/context/auth";
import type { ReactNode } from "react";

interface PermBasedProps {
   children: ReactNode;
   resource: string;
   requiredPerm: string;
}

export const PermBased = ({
   children,
   resource,
   requiredPerm,
}: PermBasedProps) => {
   const { roles, perms } = useAuth();

   if (roles.includes("admin")) {
      return children;
   }

   const checkPerm = perms.find(
      (p) => p.resource === resource && p.name === requiredPerm
   );

   if (roles.length === 0 || !checkPerm) {
      return null;
   }

   return children;
};

export const usePermBased = () => {
   const { roles, perms } = useAuth();

   const hasPerm = (resource?: string, requiredPerm?: string) => {
      if (roles.includes("admin")) {
         return true;
      }

      if (!resource || !requiredPerm) {
         return true;
      }

      const checkPerm = perms?.find(
         (p) => p.resource === resource && p.name === requiredPerm
      );

      return !!checkPerm;
   };

   return { hasPerm };
};
