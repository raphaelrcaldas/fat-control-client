import { useAuth } from "@/app/context/auth";

export const useRoleBased = () => {
   const { role } = useAuth();

   const hasRole = (requiredRoles?: readonly string[]) => {
      if (role === "admin") {
         return true;
      }

      if (!role || !requiredRoles || requiredRoles.length === 0) {
         return true;
      }

      return requiredRoles.includes(role);
   };

   return { hasRole };
};
