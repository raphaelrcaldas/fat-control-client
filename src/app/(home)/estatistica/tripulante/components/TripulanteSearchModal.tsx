"use client";

import { useEffect, useRef } from "react";
import {
   Button,
   Modal,
   ModalBody,
   ModalHeader,
   TextInput,
} from "flowbite-react";
import { HiChevronLeft, HiChevronRight, HiOutlineSearch } from "react-icons/hi";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import type { TripSearchItem } from "services/routes/trips";
import {
   SEARCH_PAGE_SIZE,
   useTripulanteSearch,
} from "../hooks/useTripulanteSearch";
import { TripulanteSearchResults } from "./TripulanteSearchResults";

export function TripulanteSearchModal({
   show,
   onClose,
   onSelect,
   selectedTripId,
}: {
   show: boolean;
   onClose: () => void;
   onSelect: (trip: TripSearchItem) => void;
   selectedTripId?: number | null;
}) {
   const inputRef = useRef<HTMLInputElement>(null);
   const prevRef = useRef<HTMLButtonElement>(null);
   const nextRef = useRef<HTMLButtonElement>(null);
   // Botão que o usuário acionou e que vira limite (fica `disabled`): o foco
   // passa para o outro botão de página assim que o novo `page` é aplicado.
   const focusAfterPage = useRef<"prev" | "next" | null>(null);
   const {
      search,
      setSearch,
      term,
      page,
      setPage,
      query,
      hasQuery,
      loading,
      items,
      reset,
   } = useTripulanteSearch(show);

   useEffect(() => {
      const target = focusAfterPage.current;
      focusAfterPage.current = null;
      (target === "prev"
         ? prevRef
         : target === "next"
           ? nextRef
           : null
      )?.current?.focus();
   }, [page]);

   // `aria-disabled` (e não `disabled`) durante a busca: o botão acionado
   // mantém o foco do teclado. `disabled` real só no limite da paginação.
   function goToPage(next: number, from: "prev" | "next", pages: number) {
      if (loading) return;
      if (next <= 1 || next >= pages)
         focusAfterPage.current = from === "prev" ? "next" : "prev";
      setPage(next);
   }

   function close() {
      reset();
      onClose();
   }

   return (
      <Modal
         size="lg"
         show={show}
         onClose={close}
         dismissible
         initialFocus={inputRef}
      >
         <ModalHeader as="h2">
            <span className="block text-base sm:text-lg">
               Buscar tripulante
            </span>
         </ModalHeader>
         <ModalBody>
            <div className="space-y-3">
               <TextInput
                  ref={inputRef}
                  aria-label="Buscar por nome ou trigrama"
                  icon={HiOutlineSearch}
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
                  placeholder="Nome ou trigrama"
                  value={search}
                  autoComplete="off"
                  maxLength={100}
                  onChange={(event) => setSearch(event.target.value)}
               />
               <TripulanteSearchResults
                  key={`${term}:${page}`}
                  items={items}
                  total={query.data?.total ?? 0}
                  hasQuery={hasQuery}
                  loading={loading}
                  error={query.isError}
                  selectedTripId={selectedTripId}
                  onSelect={(trip) => {
                     onSelect(trip);
                     close();
                  }}
                  onRetry={() => void query.refetch()}
               />
               <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>
                     {hasQuery &&
                     !query.isError &&
                     query.data &&
                     !loading &&
                     query.data.total
                        ? `${(page - 1) * SEARCH_PAGE_SIZE + 1}–${Math.min(page * SEARCH_PAGE_SIZE, query.data.total)} de ${query.data.total}`
                        : "Ativos e inativos, por antiguidade."}
                  </span>
                  {hasQuery &&
                     !query.isError &&
                     query.data &&
                     query.data.pages > 1 && (
                        <nav
                           className="flex items-center gap-1"
                           aria-label="Paginação da busca"
                        >
                           <Button
                              ref={prevRef}
                              color="light"
                              size="xs"
                              disabled={page === 1}
                              aria-disabled={loading || undefined}
                              className="aria-disabled:cursor-wait aria-disabled:opacity-50"
                              onClick={() =>
                                 goToPage(page - 1, "prev", query.data.pages)
                              }
                           >
                              <HiChevronLeft
                                 aria-hidden
                                 className="mr-1 size-4"
                              />
                              Anterior
                           </Button>
                           <Button
                              ref={nextRef}
                              color="light"
                              size="xs"
                              disabled={page >= query.data.pages}
                              aria-disabled={loading || undefined}
                              className="aria-disabled:cursor-wait aria-disabled:opacity-50"
                              onClick={() =>
                                 goToPage(page + 1, "next", query.data.pages)
                              }
                           >
                              Próxima
                              <HiChevronRight
                                 aria-hidden
                                 className="ml-1 size-4"
                              />
                           </Button>
                        </nav>
                     )}
               </div>
            </div>
         </ModalBody>
      </Modal>
   );
}
