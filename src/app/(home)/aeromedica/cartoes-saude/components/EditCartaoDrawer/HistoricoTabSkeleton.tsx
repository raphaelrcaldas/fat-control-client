"use client";

import { AuditTimelineSkeleton } from "@/components/audit/AuditTimelineSkeleton";

/**
 * Espelha a trilha do HistoricoTab enquanto os logs carregam. Um evento de
 * uma linha: é o caso comum (a maioria dos cartões tem uma única alteração
 * registrada, de um campo só), e fingir mais faz a aba encolher ao carregar.
 */
export default function HistoricoTabSkeleton() {
   return <AuditTimelineSkeleton linhasPorEvento={[1]} />;
}
