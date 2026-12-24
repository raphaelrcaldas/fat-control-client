"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useRef, useState, type RefObject } from "react";
import {
   Button,
   Label,
   Modal,
   ModalBody,
   ModalFooter,
   ModalHeader,
   Spinner,
   TextInput,
   ToggleSwitch,
} from "flowbite-react";
import type { ProjetoAdminOut, ProjetoCreate } from "services/routes/projetos";

interface ProjetoFormModalProps {
   show: boolean;
   /** null = criação; o projeto existente entra em edição (id imutável). */
   projeto: ProjetoAdminOut | null;
   isSaving: boolean;
   onClose: () => void;
   /** Resolve quando o envio termina (sucesso ou falha): libera a trava. */
   onSubmit: (data: ProjetoCreate) => Promise<void>;
}

/** O backend recusa (422) o que não casa; o mesmo padrão evita caractere
 *  reservado de URL no id, que vai no caminho das rotas. */
const ID_VALIDO = /^[A-Z0-9]{2}$/;

/**
 * O corpo do formulário é um subcomponente com `key` por projeto, dentro do
 * `<Modal show>`: cada abertura monta o estado já com o valor certo (sem efeito
 * de cópia e sem um frame vazio na edição). Um `key` no próprio `<Modal>`
 * interromperia o ciclo do floating-ui (`docs/ai/notes/frontend-armadilhas.md`).
 */
export function ProjetoFormModal({
   show,
   projeto,
   isSaving,
   onClose,
   onSubmit,
}: ProjetoFormModalProps) {
   const idRef = useRef<HTMLInputElement>(null);
   const modeloRef = useRef<HTMLInputElement>(null);
   const editando = projeto !== null;

   return (
      <Modal
         show={show}
         onClose={onClose}
         size="sm"
         dismissible={!isSaving}
         initialFocus={editando ? modeloRef : idRef}
      >
         <ModalHeader>
            <span className="block text-base sm:text-lg">
               {editando ? `Editar projeto ${projeto.modelo}` : "Novo projeto"}
            </span>
         </ModalHeader>
         <ProjetoForm
            key={projeto?.id_projeto ?? "novo"}
            projeto={projeto}
            isSaving={isSaving}
            idRef={idRef}
            modeloRef={modeloRef}
            onClose={onClose}
            onSubmit={onSubmit}
         />
      </Modal>
   );
}

interface ProjetoFormProps {
   projeto: ProjetoAdminOut | null;
   isSaving: boolean;
   idRef: RefObject<HTMLInputElement | null>;
   modeloRef: RefObject<HTMLInputElement | null>;
   onClose: () => void;
   onSubmit: (data: ProjetoCreate) => Promise<void>;
}

