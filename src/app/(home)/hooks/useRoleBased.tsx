import { useAuth } from "@/app/context/auth";

export const useRoleBased = () => {
   const { roles } = useAuth();

   const hasRole = (requiredRoles?: readonly string[]) => {
      if (roles.includes("admin")) {
         return true;
      }

      if (!requiredRoles || requiredRoles.length === 0) {
         return true;
      }

      return requiredRoles.some((r) => roles.includes(r));
   };

   return { hasRole };
};
