/**
 * Regras das horas anteriores, sem React: validação da data, de uma linha
 * contra a data e das linhas gravadas contra uma data nova (espelho de
 * `api/.../schemas/estatistica/horas_anteriores.py`), montagem do `PUT`
 * (cadastro inteiro) e tradução do 422 para os campos da linha.
 */

import type {
   HorasAnteriores,
   HorasAntLinha,
   HorasAntLinhaIn,
   HorasAnterioresIn,
} from "services/routes/ops/horasAnteriores";
import { DATA_MIN } from "@/app/(home)/estatistica/etapas/missao/context/validators";
import {
   formatDateFull,
   isDataIsoValida,
   minutesToTime,
   parseHorasAcumuladas,
} from "utils/dateHandler";
import {
   formatSaveError,
   translatePydanticMessage,
   type ApiErrorLabels,
} from "utils/apiErrors";

export const OBS_MAX = 500;
export const LINHAS_MAX = 50;
const MIN_TOTAL_MAX = 3_000_000;

/** Linha como digitada: horas em texto `HHHH:MM`, data ISO ou "". */
export interface LinhaRascunho {
   projeto: string;
   total: string;
   ano: string;
   ultimoVoo: string;
}

export type CampoLinha = keyof LinhaRascunho;
export type ErrosLinha = Partial<Record<CampoLinha | "geral", string>>;

const HORAS_ANT_LABELS: ApiErrorLabels = {
   fields: {
      data_cadastro: "Data de cadastro",
      obs: "Observação",
      linhas: "Projetos",
      projeto: "Projeto",
      min_total: "Horas totais",
      min_ano: "Horas no ano",
      ultimo_voo: "Último voo",
   },
   arrays: { linhas: "Linha" },
};

const FORMATO_HORAS = "Use o formato HHHH:MM";
export const DATA_INCOMPLETA = "Data incompleta ou inválida";
export const SEM_CONEXAO =
   "Falha de conexão. Verifique a rede e tente de novo.";

/** `fetch` rejeita com `TypeError` quando a requisição não sai ou não volta. */
const falhaDeRede = (err: unknown) => err instanceof TypeError;

export function mensagemDeFalha(err: unknown, fallback: string): string {
   return falhaDeRede(err)
      ? SEM_CONEXAO
      : formatSaveError(err, fallback, HORAS_ANT_LABELS);
}

/** Texto com o formato certo só é recusado pelos minutos. */
const erroDeHoras = (texto: string) =>
   /^\d{1,5}:\d{2}$/.test(texto.trim()) ? "Minutos de 00 a 59" : FORMATO_HORAS;

export function novaLinha(): LinhaRascunho {
   // A maioria dos projetos antigos não tem hora no ano do cadastro.
   return { projeto: "", total: "", ano: "00:00", ultimoVoo: "" };
}

export function rascunhoDe(linha: HorasAntLinha): LinhaRascunho {
   return {
      projeto: linha.projeto,
      total: minutesToTime(linha.min_total),
      ano: minutesToTime(linha.min_ano),
      ultimoVoo: linha.ultimo_voo ?? "",
   };
}

/** `undefined` = data aceita. */
export function validarDataCadastro(
   data: string,
   hoje: string
): string | undefined {
   if (!data) return "Informe a data de cadastro";
   if (!isDataIsoValida(data)) return DATA_INCOMPLETA;
   if (data > hoje) return "A data não pode ser futura";
   if (data < DATA_MIN) return "A data não pode ser anterior a 2020";
}

/**
 * Todos os projetos que a data nova invalidaria, um por linha, com o caminho
 * para sair. Nada é ajustado sozinho: quem corrige é o usuário.
 * `undefined` = todas as linhas continuam válidas.
 */
export function conflitoComData(
   linhas: HorasAntLinha[],
   data: string
): string | undefined {
   const ano = data.slice(0, 4);
   const conflitos: string[] = [];
   for (const linha of linhas) {
      const modelo = linha.modelo.toUpperCase();
      const voo = linha.ultimo_voo;
      const vooDepois = !!voo && voo >= data;
      const anoDeOutro = linha.min_ano > 0 && voo?.slice(0, 4) !== ano;
      // Os dois juntos saem numa instrução só: corrigir um sem o outro é
      // recusado no modal.
      if (vooDepois && anoDeOutro)
         conflitos.push(
            `${modelo}: o último voo (${formatDateFull(voo)}) precisa ser anterior à data de cadastro e há horas no ano que não são de ${ano}. No projeto, zere as horas no ano e corrija o último voo.`
         );
      else if (vooDepois)
         conflitos.push(
            `${modelo}: o último voo (${formatDateFull(voo)}) precisa ser anterior à data de cadastro. Corrija o último voo do projeto.`
         );
      else if (anoDeOutro)
         conflitos.push(
            `${modelo}: tem horas no ano que não são de ${ano}. Zere as horas no ano do projeto antes de mudar a data.`
         );
   }
   if (conflitos.length) return conflitos.join("\n");
}

