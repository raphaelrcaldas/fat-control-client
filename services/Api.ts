import { setCookie } from "cookies-next";
import { clearSessionCookies } from "@/lib/sessionCookies";
import type { ApiResult } from "@/types/api";

export const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";

if (!baseUrl) {
   console.warn(
      "A variável de ambiente NEXT_PUBLIC_API_URL não está definida."
   );
}

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

/**
 * Código de contrato com o backend (`require_active_org` e os gates, ao
 * negar): a org ativa do token perdeu o vínculo com o usuário. Recuperável
 * por reemissão do token (`reemitirTokenDaOrg`); não é rota proibida, então
 * não vira /403.
 */
export const ORG_ACCESS_REVOKED = "ORG_ACCESS_REVOKED";

/** Texto da UI para `ORG_ACCESS_REVOKED` (ver `mensagemDaApi`). */
export const ORG_ACCESS_REVOKED_MESSAGE =
   "Seu acesso a esta organização foi alterado. Recarregue a página.";

const SEM_CONEXAO_MESSAGE =
   "Não foi possível falar com o servidor. Verifique sua conexão e tente novamente.";

/**
 * Ponto único que traduz códigos de contrato do backend em texto humano antes
 * de a mensagem chegar a toast/erro de consulta. `parseApiResponse` e
 * `readApiData` passam por aqui; as telas não testam códigos. Mensagens que não
 * são código passam intactas.
 */
export function mensagemDaApi<T extends string | null | undefined>(
   message: T
): T | string {
   return message === ORG_ACCESS_REVOKED ? ORG_ACCESS_REVOKED_MESSAGE : message;
}

const REEMISSAO_KEY = "org_reemissao_em";
const REEMISSAO_JANELA_MS = 60_000;

/**
 * Redirects deliberativos disparados por erro do backend.
 *
 * Cada regra casa por `status` e, opcionalmente, por um `code` no campo
 * `message` da resposta. A primeira que casar executa `before?` (efeito
 * colateral, ex.: limpar token) e navega para `redirect`. Regras sem `code`
 * são catch-all do status e devem vir DEPOIS das específicas.
 *
 * Casos não cobertos ficam a cargo do caller (ex.: 403 de ação/permissão →
 * ApiResult.ok=false → toast). Escalável: novo caso = nova entrada.
 *
 * Exceção: 403 `ORG_ACCESS_REVOKED` é tratado à parte em `handleAuthRedirect`
 * (reemite o token e recarrega), porque a reemissão é assíncrona.
 */
interface RedirectRule {
   status: number;
   code?: string;
   redirect: string;
   before?: () => void;
}

const REDIRECT_RULES: RedirectRule[] = [
   // Sessão inválida/expirada → limpa token e volta ao login.
   {
      status: 401,
      redirect: "/",
      before: () => clearSessionCookies(),
   },
   // Troca de senha pendente (sinalizada pelo middleware do backend).
   {
      status: 403,
      code: "PASSWORD_CHANGE_REQUIRED",
      redirect: "/change-password",
   },
   // Rota proibida no contexto atual (escopo/role) — ver
   // require_admin/require_system_admin no backend.
   { status: 403, code: "SCOPE_FORBIDDEN", redirect: "/403" },
];

/**
 * Reemite o token na org padrão do usuário (`POST auth/refresh_token`, que
 * revalida a org) e regrava o cookie. Devolve true se há token novo no cookie
 * para quem chamou buscar de novo: o gravado aqui, ou o que outra aba gravou
 * durante o await (que não é sobrescrito). Sem cookie ao fim (o usuário saiu),
 * não grava e devolve false.
 *
 * Anti-laço: no máximo uma reemissão por aba por minuto. A marca é gravada em
 * `sessionStorage` antes do await — deduplica 403 concorrentes e sobrevive ao
 * reload. Ver `docs/ai/notes/rbac-e-isolamento.md`.
 */
export async function reemitirTokenDaOrg(): Promise<boolean> {
   if (typeof window === "undefined") return false;
   try {
      const ultima = Number(window.sessionStorage.getItem(REEMISSAO_KEY));
      if (Date.now() - ultima < REEMISSAO_JANELA_MS) return false;
      window.sessionStorage.setItem(REEMISSAO_KEY, String(Date.now()));
   } catch {
      return false;
   }
   try {
      const origem = getTokenFromCookies();
      const r = await parseApiResponse<{ access_token: string }>(
         await request("POST", "auth/refresh_token")
      );
      if (!r.ok || !r.data?.access_token) return false;
      // Resposta atrasada: não recria a sessão de quem saiu nem grava por cima
      // do token que outra aba trocou.
      const atual = getTokenFromCookies();
      if (!atual) return false;
      if (atual !== origem) return true;
      setCookie("token", r.data.access_token, {
         maxAge: 24 * 60 * 60,
         path: "/",
      });
      return true;
   } catch {
      // Falha de rede não gasta a janela: a próxima tentativa pode reemitir.
      window.sessionStorage.removeItem(REEMISSAO_KEY);
      return false;
   }
}

/**
 * Aplica os REDIRECT_RULES à resposta. Retorna true se redirecionou.
 * Só lê o body quando há regra que depende de código para aquele status.
 * 403 `ORG_ACCESS_REVOKED` reemite o token e recarrega em "/".
 */
async function handleAuthRedirect(
   response: Response,
   antesDeSair?: () => void
): Promise<boolean> {
   if (typeof window === "undefined") return false;

   const candidates = REDIRECT_RULES.filter(
      (r) => r.status === response.status
   );
   if (candidates.length === 0) return false;

   let message: string | undefined;
   if (candidates.some((r) => r.code)) {
      const body = await response
         .clone()
         .json()
         .catch(() => null);
      message = body?.message ?? undefined;
   }

   if (response.status === 403 && message === ORG_ACCESS_REVOKED) {
      if (!(await reemitirTokenDaOrg())) return false;
      antesDeSair?.();
      window.location.assign("/");
      return true;
   }

   const rule = candidates.find((r) => !r.code || r.code === message);
   if (!rule) return false;

   rule.before?.();
   antesDeSair?.();
   window.location.href = rule.redirect;
   return true;
}

