import { useState, useMemo, useEffect, useRef } from "react";
import {
   Missao,
   Pernoite,
   PeriodoMissao,
   UserMission,
   Etiqueta,
   StatusMissao,
} from "services/routes/cegep/missoes";
import {
   useCreateUpdateMissao,
   useDeleteMissao,
   usePostosMissao,
} from "@/hooks/queries/useMissoes";
import { useToast, type ItemDoAviso } from "@/app/context/toast";
import { sanitizeLinha, sanitizeBloco } from "utils/sanitize";
import { CAMPO, itensRecusados } from "../missaoErrors";
import {
   avaliarMeiaDiariaMesmoDia,
   dataUnicaMissao,
   erroMeiaDiaria,
} from "../meiaDiariaMesmoDia";
import { errosPernoites } from "../encadeamentoPernoites";

const AVISO = "missao-salvar";

interface UseMissionFormOptions {
   missao?: Missao | null;
   initialEdit: boolean;
   onClose: () => void;
   onClone?: () => void;
}

/** Etiqueta é conjunto: tirar e recolocar não altera a missão. */
const idsDe = (etiquetas: Etiqueta[]) =>
   etiquetas
      .map((e) => e.id)
      .toSorted()
      .join();

export function useMissionForm({
   missao,
   initialEdit,
   onClose,
   onClone,
}: UseMissionFormOptions) {
   const createUpdateMutation = useCreateUpdateMissao();
   const deleteMutation = useDeleteMissao();
   const { push, remove } = useToast();
   // O aviso aponta para campos desta tela: não sobrevive a ela.
   useEffect(() => () => remove(AVISO), [remove, missao?.id]);

   const defaultValues = useMemo(
      () => ({
         id: missao?.id,
         tipoDoc: missao ? missao.tipo_doc : "",
         nDoc: missao ? missao.n_doc : "",
         desc: missao ? missao.desc : "",
         afast: missao ? missao.afast : "",
         regres: missao ? missao.regres : "",
         tipo: missao ? missao.tipo : "",
         ind: missao ? (missao.indenizavel ? "ind" : "n_ind") : "",
         acrecDesloc: missao ? missao.acrec_desloc : false,
         internacional: missao ? missao.internacional : false,
         status: missao?.status ?? "regular",
         obs: missao ? missao.obs : "",
         pnts: missao ? (missao.pernoites ?? []) : [],
         mils: missao ? (missao.users ?? []) : [],
         etiquetas: missao ? (missao.etiquetas ?? []) : [],
      }),
      [missao]
   );

   const [editMode, setEditMode] = useState(initialEdit);
   const [tipoDoc, setTipoDoc] = useState(defaultValues.tipoDoc);
   const [nDoc, setNDoc] = useState(defaultValues.nDoc);
   const [desc, setDesc] = useState(defaultValues.desc);
   const [tipo, setTipo] = useState(defaultValues.tipo);
   const [afast, setAfast] = useState(defaultValues.afast);
   const [regres, setRegres] = useState(defaultValues.regres);
   const [acrecDesloc, setAcrecDesloc] = useState(defaultValues.acrecDesloc);
   const [internacional, setInternacional] = useState(
      defaultValues.internacional
   );
   const [status, setStatus] = useState<StatusMissao>(defaultValues.status);
   const [ind, setInd] = useState(defaultValues.ind);
   const [obs, setObs] = useState(defaultValues.obs);
   const [pnts, setPnts] = useState<Pernoite[]>(defaultValues.pnts);
   const [mils, setMils] = useState<UserMission[]>(defaultValues.mils);
   const [etiquetasMissao, setEtiquetasMissao] = useState<Etiqueta[]>(
      defaultValues.etiquetas
   );
   // Mudanças no catálogo feitas pela janela. Não são alteração da missão: a
   // API já as aplicou, então valem para o que está em tela e para a base.
   const [excluidas, setExcluidas] = useState<number[]>([]);
   const [editadas, setEditadas] = useState<Record<number, Etiqueta>>({});
   const emDia = (etiquetas: Etiqueta[]) =>
      etiquetas
         .filter((e) => !excluidas.includes(e.id!))
         .map((e) => editadas[e.id!] ?? e);

   const [showErrorModal, setShowErrorModal] = useState(false);
   const [errorMessage, setErrorMessage] = useState("");
   const [showDeleteModal, setShowDeleteModal] = useState(false);

   const isLoading = createUpdateMutation.isPending || deleteMutation.isPending;

   const sortedPnts = useMemo(
      () =>
         pnts.toSorted(
            (pntPrev, pntAft) =>
               new Date(pntPrev.data_ini).valueOf() -
               new Date(pntAft.data_ini).valueOf()
         ),
      [pnts]
   );

   // Reavaliada a cada mudança de período, militares ou pernoites, em
   // qualquer ordem de preenchimento — inclusive na edição de um histórico.
   const regraMeiaDiaria = useMemo(
      () =>
         avaliarMeiaDiariaMesmoDia(
            dataUnicaMissao(afast, regres),
            mils.map((m) => m.sit),
            pnts
         ),
      [afast, regres, mils, pnts]
   );

   const periodo: PeriodoMissao = {
      missao_id: missao?.id,
      afast,
      regres,
      meia_diaria_regresso: pnts.some(
         (p) => p.meia_diaria && p.data_fim === regres.slice(0, 10)
      ),
   };

   // Em edição, o posto acompanha o período: mudar as datas pode trocá-lo.
   const consultaPostos = usePostosMissao(
      periodo,
      mils.map((m) => ({ user_id: m.user_id, sit: m.sit })),
      { enabled: editMode }
   );
   // O posto corrigido pela API basta para salvar, mas não é algo que a pessoa
   // digitou: fica fora do `isChanged`, que pergunta antes de sair.
   const postoCorrigido =
      editMode &&
      mils.some((m) => {
         const posto = consultaPostos.data?.find(
            (p) => p.user_id === m.user_id
         );
         return !!posto?.p_g && !posto.bloqueia && posto.p_g !== m.p_g;
      });

   const difereDe = (base: typeof defaultValues) =>
      nDoc !== base.nDoc ||
      tipoDoc !== base.tipoDoc ||
      desc !== base.desc ||
      tipo !== base.tipo ||
      afast !== base.afast ||
      regres !== base.regres ||
      acrecDesloc !== base.acrecDesloc ||
      internacional !== base.internacional ||
      status !== base.status ||
      ind !== base.ind ||
      obs !== base.obs ||
      JSON.stringify(pnts) !== JSON.stringify(base.pnts) ||
      JSON.stringify(mils) !== JSON.stringify(base.mils) ||
      idsDe(emDia(etiquetasMissao)) !== idsDe(emDia(base.etiquetas));

   const isChanged = difereDe(defaultValues);

   const excluirEtiqueta = (id: number) =>
      setExcluidas((antes) => [...antes, id]);
   const editarEtiqueta = (etiqueta: Etiqueta) =>
      setEditadas((antes) => ({ ...antes, [etiqueta.id!]: etiqueta }));

   function setDefaultValues() {
      setTipoDoc(defaultValues.tipoDoc);
      setNDoc(defaultValues.nDoc);
      setDesc(defaultValues.desc);
      setTipo(defaultValues.tipo);
      setAfast(defaultValues.afast);
      setRegres(defaultValues.regres);
      setAcrecDesloc(defaultValues.acrecDesloc);
      setInternacional(defaultValues.internacional);
      setStatus(defaultValues.status);
      setInd(defaultValues.ind);
      setObs(defaultValues.obs);
      setPnts(defaultValues.pnts);
      setMils(defaultValues.mils);
      setEtiquetasMissao(defaultValues.etiquetas);
   }

   // Dados com que o formulário foi sincronizado por último.
   const baseRef = useRef(defaultValues);

   // A missão pode recarregar com a edição aberta: o que foi digitado fica, e
   // os dados novos só entram se nada tiver sido alterado (ou se a missão for
   // outra, para não gravar o digitado por cima dela).
   useEffect(() => {
      const anterior = baseRef.current;
      baseRef.current = defaultValues;
      if (editMode && anterior.id === defaultValues.id && difereDe(anterior))
         return;
      setDefaultValues();
   }, [defaultValues]);

   useEffect(() => {
      setEditMode(initialEdit);
   }, [initialEdit, defaultValues.id]);

   function validar(): ItemDoAviso[] {
      const falta = (texto: string, campo: string) => ({
         texto,
         detalhe: "obrigatório",
         campo,
      });
      const itens: ItemDoAviso[] = [];
      if (!tipoDoc) itens.push(falta("Tipo da Ordem", CAMPO.tipo_doc));
      if (!nDoc) itens.push(falta("Número do Documento", CAMPO.n_doc));
      if (!desc) itens.push(falta("Descrição", CAMPO.desc));
      if (!tipo) itens.push(falta("Tipo da Missão", CAMPO.tipo));
      if (!ind) itens.push(falta("Natureza", CAMPO.indenizavel));
      if (!afast) itens.push(falta("Data de Afastamento", CAMPO.afast));
      if (!regres) itens.push(falta("Data de Regresso", CAMPO.regres));
      if (pnts.length === 0)
         itens.push(falta("Pelo menos um Pernoite", CAMPO.pernoites));
      if (mils.length === 0)
         itens.push(falta("Pelo menos um Militar", CAMPO.users));

      const dataAfast = new Date(afast);
      const dataRegres = new Date(regres);

      if (afast && regres) {
         if (dataAfast > dataRegres) {
            itens.push({
               texto: "Data de afastamento não pode ser maior que a de regresso",
               campo: CAMPO.afast,
            });
         }
         const diffInHours =
            (dataRegres.getTime() - dataAfast.getTime()) / (1000 * 60 * 60);
         if (diffInHours < 8) {
            itens.push({
               texto: "Deve haver pelo menos 8 horas entre o afastamento e o regresso",
               campo: CAMPO.regres,
            });
         }
      }

      const erroMeia = erroMeiaDiaria(regraMeiaDiaria);
      // Janela do período, sobreposição e, em missão nacional, o encadeamento.
      const dosPernoites = [
         ...(erroMeia ? [erroMeia] : []),
         ...errosPernoites({
            pnts,
            afast,
            regres,
            internacional,
            temDiarias: mils.some((m) => m.sit !== "g"),
         }),
      ];
      return [
         ...itens,
         ...dosPernoites.map((texto) => ({ texto, campo: CAMPO.pernoites })),
      ];
   }

   const avisarItens = (title: string, itens: ItemDoAviso[]) =>
      push({ key: AVISO, type: "error", title, itens, duration: 0 });

   function avisarFalhaAoSalvar(err: unknown) {
      const recusados = itensRecusados(err);
      if (recusados.length > 0)
         return avisarItens(
            (err as Error).message || "Erro de validação",
            recusados
         );
      push({
         key: AVISO,
         type: "error",
         title: "Não foi possível salvar",
         message: err instanceof Error ? err.message : "Erro ao salvar missão",
         duration: 0,
         // `TypeError` é falta de conexão; recusa do servidor se repetiria. Se a
         // missão chegou a ser gravada, o conflito de datas barra a segunda.
         ...(err instanceof TypeError && {
            acao: {
               rotulo: "Tentar de novo",
               onClick: () => salvarRef.current(),
            },
         }),
      });
   }

   function handleSave() {
      const itens = validar();
      if (itens.length > 0) {
         avisarItens(
            `Revise ${itens.length} ${itens.length === 1 ? "item" : "itens"}`,
            itens
         );
         return;
      }
      remove(AVISO);

      const pntsWithFragId = (
         missao ? pnts.map((p) => ({ ...p, frag_id: missao.id })) : pnts
      ).map((p) => ({ ...p, obs: sanitizeBloco(p.obs ?? "") }));

      const usersWithFragId = missao
         ? mils.map((p) => ({ ...p, frag_id: missao.id }))
         : mils;

      const fragMis: Missao = {
         id: missao ? missao.id : undefined,
         tipo_doc: tipoDoc,
         n_doc: nDoc,
         desc: sanitizeLinha(desc),
         acrec_desloc: acrecDesloc,
         internacional,
         status,
         tipo,
         afast,
         regres,
         indenizavel: ind === "ind",
         obs: sanitizeBloco(obs),
         pernoites: pntsWithFragId,
         users: usersWithFragId,
         etiquetas: emDia(etiquetasMissao),
      };

      createUpdateMutation.mutate(fragMis, {
         onSuccess: (result) => {
            push({
               message: result.message || "Missão salva com sucesso",
               type: "success",
            });
            setEditMode(false);
            onClose();
         },
         onError: (err) => {
            avisarFalhaAoSalvar(err);
         },
      });
   }
   // "Tentar de novo" envia o que está na tela, e não o de quando falhou.
   const salvarRef = useRef(handleSave);
   salvarRef.current = handleSave;

   function handleDelete() {
      if (!missao?.id) return;

      return deleteMutation
         .mutateAsync(missao.id, {
            onSuccess: (result) => {
               push({
                  message: result.message || "Missão excluída com sucesso",
                  type: "success",
               });
               onClose();
            },
            onError: (err) => {
               // O modal de exclusão ficou aberto durante o envio: sai dele para
               // o de erro, senão os dois se empilhariam.
               setShowDeleteModal(false);
               setErrorMessage(
                  err instanceof Error ? err.message : "Erro ao deletar missão"
               );
               setShowErrorModal(true);
            },
         })
         .catch(() => {});
   }

   function handleClone() {
      if (!missao || !onClone) return;
      onClone();
   }

   function handleCancelEdit() {
      remove(AVISO);
      setEditMode(false);
      setDefaultValues();
   }

   return {
      // Estado do form
      editMode,
      setEditMode,
      tipoDoc,
      setTipoDoc,
      nDoc,
      setNDoc,
      desc,
      setDesc,
      tipo,
      setTipo,
      afast,
      setAfast,
      regres,
      setRegres,
      acrecDesloc,
      setAcrecDesloc,
      internacional,
      setInternacional,
      status,
      setStatus,
      ind,
      setInd,
      obs,
      setObs,
      pnts,
      setPnts,
      mils,
      setMils,
      etiquetasMissao: emDia(etiquetasMissao),
      setEtiquetasMissao,
      excluirEtiqueta,
      editarEtiqueta,

      // Derivados
      sortedPnts,
      regraMeiaDiaria,
      periodo,
      consultaPostos,
      podeSalvar: isChanged || postoCorrigido,
      isChanged,
      isLoading,
      isDeleting: deleteMutation.isPending,

      // Modais
      showErrorModal,
      setShowErrorModal,
      errorMessage,
      showDeleteModal,
      setShowDeleteModal,

      // Ações
      handleSave,
      handleDelete,
      handleClone,
      handleCancelEdit,

      // Contexto
      missao,
      // Clone chega como objeto sem id — continua sendo missão nova
      isNew: !missao?.id,
   };
}