interface ContextoLinha {
   dataCadastro: string;
   /** Projetos das OUTRAS linhas do cadastro. */
   usados: ReadonlySet<string>;
   /**
    * O último voo foi digitado pela metade: o navegador o entrega como "" e,
    * sem isso, seria gravado como "não informado".
    */
   vooIncompleto?: boolean;
}

export function validarLinha(
   rascunho: LinhaRascunho,
   { dataCadastro, usados, vooIncompleto }: ContextoLinha
): { erros: ErrosLinha; linha: HorasAntLinhaIn | null } {
   const erros: ErrosLinha = {};
   const { projeto, ultimoVoo } = rascunho;
   const total = parseHorasAcumuladas(rascunho.total);
   const ano = parseHorasAcumuladas(rascunho.ano);

   if (usados.size >= LINHAS_MAX)
      erros.geral = `No máximo ${LINHAS_MAX} projetos`;

   if (!projeto) erros.projeto = "Escolha o projeto";
   else if (usados.has(projeto)) erros.projeto = "Projeto repetido";

   if (!rascunho.total.trim()) erros.total = "Informe as horas totais";
   else if (total === null) erros.total = erroDeHoras(rascunho.total);
   else if (total > MIN_TOTAL_MAX)
      erros.total = `Máximo de ${minutesToTime(MIN_TOTAL_MAX)}`;

   if (!rascunho.ano.trim()) erros.ano = "Informe 00:00 se não houver";
   else if (ano === null) erros.ano = erroDeHoras(rascunho.ano);
   else if (total !== null && ano > total)
      erros.ano = "Maior que as horas totais";

   const anoCadastro = dataCadastro.slice(0, 4);
   if (vooIncompleto || (ultimoVoo && !isDataIsoValida(ultimoVoo)))
      erros.ultimoVoo = DATA_INCOMPLETA;
   else if (ultimoVoo && ultimoVoo >= dataCadastro)
      erros.ultimoVoo = "Deve ser anterior à data de cadastro";
   else if (ano !== null && ano > 0 && !ultimoVoo.startsWith(anoCadastro))
      erros.ultimoVoo = `Há horas no ano: informe um voo de ${anoCadastro}`;

   return {
      erros,
      linha: Object.keys(erros).length
         ? null
         : {
              projeto,
              min_total: total,
              min_ano: ano,
              ultimo_voo: ultimoVoo || null,
           },
   };
}

/** O cadastro gravado, no formato que o `PUT` recebe de volta. */
export function payloadDe(
   cadastro: HorasAnteriores & { data_cadastro: string }
): HorasAnterioresIn {
   return {
      data_cadastro: cadastro.data_cadastro,
      obs: cadastro.obs,
      linhas: cadastro.linhas.map(
         ({ projeto, min_total, min_ano, ultimo_voo }) => ({
            projeto,
            min_total,
            min_ano,
            ultimo_voo,
         })
      ),
   };
}

/**
 * Põe a linha no lugar da `original` (ou no fim). `indice` é a posição dela no
 * cadastro enviado, a mesma que o 422 devolve em `body.linhas.<i>`.
 */
export function comLinha(
   linhas: HorasAntLinhaIn[],
   linha: HorasAntLinhaIn,
   original?: string
): { linhas: HorasAntLinhaIn[]; indice: number } {
   const i = linhas.findIndex((l) => l.projeto === original);
   const indice = i < 0 ? linhas.length : i;
   const novas = [...linhas];
   novas[indice] = linha;
   return { linhas: novas, indice };
}

/** O que outra sessão fez e impede a alteração pedida. */
export const CONFLITOS = {
   excluido: "O cadastro foi excluído por outra pessoa. Recarregado.",
   "linha-removida": "Este projeto foi removido por outra pessoa. Recarregado.",
   "ja-criado": "O cadastro já foi criado por outra pessoa. Recarregado.",
};

export const AGUARDE = "Aguarde o salvamento em andamento";

const REVISE = "O cadastro foi alterado por outra pessoa. Revise os campos.";

/**
 * Uma alteração aplicada sobre o cadastro recém-buscado: o `PUT` a enviar, o
 * conflito que o descarta, ou a validação que o recusa.
 */
