export const DATE_FORMAT_EXTENDED = {
   day: "2-digit" as const,
   month: "2-digit" as const,
   year: "2-digit" as const,
   hour: "2-digit" as const,
   minute: "2-digit" as const,
} as const;

export function isoStrToDate(isoStr: string): Date {
   const [yearStr, monthStr, dayStr] = isoStr.split("-");
   const year = parseInt(yearStr, 10);
   const month = parseInt(monthStr, 10) - 1; // meses em JS são 0-based
   const day = parseInt(dayStr, 10);

   return new Date(year, month, day);
}

export function isoDateToString(isoDate: string): string {
   if (!isoDate) return "";

   const date = new Date(isoDate);
   if (isNaN(date.getTime())) return "";

   const day = String(date.getUTCDate()).padStart(2, "0");
   const month = String(date.getUTCMonth() + 1).padStart(2, "0");
   const year = String(date.getUTCFullYear()).slice(-2);

   return `${day}/${month}/${year}`;
}

/**
 * Formata uma data/datetime ISO "naive" (sem fuso) para DD/MM/YY usando
 * APENAS parsing de string — totalmente imune a fuso horário.
 *
 * Use para campos `timestamp without time zone` do backend cujo valor é
 * hora-de-parede local (ex.: missão `afast`/`regres`, gerados pelo
 * DateTimePicker como `YYYY-MM-DDTHH:MM:SS` sem `Z`). Parsear esses valores
 * com `new Date()` + `getUTC*` (como `isoDateToString`) desloca o dia quando
 * há hora próxima da meia-noite; aqui o dia exibido é sempre exatamente o
 * dia armazenado. Aceita "YYYY-MM-DD" e "YYYY-MM-DDTHH:MM:SS".
 */
