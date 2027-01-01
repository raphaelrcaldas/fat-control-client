import type { ItemDoAviso } from "@/app/context/toast";
import {
   humanizeValidationErrors,
   fieldErrorsFrom,
   type ApiErrorLabels,
} from "@/../utils/apiErrors";

/**
 * Rótulos do 422 de validação da missão CEGEP (`body.pernoites.0.cidade_id` →
 * "Pernoite 1 · Cidade"). Erros de negócio (conflitos, militares sem
 * comissionamento) já chegam legíveis do backend.
 */
const LABELS: ApiErrorLabels = {
   fields: {
      n_doc: "Nº do documento",
      tipo_doc: "Tipo de documento",
      indenizavel: "Indenizável",
      acrec_desloc: "Acréscimo de deslocamento",
      internacional: "Internacional",
      status: "Status",
      afast: "Afastamento",
      regres: "Regresso",
      desc: "Descrição",
      obs: "Observações",
      tipo: "Tipo",
      pernoites: "Pernoites",
      users: "Militares",
      etiquetas: "Etiquetas",
      data_ini: "Data inicial",
      data_fim: "Data final",
      meia_diaria: "Meia diária",
      cidade_id: "Cidade",
      cidade: "Cidade",
      user_id: "Militar",
      p_g: "Posto/Graduação",
      sit: "Situação",
   },
   arrays: {
      pernoites: "Pernoite",
      users: "Militar",
      etiquetas: "Etiqueta",
   },
};

/** `id` na tela de cada campo da missão, para o aviso levar até ele. */
export const CAMPO = {
   tipo_doc: "doc-tipo-ordem",
   n_doc: "doc-n-documento",
   desc: "missao-descricao",
   tipo: "class-tipo-missao",
   indenizavel: "class-natureza",
   status: "class-status",
   afast: "missao-afastamento",
   regres: "missao-regresso",
   pernoites: "missao-pernoites",
   users: "missao-militares",
};

/** Campos recusados pelo servidor (422), um item por campo. */
export function itensRecusados(err: unknown): ItemDoAviso[] {
   return Object.entries(fieldErrorsFrom(err) ?? {}).map(
      ([chave, detalhe]) => ({
         texto: humanizeValidationErrors({ [chave]: detalhe }, LABELS)[0],
         campo: CAMPO[
            chave.replace(/^body\./, "").split(".")[0] as keyof typeof CAMPO
         ],
      })
   );
}