export function getTokenFromCookies(): string | null {
   if (typeof document === "undefined") {
      return null;
   }
   const match = document.cookie.match(new RegExp("(^| )token=([^;]+)"));
   return match ? match[2] : null;
}

export default async function request<T = any>(
   method: HttpMethod,
   endpoint: string,
   body: T | null = null,
   params: Record<
      string,
      string | number | string[] | number[] | undefined
   > | null = null,
   signal?: AbortSignal,
   /** Chamado se a resposta for tirar a pessoa da página. */
   antesDeSair?: () => void
): Promise<Response> {
   let fullUrl = `${baseUrl}${endpoint}`;

   if (params) {
      const searchParams = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
         if (value !== undefined && value !== null && value !== "") {
            if (Array.isArray(value)) {
               value.forEach((v) => searchParams.append(key, String(v)));
            } else {
               searchParams.append(key, String(value));
            }
         }
      }
      fullUrl += `?${searchParams.toString()}`;
   }

   // Multipart (`FormData`): o navegador define o Content-Type com o
   // boundary; o corpo segue como está. Assim os uploads passam pelo mesmo
   // interceptor de 401/403 das demais chamadas.
   const isForm = typeof FormData !== "undefined" && body instanceof FormData;
   const headers: Record<string, string> = isForm
      ? {}
      : { "Content-Type": "application/json" };

   const token = getTokenFromCookies();
   if (token) {
      headers["Authorization"] = `Bearer ${token}`;
   }

   const options: RequestInit = {
      method: method,
      headers: headers,
      signal: signal,
   };

   if (body) {
      options.body = isForm ? (body as FormData) : JSON.stringify(body);
   }

   let response: Response;
   try {
      response = await fetch(fullUrl, options);
   } catch (e) {
      // `TypeError` = o pedido não saiu ou a resposta não voltou. A mensagem do
      // navegador ("Failed to fetch") chega a toast; a classe se mantém para
      // quem distingue falha de rede.
      if (e instanceof TypeError) throw new TypeError(SEM_CONEXAO_MESSAGE);
      throw e;
   }

   // Interceptor único de redirects deliberativos (401/403 + códigos).
   await handleAuthRedirect(response, antesDeSair);

   return response;
}

export async function parseApiResponse<T = unknown>(
   response: Response
): Promise<ApiResult<T>> {
   // Backend pode devolver HTML (500/502 de proxy/gateway) em vez de JSON —
   // sem o catch, response.json() lança e a mutation trata como erro de rede
   // genérico. Aqui viramos isso num ApiResult com mensagem legível.
   const json = await response.json().catch(() => null);
   if (json === null) {
      return {
         ok: false,
         data: null,
         message: response.ok
            ? null
            : `Erro ${response.status} — resposta inválida do servidor`,
         errors: null,
      };
   }
   return {
      ok: response.ok && json !== null,
      data: json.data ?? null,
      message: mensagemDaApi(json.message ?? null),
      errors: json.errors ?? null,
   };
}

/**
 * Leitura e mutação que lança: devolve o envelope completo e lança `ApiError`
 * em não-2xx,
 * preservando `errors` (422) e `status` (separa negação 4xx de falha 5xx).
 * Corpo não-JSON (HTML de 502, 500 não tratado) também lança; cancelamento
 * passa adiante como está. O fallback opcional preserva mensagens da rota.
 */
export async function readApiData<T>(
   response: Response,
   fallbackMessage?: (message: string | null | undefined) => string
): Promise<T> {
   const json = await response.json().catch((e) => {
      if (e?.name === "AbortError") throw e;
      return null;
   });
   if (!response.ok || json === null) {
      const message = mensagemDaApi(json?.message);
      throw new ApiError(
         (json !== null && fallbackMessage
            ? fallbackMessage(message)
            : message) ??
            (response.ok
               ? "Resposta inválida do servidor"
               : `Erro ${response.status} no servidor`),
         json?.errors ?? null,
         response.status
      );
   }
   return json as T;
}

/**
 * Erro de API que preserva o dict `errors` (campo -> mensagem) enviado pelo
 * backend em ApiErrorResponse. As mutations lancam esta classe para que o
 * `onError` acesse os erros de campo estruturados (ex.: validacao 422) alem da
 * mensagem de topo. Handlers que so leem `.message` continuam funcionando.
 */
export class ApiError extends Error {
   readonly errors: Record<string, unknown> | null;
   /**
    * Status HTTP, quando quem lancou o erro o conhece. Permite distinguir
    * negacao (403 -> o sistema funcionando) de falha (5xx/rede) sem parsear
    * mensagem. Opcional: quem nao informa continua valido.
    */
   readonly status?: number;

   constructor(
      message: string,
      errors: Record<string, unknown> | null = null,
      status?: number
   ) {
      // Traduz aqui também: há rotas que montam o ApiError à mão, sem passar
      // por `readApiData`.
      super(mensagemDaApi(message));
      this.name = "ApiError";
      this.errors = errors;
      this.status = status;
   }
}

/** Recusa da API vira erro lançado, com os campos recusados. */
export async function exigirOk<T>(
   pedido: Promise<ApiResult<T>>,
   falha: string
) {
   const result = await pedido;
   if (!result.ok) {
      throw new ApiError(result.message || falha, result.errors);
   }
   return result;
}
