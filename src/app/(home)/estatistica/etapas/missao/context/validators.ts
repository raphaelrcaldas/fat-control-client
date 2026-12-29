import type {
   DraftEtapa,
   DraftHeavyCds,
   DraftPqd,
   DraftRevo,
   EtapaFormData,
} from "./types";
import { todayUtcIso } from "@/../utils/dateHandler";

/**
 * Janela da data da etapa, espelhando o guard do backend
 * (`validar_data_etapa` em `schemas/estatistica/etapa.py`): de 2020 até hoje.
 * Etapa registra voo que já aconteceu — data futura não existe por regra de
 * negócio. O piso acompanha o resto da estatística, que trata 2020 como
 * início; sem ele um deslize de digitação já gravou etapa no ano 0006.
 *
 * Data e horários da etapa são Zulu, então o teto é o dia **UTC**, não o
 * local: o voo que pousa depois das 21h de Brasília já tem data Zulu do dia
 * seguinte e precisa entrar. Calculado na hora do uso (não no carregamento do
 * módulo), para não envelhecer com a aba aberta depois da meia-noite Zulu.
 */
export const DATA_MIN = "2020-01-01";
export const dataMaxEtapa = (): string => todayUtcIso();

/**
 * Envelopes operacionais, mais restritos que os limites duros do banco (que
 * funcionam como rede de seguranca). Fonte unica: alimenta os erros de
 * `deriveFormErrors`, que travam o salvar, e os atributos min/max dos inputs.
 */
export const FIELD_LIMITS = {
   pousos: { min: 0, max: 20 },
   tow: { min: 52000, max: 87000 },
   pax: { min: 0, max: 84 },
   carga: { min: 0, max: 30000 },
   comb: { min: 1, max: 32767 },
   lub: { min: 0, max: 99.9 },
} as const;

type LimitKey = keyof typeof FIELD_LIMITS;

/** Erro por campo do formulario; `tvoo` e o tempo calculado de dep/arr. */
export type FormErrors = Partial<Record<keyof EtapaFormData | "tvoo", string>>;

/**
 * Erros de valor preenchido: aparecem enquanto se digita e deixam a etapa em
 * "verificar". Campo vazio nao entra aqui (ver `requiredFormErrors`).
 */
export function deriveFormErrors(
   form: EtapaFormData,
   tvoo: number
): FormErrors {
   const errs: FormErrors = {};

   // A comparação é de texto: sem exigir o formato antes, um ano de 5+
   // dígitos ("20260-01-01") ficaria entre DATA_MIN e hoje.
   if (form.data) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.data) || form.data < DATA_MIN) {
         errs.data = `Ano a partir de ${DATA_MIN.slice(0, 4)}.`;
      } else if (form.data > dataMaxEtapa()) {
         errs.data = "Posterior a hoje.";
      }
   }

   if (form.dep && form.arr) {
      if (form.dep === form.arr) {
         errs.arr = "Igual à decolagem.";
      } else if (tvoo === 0) {
         errs.arr = "Atravessa o dia (use 00:00).";
      } else if (tvoo % 5 !== 0) {
         errs.tvoo = "Múltiplo de 5 min.";
      }
   }

   for (const key of Object.keys(FIELD_LIMITS) as LimitKey[]) {
      const val = form[key];
      if (val == null) continue;
      const num = Number(val);
      if (Number.isNaN(num)) continue;
      // o rotulo do campo ja diz qual e; a mensagem cabe numa linha
      const { min, max } = FIELD_LIMITS[key];
      if (num < min) errs[key] = `Mínimo ${min.toLocaleString("pt-BR")}.`;
      else if (num > max) errs[key] = `Máximo ${max.toLocaleString("pt-BR")}.`;
   }

   return errs;
}

/**
 * Campos obrigatorios vazios. Separado de `deriveFormErrors` porque so e
 * exibido depois de um salvar recusado — a etapa recem-criada nao nasce
 * gritando.
 */
export function requiredFormErrors(form: EtapaFormData): FormErrors {
   const errs: FormErrors = {};
   if (!form.data) errs.data = "Obrigatório.";
   if (!form.anv) errs.anv = "Obrigatório.";
   for (const key of ["origem", "destino"] as const) {
      if (!form[key]) errs[key] = "Obrigatório.";
      else if (form[key].length < 4) errs[key] = "4 letras (ICAO).";
   }
   if (!form.dep) errs.dep = "Obrigatório.";
   if (!form.arr) errs.arr = "Obrigatório.";
   return errs;
}

/**
 * Um item PQD e valido com quantidade preenchida e >= 0.
 * `qtd === 0` e lancamento em branco: procedimento executado, nada largado.
 */
export function isPqdValid(p: DraftPqd): boolean {
   return p.qtd != null && p.qtd >= 0;
}

/** Um item REVO so e valido com combustivel transferido preenchido e >= 1. */
export function isRevoValid(r: DraftRevo): boolean {
   return r.combTransf != null && r.combTransf >= 1;
}

/**
 * Um lancamento de carga precisa de peso preenchido e >= 0.
 *
 * `peso === 0` e lancamento em branco (procedimento executado, nada
 * largado): sem largada nao existe ponto de impacto, entao dist/radial
 * tem que estar zerados. Com peso real a exigencia do ponto de impacto
 * continua valendo — dist >= 1 e radial 0..359.
 */
export function isHeavyCdsValid(h: DraftHeavyCds): boolean {
   if (h.peso == null || h.peso < 0) return false;
   if (h.peso === 0) return h.dist === 0 && h.radial === 0;
   return (
      h.dist != null &&
      h.dist >= 1 &&
      h.radial != null &&
      h.radial >= 0 &&
      h.radial <= 359
   );
}

/** Todos os especificos da etapa preenchidos (arrays vazios sao validos). */
export function selectEspecificosValid(etapa: DraftEtapa): boolean {
   return (
      etapa.pqd.every(isPqdValid) &&
      etapa.revo.every(isRevoValid) &&
      etapa.heavyCds.every(isHeavyCdsValid)
   );
}
