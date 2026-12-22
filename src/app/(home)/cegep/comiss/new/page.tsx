"use client";

import { useRouter } from "next/navigation";
import PermDenied from "@/app/components/permDenied";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { ComissForm } from "../components/ComissForm";

export default function NewComissPage() {
   const router = useRouter();
   const { hasPerm } = usePermBased();

   // A rota é alcançável por URL direta, sem passar pelo botão
   if (!hasPerm("cegep.comiss", "create")) return <PermDenied />;

   return (
      <ComissForm
         onCancel={() => router.back()}
         onSuccess={() => router.push("/cegep/comiss")}
      />
   );
}