export type Preparo =
   | { payload: HorasAnterioresIn; indice?: number }
   | { conflito: keyof typeof CONFLITOS }
   | { recusa: string; erros?: ErrosLinha };

export type Alteracao = (atual: HorasAnteriores) => Preparo;

/** `ocupado`: outra gravação em voo. `descartado`: conflito já avisado. */
export type ResultadoGravacao = "salvo" | "ocupado" | "descartado";

/** Alteração recusada pelas regras contra o cadastro recém-buscado. */
export class Recusa extends Error {
   constructor(
      message: string,
      readonly erros?: ErrosLinha
   ) {
      super(message);
   }
}

const comCadastro = (
   atual: HorasAnteriores,
   fazer: (atual: HorasAnteriores & { data_cadastro: string }) => Preparo
): Preparo =>
   atual.data_cadastro
      ? fazer({ ...atual, data_cadastro: atual.data_cadastro })
      : { conflito: "excluido" };

const temProjeto = (atual: HorasAnteriores, projeto: string) =>
   atual.linhas.some((l) => l.projeto === projeto);

/**
 * Data e observação; o que vier `undefined` fica como está no servidor.
 * `criando` é a intenção de quem editou (a tela não tinha cadastro). Se o
 * servidor diz o contrário, outra sessão criou ou excluiu: nada é enviado.
 */
export function alterarCadastro(
   atual: HorasAnteriores,
   { data, obs }: { data?: string; obs?: string },
   criando: boolean
): Preparo {
   if (criando)
      return atual.data_cadastro
         ? { conflito: "ja-criado" }
         : {
              payload: {
                 data_cadastro: data ?? "",
                 obs: obs || null,
                 linhas: [],
              },
           };
   return comCadastro(atual, (c) => {
      const recusa = data && conflitoComData(c.linhas, data);
      if (recusa) return { recusa };
      const base = payloadDe(c);
      return {
         payload: {
            ...base,
            data_cadastro: data ?? base.data_cadastro,
            obs: obs === undefined ? base.obs : obs || null,
         },
      };
   });
}

export function removerLinha(atual: HorasAnteriores, projeto: string): Preparo {
   return comCadastro(atual, (c) => {
      if (!temProjeto(c, projeto)) return { conflito: "linha-removida" };
      const base = payloadDe(c);
      const linhas = base.linhas.filter((l) => l.projeto !== projeto);
      return { payload: { ...base, linhas } };
   });
}

/** Acrescenta (sem `original`) ou troca uma linha, revalidando-a. */
export function salvarLinha(
   atual: HorasAnteriores,
   rascunho: LinhaRascunho,
   { original, vooIncompleto }: { original?: string; vooIncompleto?: boolean }
): Preparo {
   return comCadastro(atual, (c) => {
      // Sem isto a linha removida por fora seria recriada no fim.
      if (original && !temProjeto(c, original))
         return { conflito: "linha-removida" };
      const outras = c.linhas.filter((l) => l.projeto !== original);
      // Recusa, e não conflito: o modal fica aberto com o digitado. Também
      // cai aqui o `PUT` que gravou e perdeu a resposta.
      const repetida = outras.find((l) => l.projeto === rascunho.projeto);
      if (repetida) {
         const texto = `${repetida.modelo.toUpperCase()} já consta no cadastro.`;
         return { recusa: texto, erros: { projeto: texto } };
      }
      const usados = new Set(outras.map((l) => l.projeto));
      const { erros, linha } = validarLinha(rascunho, {
         dataCadastro: c.data_cadastro,
         usados,
         vooIncompleto,
      });
      if (!linha) return { recusa: erros.geral ?? REVISE, erros };
      const base = payloadDe(c);
      const { linhas, indice } = comLinha(base.linhas, linha, original);
      return { payload: { ...base, linhas }, indice };
   });
}

const CAMPO_DA_API: Record<string, CampoLinha> = {
   projeto: "projeto",
   min_total: "total",
   min_ano: "ano",
   ultimo_voo: "ultimoVoo",
};

/**
 * Devolve ao campo os erros do 422 da linha em edição (`body.linhas.<indice>`).
 * Os demais aparecem só no alerta.
 */
export function errosDaApi(
   errors: Record<string, unknown>,
   indice: number
): ErrosLinha {
   const erros: ErrosLinha = {};
   for (const [caminho, bruto] of Object.entries(errors)) {
      const [, campo, i, subcampo] = caminho.split(".");
      if (campo === "linhas" && i === String(indice))
         erros[CAMPO_DA_API[subcampo] ?? "geral"] = translatePydanticMessage(
            String(bruto)
         );
   }
   return erros;
}
