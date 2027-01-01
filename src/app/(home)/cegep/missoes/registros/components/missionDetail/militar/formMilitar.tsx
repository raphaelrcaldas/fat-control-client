import { useRef, useState, type FormEvent } from "react";
import { HiSwitchHorizontal } from "react-icons/hi";
import {
   AvisoPosto,
   temAviso,
} from "@/app/(home)/cegep/missoes/components/AvisoPosto";
import { SegmentedControl } from "@/components/SegmentedControl";
import { CampoMilitar, nomeDoMilitar } from "@/components/busca/CampoMilitar";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { Tooltip } from "@/components/ui/tooltip";
import { getPostoByShort } from "@/constants/militar/postos";
import { usePostosMissao } from "@/hooks/queries/useMissoes";
import type { PeriodoMissao, UserMission } from "services/routes/cegep/missoes";
import { sortByAntiguidade } from "utils/sortByAntiguidade";

const SITUACOES = [
   {
      value: "c",
      label: "Comissionado",
      cor: { bg: "bg-blue-100", text: "text-blue-800" },
   },
   {
      value: "d",
      label: "Diária",
      cor: { bg: "bg-green-100", text: "text-green-800" },
   },
   {
      value: "g",
      label: "Grat Rep",
      cor: { bg: "bg-orange-100", text: "text-orange-800" },
   },
];

type FormMilitarProps = {
   show: boolean;
   setShow: (show: boolean) => void;
   userMis?: UserMission | null;
   mils: UserMission[];
   setMils: (mils: UserMission[]) => void;
   periodo: PeriodoMissao;
};

/** Militar da missão: quem é, a situação, o posto que a API calcula e o que
 *  impediria a gravação. */
