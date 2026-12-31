"use client";

import React, {
   createContext,
   useContext,
   useState,
   useCallback,
   useEffect,
} from "react";
import { createPortal } from "react-dom";
import {
   MdCheckCircle,
   MdError,
   MdWarning,
   MdInfo,
   MdClose,
} from "react-icons/md";

type Toast = {
   id: string;
   /**
    * Chave de substituicao: um `push` com `key` remove antes o toast que ja
    * tem a mesma `key`, em vez de empilhar outro igual. Sem `key`, empilha.
    */
   key?: string;
   title?: string;
   message: string;
   type?: "info" | "success" | "warning" | "error";
   /**
    * Duracao em ms ate o auto-fechamento. Padrao 6000. Use `0` para um toast
    * persistente (fica ate o usuario fechar) — util para listas de erro de
    * validacao que o usuario precisa ler enquanto corrige os campos.
    */
   duration?: number;
};

const DEFAULT_DURATION = 6000;

type ToastContextValue = {
   toasts: Toast[];
   push: (t: Omit<Toast, "id">) => void;
   remove: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const toastConfig = {
   success: {
      icon: MdCheckCircle,
      color: "text-green-600",
      bg: "bg-green-100",
      border: "border-green-300",
      progress: "bg-green-500",
   },
   error: {
      icon: MdError,
      color: "text-red-600",
      bg: "bg-red-100",
      border: "border-red-300",
      progress: "bg-red-500",
   },
   warning: {
      icon: MdWarning,
      color: "text-yellow-600",
      bg: "bg-yellow-100",
      border: "border-yellow-300",
      progress: "bg-yellow-500",
   },
   info: {
      icon: MdInfo,
      color: "text-blue-600",
      bg: "bg-blue-100",
      border: "border-blue-300",
      progress: "bg-blue-500",
   },
};

function ToastItem({
   toast,
   onRemove,
}: {
   toast: Toast;
   onRemove: (id: string) => void;
}) {
   const [isExiting, setIsExiting] = useState(false);
   const config = toastConfig[toast.type || "info"];
   const Icon = config.icon;
   const duration = toast.duration ?? DEFAULT_DURATION;
   const persistent = duration <= 0;

   const handleRemove = () => {
      setIsExiting(true);
      setTimeout(() => onRemove(toast.id), 300);
   };

   return (
      <div
         className={`pointer-events-auto w-full max-w-xs overflow-hidden rounded-lg border ${config.border} ${config.bg} shadow-lg transition-all duration-300 ease-out ${
            isExiting
               ? "translate-y-2 scale-95 opacity-0"
               : "translate-y-0 scale-100 opacity-100"
         } `}
         role="alert"
         // Tocar no aviso não tira o foco de quem o tinha: caindo no `body`, o
         // Esc seguinte fechava as duas janelas empilhadas de uma vez.
         onMouseDown={(e) => e.preventDefault()}
      >
         <div className="relative p-3.5">
            <div className="flex items-start gap-3">
               <div className={`shrink-0 ${config.color}`}>
                  <Icon className="h-5 w-5" />
               </div>

               <div className="min-w-0 flex-1">
                  {toast.title && (
                     <h3 className="mb-1 text-xs font-semibold text-gray-900">
                        {toast.title}
                     </h3>
                  )}
                  {/* Altura limitada: a lista de missões sem valor vigente pode
                      passar da tela. O conteúdo rola e o X (irmão deste bloco)
                      fica sempre visível. */}
                  <p className="max-h-[60vh] overflow-y-auto text-xs break-words whitespace-pre-line text-gray-800">
                     {toast.message}
                  </p>
               </div>

               <button
                  onClick={handleRemove}
                  className="inline-flex min-h-[24px] min-w-[24px] shrink-0 items-center justify-center self-start rounded-md text-gray-600 transition-colors hover:text-gray-900 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:outline-none"
                  aria-label="Fechar"
               >
                  <MdClose className="h-4 w-4" />
               </button>
            </div>

            {/* Progress bar (oculta em toasts persistentes) */}
            {!persistent && (
               <div className="absolute right-0 bottom-0 left-0 h-1 bg-gray-200">
                  <div
                     className={`h-full ${config.progress} animate-toast-progress`}
                     style={{
                        animation: `toast-progress ${duration}ms linear forwards`,
                     }}
                  />
               </div>
            )}
         </div>
      </div>
   );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
   const [toasts, setToasts] = useState<Toast[]>([]);
   // O portal só existe no cliente: no servidor não há `document`.
   const [montado, setMontado] = useState(false);
   useEffect(() => setMontado(true), []);

   const push = useCallback((t: Omit<Toast, "id">) => {
      const id = String(Date.now()) + Math.random().toString(36).slice(2, 8);
      const toast: Toast = { id, ...t };
      setToasts((s) => [
         toast,
         ...(t.key ? s.filter((x) => x.key !== t.key) : s),
      ]);

      // Auto-remove apos `duration` ms; `0`/negativo = persistente (so fecha
      // no clique do usuario).
      const duration = t.duration ?? DEFAULT_DURATION;
      if (duration > 0) {
         setTimeout(() => {
            setToasts((s) => s.filter((x) => x.id !== id));
         }, duration);
      }
   }, []);

   const remove = useCallback((id: string) => {
      setToasts((s) => s.filter((t) => t.id !== id));
   }, []);

   return (
      <ToastContext.Provider value={{ toasts, push, remove }}>
         {children}

         {/* Toast container */}
         {/* Largura explicita: ancorado so em `left-1/2`, o container encolhia
             para a metade direita da tela e o toast ficava com ~185px no mobile
             (22 caracteres por linha). No mobile fica embaixo para nao cobrir o
             cabecalho e o botao de salvar da pagina; com uma janela aberta vai
             para o topo, para nao cobrir os botoes do rodape da janela. */}
         {montado &&
            createPortal(
               <div
                  aria-live="assertive"
                  className="pointer-events-none fixed inset-x-0 bottom-0 z-9999 mx-auto flex w-full max-w-xs flex-col items-center gap-4 px-3.5 py-5 sm:top-0 sm:bottom-auto [body:has([data-slot=dialog-content])_&]:top-0 [body:has([data-slot=dialog-content])_&]:bottom-auto"
               >
                  {toasts.map((toast) => (
                     <ToastItem
                        key={toast.id}
                        toast={toast}
                        onRemove={remove}
                     />
                  ))}
               </div>,
               document.body
            )}

         {/* CSS Animation */}
         <style jsx global>{`
            @keyframes toast-progress {
               from {
                  width: 100%;
               }
               to {
                  width: 0%;
               }
            }
         `}</style>
      </ToastContext.Provider>
   );
}

export function useToast() {
   const ctx = useContext(ToastContext);
   if (!ctx) throw new Error("useToast must be used within a ToastProvider");
   return ctx;
}

export default ToastProvider;
