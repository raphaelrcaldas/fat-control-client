"use client";

import { createContext, useCallback, useContext, useState } from "react";
import {
   DEFAULT_ORG_BRAND,
   serializeOrgBrand,
   type OrgBrand,
} from "@/lib/orgBrand";

const OrgBrandContext = createContext<OrgBrand>(DEFAULT_ORG_BRAND);
// Setter em contexto à parte: quem só escreve a marca (o AuthProvider) não
// re-renderiza quando ela muda.
const SetOrgBrandContext = createContext<(brand: OrgBrand) => void>(() => {});

/**
 * Disponibiliza o nome/saudação da org ativa já no primeiro render (valor vem
 * do cookie lido pelo root layout no servidor). Fica acima do AuthProvider de
 * propósito: a tela de carregamento é exibida enquanto o /users/me carrega.
 * Sem cookie (1ª visita) o valor inicial é o genérico; o AuthProvider o
 * corrige via `useSetOrgBrand()` quando o /users/me responde.
 */
export function OrgBrandProvider({
   brand,
   children,
}: {
   brand: OrgBrand;
   children: React.ReactNode;
}) {
   const [current, setCurrent] = useState(brand);
   const setBrand = useCallback((next: OrgBrand) => {
      setCurrent((prev) =>
         serializeOrgBrand(prev) === serializeOrgBrand(next) ? prev : next
      );
   }, []);

   return (
      <SetOrgBrandContext.Provider value={setBrand}>
         <OrgBrandContext.Provider value={current}>
            {children}
         </OrgBrandContext.Provider>
      </SetOrgBrandContext.Provider>
   );
}

export function useOrgBrand(): OrgBrand {
   return useContext(OrgBrandContext);
}

export function useSetOrgBrand(): (brand: OrgBrand) => void {
   return useContext(SetOrgBrandContext);
}
