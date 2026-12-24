"use client";

import { useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button } from "flowbite-react";
import { HiArrowLeft, HiRefresh } from "react-icons/hi";

import {
   getMissao,
   type MissaoComEtapasDetail,
} from "services/routes/estatistica/etapas";

import { missaoEtpKeys } from "@/hooks/queries/useEtapas";
import PermDenied from "@/app/components/permDenied";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";

import {
   MissaoDraftProvider,
   useMissaoDraftDispatch,
} from "../context/MissaoDraftContext";
import { emptyDraft } from "../context/serverMappers";
import { MissaoEditor } from "../components/MissaoEditor";
import { MissaoEditorSkeleton } from "../components/MissaoEditorSkeleton";

interface HydrateAndRenderProps {
   missao: MissaoComEtapasDetail;
   selectEtapaServerId?: number;
}

function HydrateAndRender({
   missao,
   selectEtapaServerId,
}: HydrateAndRenderProps) {
   const dispatch = useMissaoDraftDispatch();

   useEffect(() => {
      dispatch({
         type: "LOAD_FROM_SERVER",
         payload: { missao, selectEtapaServerId },
      });
      // Run only once on mount; payload comes from a one-shot fetch.
   }, []);

   return <MissaoEditor mode="edit" />;
}

export default function EditarMissaoPage() {
   const params = useParams<{ id: string }>();
   const router = useRouter();
   const searchParams = useSearchParams();
   const idStr = params?.id ?? "";
   const id = Number(idStr);
   const etapaParam = searchParams.get("etapa");
   const selectEtapaServerId = etapaParam ? Number(etapaParam) : undefined;

   const enabled = Number.isFinite(id) && id > 0;

   // Editar missao exige `update` no backend (PUT, dependencies=[UpdateMissaoEtp]).
   // O lapis que leva ate aqui ja e gateado, mas a rota e alcancavel por URL
   // direta — sem o guard, quem so tem `view` abriria um formulario que nunca
   // salva. Tambem segura o fetch: sem permissao nao ha por que buscar.
   const { hasPerm } = usePermBased();
   const canEdit = hasPerm("estatistica.etapas", "update");

   const { data, isLoading, isError, error, refetch } = useQuery({
      queryKey: missaoEtpKeys.detail(id),
      queryFn: ({ signal }) => getMissao(id, signal),
      enabled: enabled && canEdit,
      staleTime: 0,
      gcTime: 0,
   });

   if (!canEdit) {
      return <PermDenied />;
   }

   if (!enabled) {
      return (
         <div className="space-y-3 px-5 py-5">
            <Alert color="failure" className="text-xs">
               ID de missão inválido.
            </Alert>
            <Button
               color="light"
               size="xs"
               onClick={() => router.push("/estatistica/etapas")}
            >
               <HiArrowLeft className="mr-2 h-4 w-4" />
               Voltar à lista
            </Button>
         </div>
      );
   }

   // isError precisa vir antes do guard de loading: com a query em erro,
   // `data` fica undefined e o guard `!data` seguraria o skeleton para sempre
   if (isError) {
      return (
         <div className="space-y-3 px-5 py-5">
            <Alert color="failure" className="text-xs">
               {error instanceof Error
                  ? error.message
                  : "Erro ao carregar a missão"}
            </Alert>
            <div className="flex flex-wrap gap-2">
               <Button
                  color="light"
                  size="xs"
                  onClick={() => router.push("/estatistica/etapas")}
               >
                  <HiArrowLeft className="mr-2 h-4 w-4" />
                  Voltar à lista
               </Button>
               <Button color="light" size="xs" onClick={() => refetch()}>
                  <HiRefresh className="mr-2 h-4 w-4" />
                  Tentar novamente
               </Button>
            </div>
         </div>
      );
   }

   if (isLoading || !data) {
      return <MissaoEditorSkeleton />;
   }

   return (
      <MissaoDraftProvider key={id} initialDraft={emptyDraft()}>
         <HydrateAndRender
            missao={data}
            selectEtapaServerId={
               selectEtapaServerId && Number.isFinite(selectEtapaServerId)
                  ? selectEtapaServerId
                  : undefined
            }
         />
      </MissaoDraftProvider>
   );
}
