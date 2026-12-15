/**
 * Derivações puras do resumo do custo gravado da missão (`missao.custos`),
 * para o gatilho do cabeçalho, a prévia e o painel de memória de cálculo.
 *
 * Regra da funcionalidade: o client **não faz conta**. Todo valor exibido vem
 * pronto da API (`total`, `por_situacao[].total`, `combinacao.total`,
 * `parcela.total`…); aqui só se agrupa, ordena e formata. O acréscimo de um
 * pernoite (`pernoite.acrescimo`) é informativo e nunca é somado: ele aparece
 * como a parcela `acrescimo_pernoite`.
 *
 * Os textos de situação do cache ("Dados da missão mudaram após o cálculo"…)
 * não moram aqui: vêm de `SituacaoCustoAviso` / `textoSituacaoCusto`.
 */
import type {
   CustoCombinacaoPernoiteOut,
   CustoMilitarOut,
   CustoParcelaOut,
   CustoPernoiteResumoOut,
   MissaoCustos,
   MissaoCustosComValores,
   Pernoite,
   SitMissao,
   SituacaoCusto,
   TipoParcelaCusto,
} from "services/routes/cegep/missoes";
import { SITUACAO_CONFIG } from "@/constants/cegep/situacoes";
import { realCurrency } from "utils/financeiro";
import { formatDateTime, isoDateToShort } from "utils/dateHandler";
import {
   getSituacaoConfig,
   type SituacaoConfig,
} from "../../registros/components/useSituacaoConfig";
import { coresPorCidade, type CorCidade } from "../../coresPernoites";

// ============ Textos fixos ============

/**
 * Textos fixos da funcionalidade. Vocabulário: nunca "pago"/"pagamento" — o
 * sistema não registra pagamento; use "valores apurados" e "dias 13/11 a
 * 19/11".
 */
export const TEXTOS_CUSTO = {
   titulo: "Custo da missão",
   /** Gatilho no cache inválido (desktop). */
   indisponivel: "Custo indisponível",
   /** Nome acessível do gatilho no cache inválido: "Custo da missão: indisponível". */
   indisponivelNome: "indisponível",
   /** Prévia e painel no cache inválido, abaixo do aviso de situação. */
   semValores: "Não dá para mostrar valores enquanto o cache estiver inválido.",
   semPernoites: "Missão sem pernoites: não há valores apurados.",
   /** Cache legado (v1): há o valor, mas não a memória por dia. */
   semDetalhe: "Cálculo antigo, sem detalhe por dia.",
   /** Ressalva do grupo Comissionado, em texto discreto e sempre visível. */
   ressalvaComissionado: "Conta para a meta, não gera diária por esta missão",
   memoriaCompleta: "Memória completa",
   memoriaCalculo: "Memória de cálculo",
   /** Volta do detalhe de um militar para a lista ("‹ Todos"). */
   todos: "Todos",
   porSituacao: "Por situação",
   porPernoite: "Por pernoite",
   /** Valor por militar de uma combinação com mais de um: "R$ 2.660,00 cada". */
   cada: "cada",
   totalMissao: "Total da missão",
   acrescimoDeslocamento: "Acréscimo de deslocamento",
   /** Pernoite cuja cidade calculada não é mais a de nenhum pernoite. */
   cidadeAlterada: "Cidade alterada após o cálculo",
   fechar: "Fechar",
} as const;

/** Nome acessível do painel aberto no detalhe de um militar. */
export function rotuloMemoriaDe(identificacao: string): string {
   return `${TEXTOS_CUSTO.memoriaCalculo} de ${identificacao}`;
}

/** "Valores apurados em 30/11/2026 15:02", ou `null` sem data (legado). */
export function textoApuradoEm(calculadoEm: string | null): string | null {
   const quando = formatDateTime(calculadoEm);
   return quando ? `Valores apurados em ${quando}` : null;
}

// ============ Formatação ============

/** Valor cheio em reais: "R$ 13.354,40" (espaço não separável após R$). */
export function valorCheio(valor: number): string {
   return realCurrency(valor);
}