function ProjetoForm({
   projeto,
   isSaving,
   idRef,
   modeloRef,
   onClose,
   onSubmit,
}: ProjetoFormProps) {
   const editando = projeto !== null;
   const [idProjeto, setIdProjeto] = useState(projeto?.id_projeto ?? "");
   const [modeloTexto, setModeloTexto] = useState(projeto?.modelo ?? "");
   // Só na criação: o backend recusa (422) `is_sim` no PUT.
   const [isSim, setIsSim] = useState(false);
   // O erro do identificador só aparece depois do blur ou de uma tentativa de
   // envio: acusar já no 1º caractere vermelho, sem texto, assusta à toa.
   const [idTocado, setIdTocado] = useState(false);

   const id = idProjeto.trim();
   const modelo = modeloTexto.trim();
   // O backend normaliza (strip + caixa alta); aqui o padrão do id e o tamanho
   // do modelo. Na edição o id é imutável e não bloqueia o salvar.
   const idValido = editando || ID_VALIDO.test(id);
   const modeloValido = modelo.length >= 1 && modelo.length <= 20;
   const alterado = !editando || modelo !== projeto.modelo;
   const podeSalvar = idValido && modeloValido && alterado;
   const idComErro = idTocado && !idValido;

   // Trava síncrona contra Enter duplo: o `isSaving` só chega no próximo
   // render. Liberada no `finally` — o envio devolve a promessa do pai.
   const enviando = useRef(false);

   async function handleSubmit(e: React.FormEvent) {
      e.preventDefault();
      if (!idValido) setIdTocado(true);
      if (!podeSalvar || isSaving || enviando.current) return;
      enviando.current = true;
      try {
         await onSubmit({ id_projeto: id, modelo, is_sim: isSim });
      } finally {
         enviando.current = false;
      }
   }

   return (
      <form onSubmit={handleSubmit}>
         <ModalBody>
            <div className="grid grid-cols-[--spacing(24)_1fr] gap-3.5">
               <div className="flex flex-col gap-2">
                  <Label className="text-xs" htmlFor="projeto-id">
                     Identificador
                  </Label>
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="projeto-id"
                     ref={idRef}
                     value={idProjeto}
                     maxLength={2}
                     disabled={editando}
                     readOnly={isSaving}
                     placeholder="KC"
                     className="font-mono"
                     aria-invalid={idComErro || undefined}
                     aria-describedby={
                        idComErro
                           ? "projeto-id-erro projeto-id-ajuda"
                           : "projeto-id-ajuda"
                     }
                     color={idComErro ? "failure" : "gray"}
                     onChange={(e) =>
                        setIdProjeto(
                           e.target.value
                              .toUpperCase()
                              .replace(/[^A-Z0-9]/g, "")
                        )
                     }
                     onBlur={() => setIdTocado(true)}
                  />
               </div>

               <div className="flex flex-col gap-2">
                  <Label className="text-xs" htmlFor="projeto-modelo">
                     Modelo
                  </Label>
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="projeto-modelo"
                     ref={modeloRef}
                     value={modeloTexto}
                     maxLength={20}
                     readOnly={isSaving}
                     placeholder="KC-390"
                     aria-describedby={
                        editando ? "projeto-modelo-ajuda" : undefined
                     }
                     onChange={(e) =>
                        setModeloTexto(e.target.value.toUpperCase())
                     }
                  />
               </div>

               {idComErro && (
                  <p
                     id="projeto-id-erro"
                     className="col-span-2 -mt-2 text-xs text-red-600"
                  >
                     O identificador tem 2 letras ou dígitos.
                  </p>
               )}
               <p
                  id="projeto-id-ajuda"
                  className="col-span-2 text-xs text-slate-500"
               >
                  O identificador tem 2 caracteres (letras ou dígitos) e é a
                  chave do projeto — não muda depois de criado.
               </p>
               {editando && (
                  <p
                     id="projeto-modelo-ajuda"
                     className="col-span-2 text-xs text-slate-500"
                  >
                     Renomear o modelo atualiza os tripulantes cadastrados nele,
                     mas as ordens de missão já emitidas mantêm o nome antigo.
                  </p>
               )}

               <div className="col-span-2 flex flex-col gap-1">
                  {editando ? (
                     <p className="text-xs text-slate-700">
                        <span className="font-medium">Simulador:</span>{" "}
                        {projeto.is_sim ? "sim" : "não"}
                     </p>
                  ) : (
                     // Mesmo controle das caixas do formulário de aeronave; o pill
                     // já tem 24px e o padding dá folga ao alvo.
                     <ToggleSwitch
                        theme={{ root: { label: "text-xs" } }}
                        label="Simulador"
                        checked={isSim}
                        color="dark"
                        className="py-1.5"
                        aria-describedby="projeto-sim-ajuda"
                        // Guard no lugar de `disabled`: o foco não cai no body.
                        onChange={(v) => !isSaving && setIsSim(v)}
                     />
                  )}
                  <p id="projeto-sim-ajuda" className="text-xs text-slate-500">
                     A marca de simulador só se define na criação. As aeronaves
                     do projeto contam como simulador, e tripulante não pode ser
                     cadastrado nele.
                  </p>
               </div>
            </div>
         </ModalBody>
         <ModalFooter>
            <Button
               className="text-xs"
               size="sm"
               type="submit"
               color="dark"
               // `aria-disabled` em voo, não `disabled`: o botão focado por
               // teclado perderia o foco para o `body`. O guard é o submit.
               disabled={!podeSalvar}
               aria-disabled={isSaving}
               aria-busy={isSaving}
            >
               {isSaving ? (
                  <>
                     <Spinner size="sm" color="white" className="mr-2" />
                     Salvando…
                  </>
               ) : (
                  "Salvar"
               )}
            </Button>
            <Button
               className="text-xs"
               size="sm"
               color="light"
               onClick={onClose}
               disabled={isSaving}
            >
               Cancelar
            </Button>
         </ModalFooter>
      </form>
   );
}
