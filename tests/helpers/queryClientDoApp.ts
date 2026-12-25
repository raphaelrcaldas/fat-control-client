import { QueryClient } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/queryClient";

/** Cliente com as opções do app; só a espera entre tentativas é zerada. */
export function queryClientDoApp() {
   const { queries, mutations } = getQueryClient().getDefaultOptions();
   return new QueryClient({
      defaultOptions: { queries: { ...queries, retryDelay: 0 }, mutations },
   });
}