const UMA_CASA = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/**
 * Valor compacto para caber no cabeçalho: "R$ 13,4 mil", "R$ 1,2 mi". Abaixo
 * de mil, o valor cheio ("R$ 334,16"), que já é curto. Arredonda para uma
 * casa; nunca use o compacto sem o cheio disponível (title/prévia).
 */
export function valorCompacto(valor: number): string {
   const mil = Math.round(Math.abs(valor) / 100) / 10;
   if (Math.abs(valor) < 1000) return realCurrency(valor);
   const sinal = valor < 0 ? "-" : "";
   if (mil < 1000) return `${sinal}R$ ${UMA_CASA.format(mil)} mil`;
   const mi = Math.round(Math.abs(valor) / 100_000) / 10;
   return `${sinal}R$ ${UMA_CASA.format(mi)} mi`;
}

/**
 * Faixa de datas "DD/MM a DD/MM" ("DD/MM" se for um dia só); `null` se faltar
 * uma das pontas (legado, sem dia apurado).
 */
export function faixaDias(
   ini: string | null,
   fim: string | null
): string | null {
   if (!ini || !fim) return null;
   const a = isoDateToShort(ini);
   const b = isoDateToShort(fim);
   if (!a || !b) return null;
   return ini === fim ? a : `${a} a ${b}`;
}

/** "dias 13/11 a 19/11" ou "dia 22/11"; `null` sem faixa. */
export function textoDiasContados(
   ini: string | null,
   fim: string | null
): string | null {
   const faixa = faixaDias(ini, fim);
   if (!faixa) return null;
   return ini === fim ? `dia ${faixa}` : `dias ${faixa}`;
}

/** "Recife, PE", ou o aviso de cidade alterada quando a API manda `null`. */
function textoCidade(cidade: CustoPernoiteResumoOut["cidade"]): string {
   return cidade ? `${cidade.nome}, ${cidade.uf}` : TEXTOS_CUSTO.cidadeAlterada;
}

/** Rótulo da situação do militar ("Comissionado", "Diária", "Grat Rep"). */
export function rotuloSituacao(sit: SitMissao): string {
   return SITUACAO_CONFIG[sit].label;
}

/** Ressalva do grupo, só no Comissionado. */
function ressalvaSituacao(sit: SitMissao): string | null {
   return sit === "c" ? TEXTOS_CUSTO.ressalvaComissionado : null;
}

function plural(n: number, um: string, varios: string): string {
   return n === 1 ? um : varios;
}

/**
 * Conta de uma parcela, em texto: "7 diárias × R$ 380,00",
 * "1 meia diária × R$ 190,00", "8 dias de gratificação × R$ 119,76" ou
 * "Acréscimo de deslocamento". O `valor_unit` já vem com o fator.
 */
function textoParcela(parcela: CustoParcelaOut): string {
   const unit = realCurrency(parcela.valor_unit);
   const n = parcela.qtd;
   switch (parcela.tipo) {
      case "diaria":
         return `${n} ${plural(n, "diária", "diárias")} × ${unit}`;
      case "meia_diaria":
         return `${n} ${plural(n, "meia diária", "meias diárias")} × ${unit}`;
      case "gratificacao":
         return `${n} ${plural(n, "dia", "dias")} de gratificação × ${unit}`;
      case "acrescimo_pernoite":
         return TEXTOS_CUSTO.acrescimoDeslocamento;
   }
}

// ============ Estado derivado ============

/**
 * `invalido`: cache com `estrutura_invalida` — nada de valor em lugar nenhum.
 * `semPernoites`: missão sem pernoites — total zero, nada a detalhar.
 * `comValores`: o caso normal (inclui legado e os avisos âmbar).
 */
export type EstadoCusto = "invalido" | "semPernoites" | "comValores";

/** Afunila o tipo para o ramo com valores. */
export function temValores(
   custos: MissaoCustos
): custos is MissaoCustosComValores {
   return custos.situacao !== "estrutura_invalida";
}

