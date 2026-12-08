/**
 * Enquanto o ano é digitado, o `<input type="date">` do Chromium já emite
 * valores como `0002-06-01`; um ano de dois dígitos seguido de Tab deixa
 * `0026-06-01` no campo. Nenhuma validade real é anterior a 1900, então tudo
 * abaixo disso é data pela metade — a dica não calcula prazo sobre ela e o
 * formulário recusa salvar. Também recusa ano com mais de 4 dígitos
 * ("20270-06-01"), que o Chromium aceita sem `max`. Comparação de string: ISO
 * com ano de 4 dígitos ordena como data.
 */
export function dataIncompleta(iso: string | null | undefined): boolean {
   if (!iso) return false;
   return !/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso < "1900-01-01";
}
