import { deleteCookie } from "cookies-next";
import { ORG_BRAND_COOKIE } from "@/lib/orgBrand";
import { ORG_THEME_COOKIE } from "@/lib/orgTheme";

/**
 * Encerra a sessão no navegador: apaga o token e a identidade da org ativa
 * (tema e marca). Sem apagar `org_theme`/`org_brand`, quem entra depois no
 * mesmo aparelho veria no boot a cor e o nome da organização anterior.
 */
export function clearSessionCookies() {
   deleteCookie("token", { path: "/" });
   deleteCookie(ORG_THEME_COOKIE, { path: "/" });
   deleteCookie(ORG_BRAND_COOKIE, { path: "/" });
}