/** Regra única do estado com valores: com ou sem pernoites. */
function estadoComValores(
   custos: MissaoCustosComValores
): Exclude<EstadoCusto, "invalido"> {
   return custos.pernoites.length === 0 ? "semPernoites" : "comValores";
}

export function estadoCusto(custos: MissaoCustos): EstadoCusto {
   return temValores(custos) ? estadoComValores(custos) : "invalido";
}

// ============ Militar e grupos por situação ============

/** Militar pronto para `CustoMilitarLinha`. */
export interface MilitarCusto {
   userId: number;
   /** Como vem da API ("2s"); exiba com `uppercase`. */
   posto: string;
   nomeGuerra: string;
   /** "2S BRITO", já em caixa alta — para `title` e `aria-label`. */
   identificacao: string;
   sit: SitMissao;
   totalTexto: string;
}

function militarCusto(m: CustoMilitarOut): MilitarCusto {
   return {
      userId: m.user_id,
      posto: m.p_g,
      nomeGuerra: m.nome_guerra,
      identificacao: `${m.p_g} ${m.nome_guerra}`.toUpperCase(),
      sit: m.sit,
      totalTexto: realCurrency(m.total),
   };
}

/** Bloco de uma situação na prévia/painel; cabeçalho vindo de `por_situacao`. */
export interface GrupoSituacaoCusto {
   sit: SitMissao;
   /** Cores dos chips da seção Militares (`getSituacaoConfig`). */
   cores: SituacaoConfig;
   /** "Comissionado · 3 · R$ 11.115,00". */
   cabecalho: string;
   /** Ressalva do Comissionado; `null` nos demais. */
   ressalva: string | null;
   /** Militares do grupo, na ordem recebida (antiguidade). */
   militares: MilitarCusto[];
}

export function gruposPorSituacao(
   custos: MissaoCustosComValores
): GrupoSituacaoCusto[] {
   return custos.por_situacao.map((g) => {
      return {
         sit: g.sit,
         cores: getSituacaoConfig(g.sit),
         cabecalho: `${rotuloSituacao(g.sit)} · ${g.qtd} · ${realCurrency(g.total)}`,
         ressalva: ressalvaSituacao(g.sit),
         militares: custos.militares
            .filter((m) => m.sit === g.sit)
            .map(militarCusto),
      };
   });
}

// ============ Resumo (gatilho e prévia) ============

export interface ResumoCustoInvalido {
   estado: "invalido";
   situacao: "estrutura_invalida";
}

export interface ResumoCustoComValores {
   estado: Exclude<EstadoCusto, "invalido">;
   situacao: Exclude<SituacaoCusto, "estrutura_invalida">;
   /** "R$ 13.354,40". */
   totalTexto: string;
   /** "Valores apurados em …", ou `null` (legado). */
   apuradoEm: string | null;
   grupos: GrupoSituacaoCusto[];
}

export type ResumoCusto = ResumoCustoInvalido | ResumoCustoComValores;

/** Tudo o que o gatilho e a prévia precisam, a partir de `missao.custos`. */
export function resumoCusto(custos: MissaoCustos): ResumoCusto {
   if (!temValores(custos)) {
      return { estado: "invalido", situacao: "estrutura_invalida" };
   }
   return {
      estado: estadoComValores(custos),
      situacao: custos.situacao,
      totalTexto: realCurrency(custos.total),
      apuradoEm: textoApuradoEm(custos.calculado_em),
      grupos: gruposPorSituacao(custos),
   };
}

/**
 * Texto do gatilho: `cheio` no desktop, `compacto` onde o espaço aperta. No
 * inválido, os dois são "Custo indisponível" (sem valor nenhum).
 */
export function textoGatilho(custos: MissaoCustos): {
   cheio: string;
   compacto: string;
} {
   if (!temValores(custos)) {
      return {
         cheio: TEXTOS_CUSTO.indisponivel,
         compacto: TEXTOS_CUSTO.indisponivel,
      };
   }
   return {
      cheio: realCurrency(custos.total),
      compacto: valorCompacto(custos.total),
   };
}

