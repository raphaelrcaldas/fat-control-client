// Última URL da listagem de OMs (com tab/página/filtros), gravada pela
// própria lista e usada pelos "voltar" das telas de clonagem/nova e pelo
// detalhe aberto por link direto (ver hooks/useVoltar).

const STORAGE_KEY = "om:lastListUrl";

export function saveOmListUrl(url: string): void {
   try {
      sessionStorage.setItem(STORAGE_KEY, url);
   } catch {
      // sessionStorage indisponível (ex: modo privado restrito) — sem fallback
   }
}

export function getOmListUrl(): string {
   try {
      return sessionStorage.getItem(STORAGE_KEY) || "/ops/om";
   } catch {
      return "/ops/om";
   }
}
