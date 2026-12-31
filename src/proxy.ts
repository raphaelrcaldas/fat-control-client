import { NextResponse, NextRequest } from "next/server";
import { getToken } from "services/routes/auth";
import { generateRandomString, sha256 } from "../utils/auth";

const loginRedirect = process.env.LOGIN_REDIRECT;

// Sessão de troca de senha obrigatória (primeiro login): cookie de curta
// duração para que, se o usuário desistir e abandonar a aba, a sessão
// semiautenticada não persista. O escape imediato é o botão "Voltar ao
// login" na própria tela de troca de senha.
const FIRST_LOGIN_COOKIE_MAX_AGE = 15 * 60; // 15 minutos
const SESSION_COOKIE_MAX_AGE = 24 * 60 * 60; // 24 horas
// Verifier do PKCE: é o único limite do tempo na tela de login (o código da
// API, de 5 min, só nasce no envio).
const PKCE_COOKIE_MAX_AGE = 2 * 60 * 60; // 2 horas

if (process.env.NODE_ENV === "development" && process.env.DEV_TOKEN) {
   var tokenDev = process.env.DEV_TOKEN;
}

export async function proxy(request: NextRequest) {
   const tokenCookie = request.cookies.get("token");
   let tokenValue: string | undefined = tokenCookie?.value || tokenDev;

   // --- CENÁRIO 1: Usuário voltando do FATLOGIN com um código ---
   const code = request.nextUrl.searchParams.get("code");
   if (code) {
      const pkceVerifier = request.cookies.get("pkce_code_verifier")?.value;
      if (!pkceVerifier) {
         return redirectToLogin(request);
      }

      try {
         const tokenResponse = await getToken(
            code,
            request.nextUrl.origin,
            pkceVerifier
         );
         if (!tokenResponse.ok) {
            return NextResponse.redirect(
               new URL(
                  loginRedirect + "?error=token_exchange_failed",
                  request.url
               )
            );
         }
         const tokenApiRes = await tokenResponse.json();
         const { first_login, access_token } = tokenApiRes.data;

         const response = NextResponse.redirect(
            new URL(first_login ? "/change-password" : "/", request.url)
         );

         response.cookies.delete("pkce_code_verifier");
         response.cookies.set("token", access_token, {
            maxAge: first_login
               ? FIRST_LOGIN_COOKIE_MAX_AGE
               : SESSION_COOKIE_MAX_AGE,
            path: "/",
         });

         return response;
      } catch (error) {
         return NextResponse.redirect(
            new URL(loginRedirect + "?error=network_error", request.url)
         );
      }
   }

   // --- CENÁRIO 2: Usuário sem token ---
   if (!tokenValue) {
      return redirectToLogin(request);
   }

   // --- Gate first_login ---
   const payload = decodeJwtPayload(tokenValue);
   const pathname = request.nextUrl.pathname;
   if (payload?.first_login === true && pathname !== "/change-password") {
      return NextResponse.redirect(new URL("/change-password", request.url));
   }
   if (payload?.first_login === false && pathname === "/change-password") {
      return NextResponse.redirect(new URL("/", request.url));
   }

   const response = NextResponse.next();
   // Só a navegação de documento renova a sessão: a resposta de um prefetch ou
   // de uma navegação interna pode chegar depois do Sair (ou da troca de org) e
   // o `Set-Cookie` dela recriaria o token.
   if (ehRequisicaoInterna(request)) return response;
   response.cookies.set("token", tokenValue ?? "", {
      maxAge:
         payload?.first_login === true
            ? FIRST_LOGIN_COOKIE_MAX_AGE
            : SESSION_COOKIE_MAX_AGE,
      path: "/",
   });

   return response;
}

/**
 * `Sec-Fetch-Dest`, e não os cabeçalhos `RSC`/`Next-Router-Prefetch`: o Next os
 * remove da requisição que o proxy recebe. Sem o cabeçalho (navegador antigo),
 * trata como documento.
 */
function ehRequisicaoInterna(request: NextRequest) {
   const destino = request.headers.get("sec-fetch-dest");
   return destino !== null && destino !== "document";
}

function decodeJwtPayload(token: string): { first_login?: boolean } | null {
   try {
      const [, payload] = token.split(".");
      if (!payload) return null;
      const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
      const pad = normalized.length % 4;
      const padded = pad ? normalized + "=".repeat(4 - pad) : normalized;
      return JSON.parse(atob(padded));
   } catch {
      return null;
   }
}

// Função auxiliar para centralizar a lógica de redirecionamento para o login
async function redirectToLogin(request: NextRequest) {
   // Requisição interna não inicia login: criaria um `pkce_code_verifier` que
   // sobrescreve o de um login em andamento. Sem resposta RSC, o roteador do
   // Next refaz a navegação como documento, e é essa que vai ao login.
   if (ehRequisicaoInterna(request)) {
      return new NextResponse(null, { status: 401 });
   }

   if (!loginRedirect) {
      console.error(
         "ERRO: A variável de ambiente LOGIN_REDIRECT não está definida."
      );
      return new NextResponse("Erro de configuração de autenticação.", {
         status: 500,
      });
   }
   // Reaproveita o verifier: outra aba não pode invalidar o challenge que já
   // foi para o login.
   const atual = request.cookies.get("pkce_code_verifier")?.value;
   const codeVerifier =
      atual && /^[A-Za-z0-9_-]{43}$/.test(atual)
         ? atual
         : generateRandomString(32);
   const codeChallenge = await sha256(codeVerifier);
   const params = new URLSearchParams({
      client_id: "fatcontrol",
      redirect_uri: request.nextUrl.origin,
      response_type: "code",
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
   });
   const redirectUrl = `${loginRedirect}?${params.toString()}`;
   const response = NextResponse.redirect(redirectUrl);
   response.cookies.set("pkce_code_verifier", codeVerifier, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: PKCE_COOKIE_MAX_AGE,
      sameSite: "lax",
   });
   return response;
}

export const config = {
   matcher: ["/((?!api|static|favicon.ico|_next|brasoes/|assets/).*)"],
};