// ============ Parcelas e combinações ============

/** Uma linha da memória de cálculo. */
export interface ParcelaCusto {
   tipo: TipoParcelaCusto;
   /** "7 diárias × R$ 380,00" / "Acréscimo de deslocamento". */
   conta: string;
   /**
    * Faixa da parcela ("20/11 a 21/11"); `null` no acréscimo e quando é a
    * mesma faixa dos dias contados da combinação (já mostrada acima dela).
    */
   periodo: string | null;
   totalTexto: string;
}

export function parcelaCusto(p: CustoParcelaOut): ParcelaCusto {
   return {
      tipo: p.tipo,
      conta: textoParcela(p),
      periodo: faixaDias(p.data_ini, p.data_fim),
      totalTexto: realCurrency(p.total),
   };
}

/** Parcelas de uma combinação, sem repetir a faixa igual à dos dias contados. */
function parcelasDaCombinacao(
   comb: CustoCombinacaoPernoiteOut
): ParcelaCusto[] {
   const faixaContada = faixaDias(comb.dia_ini, comb.dia_fim);
   return comb.parcelas.map((p) => {
      const parcela = parcelaCusto(p);
      return parcela.periodo === faixaContada
         ? { ...parcela, periodo: null }
         : parcela;
   });
}

// ============ Detalhe do militar (painel) ============

/** Um pernoite do ponto de vista de um militar (a combinação dele). */
export interface PernoiteDoMilitar {
   pernoiteId: number;
   /** "Recife, PE" ou `TEXTOS_CUSTO.cidadeAlterada`. */
   cidade: string;
   cidadeConhecida: boolean;
   /** Período do pernoite: "13/11 a 20/11". */
   periodo: string;
   /** Dias contados para o militar: "dias 13/11 a 19/11"; `null` no legado. */
   diasContados: string | null;
   /** Valor do militar neste pernoite (`combinacao.subtotal`). */
   subtotalTexto: string;
   /** Vazio no legado (ver `DetalheMilitarCusto.semDetalhe`). */
   parcelas: ParcelaCusto[];
}

export interface DetalheMilitarCusto {
   militar: MilitarCusto;
   rotuloSituacao: string;
   ressalva: string | null;
   /** Cache legado: sem parcelas nem faixa de dias. */
   semDetalhe: boolean;
   /** Pernoites na ordem recebida; só os que têm a combinação do militar. */
   pernoites: PernoiteDoMilitar[];
   /**
    * Acréscimo de deslocamento da missão para o militar, quando > 0. Só o
    * número — no legado pode aparecer até em grat rep; não rotular como regra.
    */
   acrescimoMissao: {
      rotulo: string;
      totalTexto: string;
   } | null;
}

function pernoiteDoMilitar(
   p: CustoPernoiteResumoOut,
   comb: CustoCombinacaoPernoiteOut
): PernoiteDoMilitar {
   return {
      pernoiteId: p.id,
      cidade: textoCidade(p.cidade),
      cidadeConhecida: p.cidade !== null,
      periodo: faixaDias(p.data_ini, p.data_fim) ?? "",
      diasContados: textoDiasContados(comb.dia_ini, comb.dia_fim),
      subtotalTexto: realCurrency(comb.subtotal),
      parcelas: parcelasDaCombinacao(comb),
   };
}

/** Memória de cálculo de um militar; `null` se o `userId` não estiver lá. */
export function detalheMilitar(
   custos: MissaoCustosComValores,
   userId: number
): DetalheMilitarCusto | null {
   const m = custos.militares.find((x) => x.user_id === userId);
   if (!m) return null;
   const pernoites: PernoiteDoMilitar[] = [];
   for (const p of custos.pernoites) {
      const comb = p.combinacoes.find((c) => c.chave === m.chave);
      if (comb) pernoites.push(pernoiteDoMilitar(p, comb));
   }
   return {
      militar: militarCusto(m),
      rotuloSituacao: rotuloSituacao(m.sit),
      ressalva: ressalvaSituacao(m.sit),
      semDetalhe: custos.legado,
      pernoites,
      acrescimoMissao:
         m.acrescimo_missao > 0
            ? {
                 rotulo: TEXTOS_CUSTO.acrescimoDeslocamento,
                 totalTexto: realCurrency(m.acrescimo_missao),
              }
            : null,
   };
}