export function formatNaiveDate(iso: string | null | undefined): string {
   if (!iso) return "";
   const [year, month, day] = iso.split("T")[0].split("-");
   if (!year || !month || !day) return "";
   return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year.slice(-2)}`;
}

/**
 * Como `formatNaiveDate`, mas inclui a hora: "DD/MM/YY HH:MM" — parsing por
 * string puro, imune a fuso. Use para exibir datetime naive do backend com a
 * hora-de-parede local (ex.: missão `afast`/`regres`). Se não houver hora na
 * string, retorna só a data. Aceita "YYYY-MM-DDTHH:MM[:SS]" e "YYYY-MM-DD".
 */
export function formatNaiveDateTime(iso: string | null | undefined): string {
   if (!iso) return "";
   const [datePart, timePart = ""] = iso.split("T");
   const date = formatNaiveDate(datePart);
   if (!date) return "";
   const hm = timePart.slice(0, 5); // "HH:MM"
   return hm ? `${date} ${hm}` : date;
}

// Dias inclusivos entre duas datas ISO (espelha o backend: fim - inicio + 1).
// Retorna null se as datas forem inválidas ou o fim anteceder o início.
export function daysInclusive(isoStart: string, isoEnd: string): number | null {
   if (!isoStart || !isoEnd) return null;
   const start = isoStrToDate(isoStart);
   const end = isoStrToDate(isoEnd);
   if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
   const diff = Math.round((end.getTime() - start.getTime()) / 86_400_000);
   return diff < 0 ? null : diff + 1;
}

const MESES_ABREV = [
   "jan",
   "fev",
   "mar",
   "abr",
   "mai",
   "jun",
   "jul",
   "ago",
   "set",
   "out",
   "nov",
   "dez",
];

/**
 * Formata data ISO (YYYY-MM-DD) para "DD mmm" (ex.: "11 abr"), parsing por
 * string puro — imune a fuso. Use para exibir datas curtas com mês abreviado.
 */
export function formatDayMonthShort(iso: string | null | undefined): string {
   if (!iso) return "";
   const [, month, day] = iso.split("T")[0].split("-");
   if (!month || !day) return "";
   const mes = MESES_ABREV[parseInt(month, 10) - 1];
   if (!mes) return "";
   return `${day.padStart(2, "0")} ${mes}`;
}

export function isoDateToShort(isoDate: string): string {
   if (!isoDate) return "";

   const date = new Date(isoDate);
   if (isNaN(date.getTime())) return "";

   const day = String(date.getUTCDate()).padStart(2, "0");
   const month = String(date.getUTCMonth() + 1).padStart(2, "0");

   return `${day}/${month}`;
}

export function isoStrLocalToDate(localStr: string): Date | null {
   if (!localStr || typeof localStr !== "string") return null;

   const match = localStr
      .trim()
      .match(/^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{2}|\d{4})$/);
   if (!match) return null;

   const day = parseInt(match[1], 10);
   const month = parseInt(match[2], 10);
   let year = parseInt(match[3], 10);

   // interpretar ano com 2 dígitos como 20xx
   if (match[3].length === 2) year += 2000;

   // validações básicas de ranges
   if (month < 1 || month > 12) return null;
   if (day < 1 || day > 31) return null;

   const date = new Date(year, month - 1, day);

   // checar que o Date gerado corresponde aos componentes (p.ex. evita 31/02)
   if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
   )
      return null;

   return date;
}

export function dateIsIn(dateToCheck, dateStart, dateEnd) {
   const checkStart =
      dateToCheck.valueOf() >= isoStrToDate(dateStart).valueOf();
   const checkEnd = dateToCheck.valueOf() <= isoStrToDate(dateEnd).valueOf();

   return checkStart && checkEnd;
}

export function datasIguais(data1: Date, data2: Date) {
   return (
      data1.getDate() === data2.getDate() &&
      data1.getMonth() === data2.getMonth() &&
      data1.getFullYear() === data2.getFullYear()
   );
}

/**
 * Retorna o início da semana (segunda-feira, 00:00) da data informada
 */
export function getWeekStart(date: Date): Date {
   const d = new Date(date);
   const day = d.getDay();
   const diff = d.getDate() - day + (day === 0 ? -6 : 1);
   d.setDate(diff);
   d.setHours(0, 0, 0, 0);
   return d;
}

/**
 * Início do dia (00:00 no fuso local) como timestamp em ms.
 * Útil para comparar datas ignorando a hora.
 */
export function startOfDay(d: Date): number {
   return new Date(d.getFullYear(), d.getMonth(), d.getDate()).valueOf();
}

/**
 * Dias a partir de hoje até a data ISO (YYYY-MM-DD).
 * Negativo = data no passado, 0 = hoje. Compara apenas o dia (ignora horas).
 */
export function daysUntil(isoDate: string): number {
   const target = startOfDay(isoStrToDate(isoDate));
   const today = startOfDay(new Date());
   return Math.round((target - today) / 86_400_000);
}

// --- Helpers para datetime ISO (usados em OM) ---

/**
 * Converte data (YYYY-MM-DD) + hora (HH:mm) para ISO datetime string em UTC
 */
export function toIsoDatetime(date: string, time: string): string {
   if (!date || !time) return "";
   const [hours, minutes] = time.split(":");
   return `${date}T${hours.padStart(2, "0")}:${minutes.padStart(2, "0")}:00Z`;
}

/**
 * Soma (ou subtrai, com `minutes` negativo) minutos a um ISO datetime
 * (formato de `toIsoDatetime`: "YYYY-MM-DDTHH:MM:00Z"), virando dia/mês/ano
 * corretamente. O cálculo usa `Date` em UTC — seguro porque a entrada sempre
 * carrega o sufixo `Z` — e devolve no MESMO formato de `toIsoDatetime`.
 * "" para entrada vazia ou inválida.
 */
export function addMinutesToIsoDatetime(iso: string, minutes: number): string {
   if (!iso) return "";
   const date = new Date(iso);
   if (isNaN(date.getTime())) return "";
   date.setUTCMinutes(date.getUTCMinutes() + minutes);

   const year = date.getUTCFullYear();
   const month = String(date.getUTCMonth() + 1).padStart(2, "0");
   const day = String(date.getUTCDate()).padStart(2, "0");
   const hours = String(date.getUTCHours()).padStart(2, "0");
   const mins = String(date.getUTCMinutes()).padStart(2, "0");
   return `${year}-${month}-${day}T${hours}:${mins}:00Z`;
}

/**
 * Extrai data (YYYY-MM-DD) de ISO datetime
 */
export function extractDate(isoDatetime: string): string {
   if (!isoDatetime) return "";
   return isoDatetime.split("T")[0];
}

/**
 * Extrai hora (HH:mm) de ISO datetime
 */
export function extractTime(isoDatetime: string): string {
   if (!isoDatetime) return "";
   const timePart = isoDatetime.split("T")[1];
   if (!timePart) return "";
   return timePart.substring(0, 5); // HH:mm
}

/**
 * Converte string HH:mm para minutos (int)
 */
export function timeToMinutes(time: string): number {
   if (!time) return 0;
   const [hours, minutes] = time.split(":").map(Number);
   return (hours || 0) * 60 + (minutes || 0);
}

/**
 * Converte o texto de uma DURACAO digitada em minutos. Aceita "1:30",
 * "01:30", "130"/"0130" (h + mm, util no teclado numerico do celular, que
 * nao tem ":") e "90" (1 ou 2 digitos = minutos). Vazio vale 0.
 * Retorna `null` quando o texto nao e uma duracao valida (minutos >= 60,
 * letras, formato incompleto como "1:").
 */
export function parseDuracao(texto: string): number | null {
   const t = texto.trim();
   if (t === "") return 0;
   const comDoisPontos = /^(\d{1,2}):(\d{2})$/.exec(t);
   const soDigitos = /^(\d{1,2})(\d{2})$/.exec(t);
   const hm = comDoisPontos ?? soDigitos;
   if (hm) {
      const m = Number(hm[2]);
      return m < 60 ? Number(hm[1]) * 60 + m : null;
   }
   if (/^\d{1,2}$/.test(t)) return Number(t);
   return null;
}

/**
 * Converte horas ACUMULADAS digitadas ("1234:05") em minutos. Ao contrário de
 * `parseDuracao`, aceita até 5 dígitos de hora e exige os dois pontos: sem
 * eles "1234" poderia ser 1234 h ou 12:34. `null` quando não casa (vazio
 * inclusive).
 */
export function parseHorasAcumuladas(texto: string): number | null {
   const hm = /^(\d{1,5}):([0-5]\d)$/.exec(texto.trim());
   return hm ? Number(hm[1]) * 60 + Number(hm[2]) : null;
}

/**
 * Converte minutos (int) para string HH:mm
 */
export function minutesToTime(minutes: number): string {
   if (!minutes || minutes < 0) return "00:00";
   const h = Math.floor(minutes / 60);
   const m = minutes % 60;
   return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

/**
 * Arredonda hora (HH:mm) para o múltiplo de 5 minutos mais próximo.
 * 23:58 não vira 00:00 (mudaria de dia silenciosamente): trava em 23:55.
 */
export function roundTimeToFiveMinutes(time: string): string {
   if (!time) return time;
   const [hours, minutes] = time.split(":").map(Number);
   const roundedMinutes = Math.round(minutes / 5) * 5;
   if (roundedMinutes === 60 && hours === 23) return "23:55";
   const finalMinutes = roundedMinutes === 60 ? 0 : roundedMinutes;
   const finalHours = roundedMinutes === 60 ? hours + 1 : hours;
   return `${String(finalHours).padStart(2, "0")}:${String(finalMinutes).padStart(2, "0")}`;
}

/**
 * Calcula tempo de voo entre dois datetimes ISO
 * Retorna minutos
 */
export function calcularTempoVooMinutos(dtDep: string, dtArr: string): number {
   if (!dtDep || !dtArr) return 0;
   const dep = new Date(dtDep).getTime();
   const arr = new Date(dtArr).getTime();
   const diffMs = arr - dep;
   return Math.max(0, Math.round(diffMs / 60000));
}

/**
 * Formata data ISO para DD/MM/YYYY (ano completo com 4 dígitos)
 */
export function formatDateFull(isoDateTime: string | null): string {
   if (!isoDateTime) return "";
   const date = new Date(isoDateTime);
   const day = String(date.getUTCDate()).padStart(2, "0");
   const month = String(date.getUTCMonth() + 1).padStart(2, "0");
   const year = date.getUTCFullYear();
   return `${day}/${month}/${year}`;
}

/**
 * Extrai hora no formato HH:MM de um datetime ISO (em UTC)
 * Alternativa usando Date para casos que precisam de manipulação de timezone
 */
export function formatTimeUTC(isoDateTime: string): string {
   if (!isoDateTime) return "";
   const date = new Date(isoDateTime);
   const hours = String(date.getUTCHours()).padStart(2, "0");
   const minutes = String(date.getUTCMinutes()).padStart(2, "0");
   return `${hours}:${minutes}`;
}

/**
 * Extrai HH:MM de uma string de hora no formato HH:MM:SS (vindo do banco)
 */
export function formatTime(timeStr: string): string {
   return timeStr.slice(0, 5);
}

/**
 * Formata data ISO para DDMMYY (sem separadores, usado para identificação de OM).
 * O ano vai com 2 digitos de proposito: esse trecho compoe o numero da Ordem de
 * Missao (`numero/ORG/DDMMYY`), que ja saiu estampado em documentos emitidos —
 * alargar para 4 digitos mudaria o identificador. Para 4 digitos use
 * `todayDateStamp()`.
 */
export function formatDateForDisplay(dateStr: string): string {
   if (!dateStr) return "";
   const datePart = dateStr.split("T")[0];
   const [year, month, day] = datePart.split("-");
   if (!year || !month || !day) return "";
   return `${day}${month}${year.slice(-2)}`;
}

/**
 * Converte Date para formato ISO (YYYY-MM-DD) no fuso local
 */
export function dateToIso(d: Date): string {
   const y = d.getFullYear();
   const m = String(d.getMonth() + 1).padStart(2, "0");
   const day = String(d.getDate()).padStart(2, "0");
   return `${y}-${m}-${day}`;
}

// Formato ISO estrito (yyyy-mm-dd) E data de calendário real: a regex sozinha
// aceita "2026-02-30". `T00:00` (sem `Z`) força fuso local, casando com
// `dateToIso`: uma data que "rola" (2026-02-30 -> 2026-03-02) não bate mais
// com `raw`. O piso de ano é explícito: o input emite "0002-06-01" enquanto o
// ano é digitado, e sem o piso a rejeição dependeria de `dateToIso` não
// completar o ano com zeros.
const DATA_ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const DATA_ISO_MIN = "1900-01-01";

/** Data ISO completa e válida (yyyy-mm-dd), a única forma que pode ir à URL. */
export function isDataIsoValida(raw: string): boolean {
   if (!DATA_ISO_RE.test(raw) || raw < DATA_ISO_MIN) return false;
   return dateToIso(new Date(`${raw}T00:00`)) === raw;
}

/**
 * Retorna data de hoje em formato ISO (YYYY-MM-DD) no fuso local
 */
export function todayIso(): string {
   return dateToIso(new Date());
}

/**
 * Soma (ou subtrai, com `years` negativo) anos a uma data ISO (YYYY-MM-DD)
 * usando apenas o calendário local — imune a fuso, ao contrário de
 * `new Date(iso).toISOString()`, que pode deslocar o dia. Retorna "" se a
 * entrada for vazia ou inválida.
 */
export function addYearsIso(iso: string, years: number): string {
   if (!iso) return "";
   const d = isoStrToDate(iso.split("T")[0]);
   if (isNaN(d.getTime())) return "";
   d.setFullYear(d.getFullYear() + years);
   return dateToIso(d);
}

/**
 * Formata período entre duas datas ISO (YYYY-MM-DD):
 *   - mesma data: "DD/MM/YY"
 *   - intervalo: "DD/MM → DD/MM/YY"
 */
export function formatPeriodo(date_start: string, date_end: string): string {
   const ini = isoStrToDate(date_start);
   const fim = isoStrToDate(date_end);
   const d1 = String(ini.getDate()).padStart(2, "0");
   const m1 = String(ini.getMonth() + 1).padStart(2, "0");
   const d2 = String(fim.getDate()).padStart(2, "0");
   const m2 = String(fim.getMonth() + 1).padStart(2, "0");
   const y = String(fim.getFullYear()).slice(-2);
   if (date_start === date_end) return `${d1}/${m1}/${y}`;
   return `${d1}/${m1} → ${d2}/${m2}/${y}`;
}

/**
 * Formata período sem ano (apenas dia/mês):
 *   - mesma data: "DD/MM"
 *   - intervalo: "DD/MM → DD/MM"
 */
export function formatPeriodoSemAno(
   date_start: string,
   date_end: string
): string {
   const ini = isoStrToDate(date_start);
   const fim = isoStrToDate(date_end);
   const d1 = String(ini.getDate()).padStart(2, "0");
   const m1 = String(ini.getMonth() + 1).padStart(2, "0");
   const d2 = String(fim.getDate()).padStart(2, "0");
   const m2 = String(fim.getMonth() + 1).padStart(2, "0");
   if (date_start === date_end) return `${d1}/${m1}`;
   return `${d1}/${m1} → ${d2}/${m2}`;
}

/**
 * Retorna o mês anterior ao atual no formato "YYYY-MM"
 */
export function previousMonthInput(): string {
   const now = new Date();
   const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
   const y = d.getFullYear();
   const m = String(d.getMonth() + 1).padStart(2, "0");
   return `${y}-${m}`;
}

/**
 * Formata data ISO (YYYY-MM-DD) para "MM/YYYY"
 */
export function formatMesAno(isoDate: string | null | undefined): string {
   if (!isoDate) return "";
   const [year, month] = isoDate.split("T")[0].split("-");
   if (!year || !month) return "";
   return `${month}/${year}`;
}

/**
 * Converte data ISO (YYYY-MM-DD) para valor de <input type="month"> (YYYY-MM)
 */
export function isoToMonthInput(isoDate: string | null | undefined): string {
   if (!isoDate) return "";
   const [year, month] = isoDate.split("T")[0].split("-");
   if (!year || !month) return "";
   return `${year}-${month}`;
}

/**
 * Converte valor de <input type="month"> (YYYY-MM) para data ISO (YYYY-MM-01)
 */
export function monthInputToIso(monthValue: string): string {
   if (!monthValue) return "";
   return `${monthValue}-01`;
}

/**
 * Separa um valor de mês ("YYYY-MM") em ano e mês.
 */
export function splitMonthInput(monthValue: string): {
   ano: string;
   mes: string;
} {
   const [ano = "", mes = ""] = (monthValue || "").split("-");
   return { ano, mes };
}

/**
 * Junta ano e mês num valor de mês ("YYYY-MM"); retorna "" se algum faltar.
 */
export function joinMonthInput(ano: string, mes: string): string {
   return ano && mes ? `${ano}-${mes}` : "";
}

/**
 * Formata ISO datetime para DD/MM HH:mm (horário local), sem ano.
 * Mesma normalização de fuso de formatDateTime (trata naive como UTC).
 */
export function formatDateTimeShort(
   isoDatetime: string | null | undefined
): string {
   if (!isoDatetime) return "";
   const normalized = isoDatetime.endsWith("Z")
      ? isoDatetime
      : isoDatetime + "Z";
   const date = new Date(normalized);
   if (isNaN(date.getTime())) return "";
   const day = String(date.getDate()).padStart(2, "0");
   const month = String(date.getMonth() + 1).padStart(2, "0");
   const hours = String(date.getHours()).padStart(2, "0");
   const minutes = String(date.getMinutes()).padStart(2, "0");
   return `${day}/${month} ${hours}:${minutes}`;
}

/**
 * Formata ISO datetime para DD/MM/YYYY HH:mm (horário local)
 * Retorna null se inválido ou ausente
 */
export function formatDateTime(
   isoDatetime: string | null | undefined
): string | null {
   if (!isoDatetime) return null;
   const normalized = isoDatetime.endsWith("Z")
      ? isoDatetime
      : isoDatetime + "Z";
   const date = new Date(normalized);
   if (isNaN(date.getTime())) return null;
   const day = String(date.getDate()).padStart(2, "0");
   const month = String(date.getMonth() + 1).padStart(2, "0");
   const year = date.getFullYear();
   const hours = String(date.getHours()).padStart(2, "0");
   const minutes = String(date.getMinutes()).padStart(2, "0");
   return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Tempo relativo curto ("agora", "há 5 min", "há 2 h", "há 3 d") até 7 dias;
 * depois disso cai na data curta (`isoDateToString`). Mesma normalização de
 * fuso de `formatDateTime` (naive do backend representa UTC).
 */
export function formatRelativeTime(
   isoDatetime: string | null | undefined
): string | null {
   if (!isoDatetime) return null;
   const hasTz = /([zZ]|[+-]\d{2}:?\d{2})$/.test(isoDatetime);
   const date = new Date(hasTz ? isoDatetime : isoDatetime + "Z");
   if (isNaN(date.getTime())) return null;

   const diffMin = Math.floor((Date.now() - date.getTime()) / 60_000);
   if (diffMin < 1) return "agora";
   if (diffMin < 60) return `há ${diffMin} min`;
   const diffH = Math.floor(diffMin / 60);
   if (diffH < 24) return `há ${diffH} h`;
   const diffD = Math.floor(diffH / 24);
   if (diffD <= 7) return `há ${diffD} d`;
   return isoDateToString(dateToIso(date));
}

/**
 * Formata ISO datetime para "DD/MM/YY HH:MM:SS" (horário local), com segundos.
 * Mesma normalização de fuso de formatDateTime (trata naive como UTC). Use para
 * logs/auditoria onde o segundo importa para desambiguar registros próximos.
 */
export function formatDateTimeFull(
   isoDatetime: string | null | undefined
): string {
   if (!isoDatetime) return "";
   const normalized = isoDatetime.endsWith("Z")
      ? isoDatetime
      : isoDatetime + "Z";
   const date = new Date(normalized);
   if (isNaN(date.getTime())) return "";
   const day = String(date.getDate()).padStart(2, "0");
   const month = String(date.getMonth() + 1).padStart(2, "0");
   const year = String(date.getFullYear()).slice(-2);
   const hours = String(date.getHours()).padStart(2, "0");
   const minutes = String(date.getMinutes()).padStart(2, "0");
   const seconds = String(date.getSeconds()).padStart(2, "0");
   return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

/**
 * Quebra formatDateTimeFull nas partes que um layout pode esconder por
 * breakpoint: "24/07", "/26", "16:51" e ":17". Use quando a coluna é estreita —
 * ano e segundos são os primeiros a sair, nessa ordem.
 * Datetime inválido/ausente devolve todas as partes vazias.
 */
export function formatDateTimeFullParts(
   isoDatetime: string | null | undefined
): { dayMonth: string; year: string; hourMinute: string; seconds: string } {
   const full = formatDateTimeFull(isoDatetime);
   if (!full) return { dayMonth: "", year: "", hourMinute: "", seconds: "" };
   const [date, time] = full.split(" ");
   const [day, month, year] = date.split("/");
   const [hour, minute, seconds] = time.split(":");
   return {
      dayMonth: `${day}/${month}`,
      year: `/${year}`,
      hourMinute: `${hour}:${minute}`,
      seconds: `:${seconds}`,
   };
}

/**
 * Retorna o instante atual formatado como "DD/MM/YYYY HH:MM" (horário local).
 * Use para carimbar "verificado em" em telas/exports.
 */
export function nowDateTimeBR(): string {
   const now = new Date();
   const day = String(now.getDate()).padStart(2, "0");
   const month = String(now.getMonth() + 1).padStart(2, "0");
   const year = now.getFullYear();
   const hours = String(now.getHours()).padStart(2, "0");
   const minutes = String(now.getMinutes()).padStart(2, "0");
   return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Retorna a data de hoje no formato DDMMYYYY, sem separadores (ano com 4
 * dígitos). Use para carimbar nome de arquivo de export quando não houver um
 * nome vindo do servidor (ex.: header `Content-Disposition` ausente).
 */
export function todayDateStamp(): string {
   const now = new Date();
   const day = String(now.getDate()).padStart(2, "0");
   const month = String(now.getMonth() + 1).padStart(2, "0");
   const year = now.getFullYear();
   return `${day}${month}${year}`;
}

/** Soma dias preservando a data no fuso local. */
export function addDays(date: Date, days: number): Date {
   return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Milissegundos em um dia, usado em diferenças entre datas normalizadas. */
export const MS_PER_DAY = 86_400_000;

/** Formata uma data local como DD/MM. */
export function dateToDayMonth(date: Date): string {
   return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
   });
}

const DIAS_SEMANA = [
   "Domingo",
   "Segunda",
   "Terça",
   "Quarta",
   "Quinta",
   "Sexta",
   "Sábado",
];

/**
 * "AAAA-MM-DD" → "Domingo, 20/09/2026". Monta a data no fuso local a partir
 * dos números, sem `new Date(iso)`, que leria a string como UTC e voltaria um
 * dia no Brasil.
 */
export function formatDiaSemana(iso: string): string {
   const [ano, mes, dia] = iso.split("T")[0].split("-").map(Number);
   if (!ano || !mes || !dia) return "";
   const semana = DIAS_SEMANA[new Date(ano, mes - 1, dia).getDay()];
   return `${semana}, ${String(dia).padStart(2, "0")}/${String(mes).padStart(
      2,
      "0"
   )}/${ano}`;
}

/** Instante (Date ou epoch ms) para "HH:MM" no horário local. */
export function formatHoraLocal(instante: Date | number): string {
   const date = new Date(instante);
   const hours = String(date.getHours()).padStart(2, "0");
   const minutes = String(date.getMinutes()).padStart(2, "0");
   return `${hours}:${minutes}`;
}
