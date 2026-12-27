import type { IconType } from "react-icons";
import {
   MdBugReport,
   MdFavoriteBorder,
   MdHelpOutline,
   MdLightbulbOutline,
   MdOutlineRecordVoiceOver,
} from "react-icons/md";
import type {
   Feedback,
   FeedbackOrigem,
   FeedbackStatus,
   FeedbackTipo,
} from "services/routes/feedbacks";

/* Espelha `fatbird/src/app/(home)/feedback/feedbackMeta.ts` — os repos são
   independentes, então o rótulo que o tripulante lê no portal e o que a
   administração lê aqui vivem em dois arquivos. Mudou de um lado, mude do
   outro (o valor cru é o contrato; o rótulo é apresentação). */

interface TipoMeta {
   label: string;
   /** Explica a escolha no formulário de envio; o painel só usa o label. */
   descricao: string;
   /** Placeholder do campo de detalhes — muda o convite conforme o tipo. */
   placeholder: string;
   icon: IconType;
}

/** Ordem em que os tipos aparecem no seletor do formulário. */
export const TIPOS: FeedbackTipo[] = [
   "bug",
   "sugestao",
   "duvida",
   "elogio",
   "desabafo",
];

export const TIPO_META: Record<FeedbackTipo, TipoMeta> = {
   bug: {
      label: "Problema",
      descricao: "Algo não funcionou como deveria",
      placeholder: "O que você fez, o que esperava e o que aconteceu",
      icon: MdBugReport,
   },
   sugestao: {
      label: "Sugestão",
      descricao: "Ideia de melhoria ou funcionalidade nova",
      placeholder: "Conte com suas palavras",
      icon: MdLightbulbOutline,
   },
   duvida: {
      label: "Dúvida",
      descricao: "Não entendi como usar alguma parte do sistema",
      placeholder: "Conte com suas palavras",
      icon: MdHelpOutline,
   },
   elogio: {
      label: "Elogio",
      descricao: "Algo que está ajudando no dia a dia",
      placeholder: "Conte com suas palavras",
      icon: MdFavoriteBorder,
   },
   desabafo: {
      label: "Desabafo",
      descricao: "O que precisa ser dito, sem meias palavras",
      placeholder: "Solte o verbo, abra seu coração...",
      icon: MdOutlineRecordVoiceOver,
   },
};

interface StatusMeta {
   label: string;
   /** Nome da aba na caixa da administração. */
   plural: string;
   /** Selo do estado. Semântica de status — não acompanha o tema da org. */
   badge: string;
   /** Encerrado: a conversa do autor para de aceitar mensagem nova. */
   terminal: boolean;
}

/** Ordem do fluxo: é ela que ordena as abas e o seletor da janela. */
export const STATUS_ORDEM: FeedbackStatus[] = [
   "aberto",
   "em_analise",
   "aceito",
   "concluido",
   "recusado",
];

export const STATUS_META: Record<FeedbackStatus, StatusMeta> = {
   aberto: {
      label: "Aberto",
      plural: "Abertos",
      badge: "bg-slate-100 text-slate-700",
      terminal: false,
   },
   em_analise: {
      label: "Em análise",
      plural: "Em análise",
      badge: "bg-amber-100 text-amber-800",
      terminal: false,
   },
   aceito: {
      label: "Aceito",
      plural: "Aceitos",
      badge: "bg-sky-100 text-sky-800",
      terminal: false,
   },
   concluido: {
      label: "Concluído",
      plural: "Concluídos",
      badge: "bg-emerald-100 text-emerald-800",
      terminal: true,
   },
   recusado: {
      label: "Não será feito",
      plural: "Não serão feitos",
      badge: "bg-rose-100 text-rose-800",
      terminal: true,
   },
};

/** Rótulo do app de origem, na linha de meta do card e do modal. */
export const ORIGEM_LABEL: Record<FeedbackOrigem, string> = {
   client: "client",
   fatbird: "FatBird",
};

/**
 * A bola está com a administração: feedback ainda aberto cuja última fala
 * é do autor — ou que ninguém respondeu ainda (a abertura é a fala dele).
 * Mudar só o status não conta como resposta: o autor não recebe aviso
 * disso (`feedback-conversa.md`). Derivado do resumo da lista, sem coluna
 * de leitura no backend.
 */
export function aguardandoResposta(feedback: Feedback): boolean {
   if (STATUS_META[feedback.status].terminal) return false;
   return !feedback.ultima_mensagem || feedback.ultima_mensagem.do_autor;
}
