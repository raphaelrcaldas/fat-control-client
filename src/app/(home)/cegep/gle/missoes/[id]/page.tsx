"use client";

import { useParams } from "next/navigation";

import { MissaoEditor } from "../MissaoEditor";
import { HiOutlineSearch } from "react-icons/hi";
import { DetailHeader } from "@/components/header/DetailHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export default function MissaoPage() {
   const params = useParams<{ id: string }>();
   const id = Number(params.id);

   // Id não numérico na URL: não chama a API com NaN.
   if (!Number.isFinite(id)) {
      return (
         <div className="space-y-2">
            <DetailHeader
               backHref="/cegep/gle?tab=missoes"
               backLabel="Missões"
               eyebrow="Missões"
               title="Missão"
            />
            <div role="status">
               <EmptyState icon={HiOutlineSearch} title="Missão inválida" />
            </div>
         </div>
      );
   }

   return <MissaoEditor missaoId={id} />;
}
