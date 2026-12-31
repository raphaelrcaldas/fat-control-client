import { ApiError } from "services/Api";

import {
   humanizeValidationErrors,
   type ApiErrorLabels,
} from "@/../utils/apiErrors";

/**
 * Tradução dos erros de `simularMissao` para o banner persistente do
 * ResultadoPanel. Mesmo padrão de missaoErrors.ts, mas com os rótulos da
 * calculadora (payload de simulação, não o cadastro real da missão).
 */
const LABELS: ApiErrorLabels = {
   fields: {
      acrec_desloc: "Acréscimo de deslocamento",
      pernoites: "Pernoites",
      combinacoes: "Militares",
      data_ini: "Data de início",
      data_fim: "Data de fim",
      cidade_id: "Cidade",
      meia_diaria: "Meia diária",
      p_g: "Posto/Grad",
      sit: "Situação",
      qtd: "Quantidade",
   },
   arrays: {
      pernoites: "Pernoite",
      combinacoes: "Militar",
   },
};

/** Erro pronto para exibição: mensagem de topo + detalhes por campo. */
export interface SimulacaoErrorInfo {
   message: string;
   detalhes: string[];
   /** Falta diária ou soldo vigente: repetir o mesmo pedido não resolve. */
   semValorVigente: boolean;
}

/**
 * Abertura da recusa por falta de diária ou soldo (`routers/cegep/simulador.py`,
 * fixada nos testes da API). A resposta não traz código, e o status 400 também
 * é o das validações do formulário. Se o texto mudar, o botão de tentar
 * novamente volta a aparecer, sem outro efeito.
 */
const SEM_VALOR_VIGENTE = "Não há valores vigentes para simular";

/** Converte o erro lançado pela mutation de simulação em texto pronto para o banner. */
export function formatSimulacaoError(err: unknown): SimulacaoErrorInfo {
   if (
      err instanceof ApiError &&
      err.errors &&
      Object.keys(err.errors).length > 0
   ) {
      return {
         message: err.message || "Erro de validação",
         detalhes: humanizeValidationErrors(err.errors, LABELS),
         semValorVigente: false,
      };
   }
   const message =
      err instanceof Error ? err.message : "Erro ao calcular simulação";
   return {
      message,
      detalhes: [],
      semValorVigente:
         err instanceof ApiError && message.startsWith(SEM_VALOR_VIGENTE),
   };
}