export function FormMilitar({
   show,
   setShow,
   userMis,
   mils,
   setMils,
   periodo,
}: FormMilitarProps) {
   const [user, setUser] = useState(userMis?.user ?? null);
   const [sit, setSit] = useState(userMis?.sit ?? "");
   const [trocando, setTrocando] = useState(!userMis);
   const [tentou, setTentou] = useState(false);
   const [excluindo, setExcluindo] = useState(false);
   const situacaoRef = useRef<HTMLInputElement>(null);
   const trocarRef = useRef<HTMLButtonElement>(null);

   const semPeriodo = !periodo.afast || !periodo.regres;
   const {
      data: postos,
      isError,
      isFetching,
      refetch,
   } = usePostosMissao(
      periodo,
      user ? [{ user_id: user.id, sit: sit || null }] : []
   );
   const posto = postos?.[0];

   const mudou = user?.id !== userMis?.user.id || sit !== (userMis?.sit ?? "");
   const semPosto = !!user && (!posto?.p_g || posto.bloqueia);

   function salvar(e: FormEvent) {
      e.preventDefault();
      setTentou(true);
      if (!user || !sit || !posto?.p_g) return;

      const novo: UserMission = {
         sit,
         p_g: posto.p_g,
         user_id: user.id,
         user,
      };
      setMils(
         sortByAntiguidade(
            userMis
               ? mils.map((m) => (m.user.id === userMis.user.id ? novo : m))
               : [...mils, novo]
         )
      );
      setShow(false);
   }

   return (
      <Dialog
         open={show}
         onOpenChange={setShow}
         // Um toque fora não joga fora o que foi escolhido.
         closeOnOutsideClick={!mudou}
      >
         <DialogContent
            // Sem militar escolhido, o cursor já nasce na busca.
            initialFocus={() => document.getElementById("militar") ?? true}
         >
            <DialogHeader>
               <DialogTitle>
                  {userMis ? "Editar militar" : "Adicionar militar"}
               </DialogTitle>
            </DialogHeader>
            <form onSubmit={salvar} className="flex min-h-0 flex-1 flex-col">
               <DialogBody className="space-y-5 p-5">
                  {user && !trocando ? (
                     <div className="flex items-center gap-3 rounded border border-slate-200 bg-slate-50 p-3">
                        <PostoInsignia
                           posto={user.p_g}
                           decorativo
                           superficie="var(--color-slate-50)"
                           className="w-12"
                        />
                        <div className="min-w-0 flex-1">
                           <p
                              className="truncate text-sm font-bold text-slate-900"
                              title={nomeDoMilitar(user)}
                           >
                              {nomeDoMilitar(user)}
                           </p>
                           <p
                              className="truncate text-xs text-slate-600 capitalize"
                              title={user.nome_completo ?? undefined}
                           >
                              {user.nome_completo}
                           </p>
                           <p className="truncate text-xs text-slate-500 uppercase">
                              {[user.quadro, user.esp, user.unidade]
                                 .filter(Boolean)
                                 .join(" · ")}
                           </p>
                        </div>
                        <Tooltip content="Trocar militar">
                           <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Trocar militar"
                              ref={trocarRef}
                              onClick={() => {
                                 setTrocando(true);
                                 requestAnimationFrame(() =>
                                    document.getElementById("militar")?.focus()
                                 );
                              }}
                           >
                              <HiSwitchHorizontal aria-hidden />
                           </Button>
                        </Tooltip>
                     </div>
                  ) : (
                     <Field
                        id="militar"
                        label="Militar"
                        error={
                           tentou && !user
                              ? { message: "Escolha o militar" }
                              : undefined
                        }
                     >
                        <CampoMilitar
                           value={user}
                           jaIncluidos={mils
                              .map((m) => m.user_id)
                              .filter((id) => id !== userMis?.user_id)}
                           onChange={(escolhido) => {
                              setUser(escolhido);
                              setTrocando(false);
                              // O campo sai da tela: o foco segue adiante.
                              requestAnimationFrame(() =>
                                 (sit
                                    ? trocarRef
                                    : situacaoRef
                                 ).current?.focus()
                              );
                           }}
                        />
                     </Field>
                  )}

                  <div className="space-y-2">
                     <span
                        aria-hidden
                        className="block text-xs font-semibold text-slate-900"
                     >
                        Situação
                     </span>
                     <SegmentedControl<string>
                        ref={situacaoRef}
                        sizing="sm"
                        ariaLabel="Situação"
                        options={SITUACOES}
                        value={sit}
                        onChange={setSit}
                        describedBy={
                           tentou && !sit ? "situacao-erro" : undefined
                        }
                        className="w-full"
                     />
                     {tentou && !sit && (
                        <p id="situacao-erro" className="text-xs text-red-600">
                           Escolha a situação
                        </p>
                     )}
                  </div>

                  {semPeriodo ? (
                     <Alert tone="warning">
                        Preencha o afastamento e o regresso da missão para obter
                        o posto do militar.
                     </Alert>
                  ) : (
                     user && (
                        <div className="space-y-2">
                           <span className="block text-xs font-semibold text-slate-900">
                              Posto na missão
                           </span>
                           <output className="flex min-h-8 items-center gap-2.5 text-sm font-semibold text-slate-900">
                              {posto?.p_g ? (
                                 <>
                                    <PostoInsignia
                                       posto={posto.p_g}
                                       decorativo
                                       className="w-9"
                                    />
                                    <span className="first-letter:uppercase">
                                       {getPostoByShort(posto.p_g)?.long ??
                                          posto.p_g}
                                    </span>
                                 </>
                              ) : isFetching ? (
                                 <>
                                    <Spinner /> Consultando…
                                 </>
                              ) : (
                                 "–"
                              )}
                           </output>
                           <p className="text-xs text-slate-600">
                              Calculado pelo histórico de promoções, na data do
                              afastamento.
                           </p>
                        </div>
                     )
                  )}
                  {isError && (
                     <StaleNotice
                        role="alert"
                        message="Não foi possível verificar o militar"
                        onRetry={() => refetch()}
                        retrying={isFetching}
                     />
                  )}
                  {posto && temAviso(posto) && (
                     <Alert tone={posto.bloqueia ? "danger" : "warning"}>
                        <AvisoPosto posto={posto} />
                     </Alert>
                  )}
               </DialogBody>
               <DialogFooter>
                  {userMis && (
                     <Button
                        variant="outline"
                        size="sm"
                        className="text-red-700 md:mr-auto"
                        onClick={() => setExcluindo(true)}
                     >
                        Remover
                     </Button>
                  )}
                  <Button
                     type="submit"
                     size="sm"
                     disabled={semPosto || (!!userMis && !mudou)}
                  >
                     {userMis ? "Salvar" : "Adicionar"}
                  </Button>
               </DialogFooter>
            </form>

            {userMis && (
               <ConfirmModal
                  show={excluindo}
                  title="Remover militar da missão"
                  description={`${nomeDoMilitar({ ...userMis.user, p_g: userMis.p_g })} sairá desta missão quando ela for salva.`}
                  confirmButtonText="Remover"
                  onClose={() => setExcluindo(false)}
                  onConfirm={() => {
                     setMils(mils.filter((m) => m.user.id !== userMis.user.id));
                     setShow(false);
                  }}
               />
            )}
         </DialogContent>
      </Dialog>
   );
}