// ============ Por pernoite (painel) ============

export interface CombinacaoCusto {
   chave: string;
   qtd: number;
   /** "3 × 2S · Comissionado" (posto já em caixa alta). */
   rotulo: string;
   diasContados: string | null;
   /** Por militar. */
   subtotalTexto: string;
   /** Da combinação inteira (`subtotal × qtd`, vindo da API). */
   totalTexto: string;
   parcelas: ParcelaCusto[];
}

export interface PernoiteCusto {
   pernoiteId: number;
   cidade: string;
   cidadeConhecida: boolean;
   periodo: string;
   totalTexto: string;
   combinacoes: CombinacaoCusto[];
}

function combinacaoCusto(c: CustoCombinacaoPernoiteOut): CombinacaoCusto {
   return {
      chave: c.chave,
      qtd: c.qtd,
      rotulo: `${c.qtd} × ${c.p_g.toUpperCase()} · ${rotuloSituacao(c.sit)}`,
      diasContados: textoDiasContados(c.dia_ini, c.dia_fim),
      subtotalTexto: realCurrency(c.subtotal),
      totalTexto: realCurrency(c.total),
      parcelas: parcelasDaCombinacao(c),
   };
}

/** Os pernoites do cache, na ordem recebida, com as combinações. */
export function pernoitesCusto(
   custos: MissaoCustosComValores
): PernoiteCusto[] {
   return custos.pernoites.map((p) => ({
      pernoiteId: p.id,
      cidade: textoCidade(p.cidade),
      cidadeConhecida: p.cidade !== null,
      periodo: faixaDias(p.data_ini, p.data_fim) ?? "",
      totalTexto: realCurrency(p.total),
      combinacoes: p.combinacoes.map(combinacaoCusto),
   }));
}

/** Acréscimo da missão por situação (só os grupos com valor > 0). */
export interface AcrescimoSituacao {
   sit: SitMissao;
   rotuloSituacao: string;
   totalTexto: string;
}

/**
 * Acréscimo de deslocamento da missão, por grupo, como vem de
 * `por_situacao[].acrescimo` — sem somar os grupos.
 */
export function acrescimosMissao(
   custos: MissaoCustosComValores
): AcrescimoSituacao[] {
   return custos.por_situacao
      .filter((g) => g.acrescimo > 0)
      .map((g) => ({
         sit: g.sit,
         rotuloSituacao: rotuloSituacao(g.sit),
         totalTexto: realCurrency(g.acrescimo),
      }));
}

// ============ Cores de cidade ============

/**
 * Cor de cada pernoite do resumo (por `pernoiteId`), a mesma da faixa de
 * período da página: casa pelo `id` com os pernoites atuais da missão e usa
 * `coresPorCidade`. Pernoite que não existe mais (dados alterados) ou cuja
 * cidade calculada mudou (`cidade === null`) fica fora do mapa — use um tom
 * neutro.
 */
export function coresPernoitesCusto(
   custos: MissaoCustosComValores,
   pernoitesMissao: Pick<
      Pernoite,
      "id" | "data_ini" | "data_fim" | "cidade_id"
   >[]
): Map<number, CorCidade> {
   const porCidade = coresPorCidade(pernoitesMissao);
   const cores = new Map<number, CorCidade>();
   for (const p of custos.pernoites) {
      if (p.cidade === null) continue;
      const atual = pernoitesMissao.find((x) => x.id === p.id);
      const cor = atual ? porCidade.get(atual.cidade_id) : undefined;
      if (cor) cores.set(p.id, cor);
   }
   return cores;
}
