"use client";

import { useState } from "react";
import { FaShieldHalved } from "react-icons/fa6";
import { HiSearch } from "react-icons/hi";
import PermDenied from "@/app/components/permDenied";
import { useIsSystemAdmin } from "@/app/(home)/hooks/useSystemAdmin";
import { ListaCadastro } from "@/components/lista/ListaCadastro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { compareActions, getActionChipTheme } from "@/constants/admin/roles";
import { juntarConsultas } from "@/hooks/juntarConsultas";
import { usePermissions, useResources } from "@/hooks/queries";
import { useRoles } from "@/hooks/queries/useRoles";
import { cn } from "@/lib/utils";
import { contar } from "utils/plural";
import { RoleBadge } from "../../acessos/components/RoleBadge";
import { isAdminRole, roleLabel } from "../../acessos/helpers/access";
import { idsDasPermissoes, PerfilModal } from "./PerfilModal";
import { PermissaoModal } from "./PermissaoModal";
import { RecursoModal } from "./RecursoModal";

const PERMISSOES = ["permissão", "permissões"] as const;

const contem = (busca: string, ...textos: string[]) =>
   textos.some((t) => t.toLowerCase().includes(busca.trim().toLowerCase()));

function Texto({ children }: { children: string }) {
   return (
      <span className="block truncate text-slate-700" title={children}>
         {children}
      </span>
   );
}

function Acao({ nome }: { nome: string }) {
   const { bg, text, border } = getActionChipTheme(nome);
   return (
      <span
         className={cn(
            "inline-flex shrink-0 rounded border px-2 py-0.5 font-mono text-xs font-medium",
            bg,
            text,
            border
         )}
      >
         {nome}
      </span>
   );
}

function Busca({
   label,
   value,
   onChange,
}: {
   label: string;
   value: string;
   onChange: (value: string) => void;
}) {
   return (
      <div className="min-w-0 flex-1 md:max-w-72">
         <Input
            icon={HiSearch}
            type="search"
            aria-label={label}
            placeholder={label}
            value={value}
            onChange={(e) => onChange(e.target.value)}
         />
      </div>
   );
}

/** Catálogo global de acesso: perfil junta permissões, e permissão é uma ação
 *  sobre um recurso. */
function PerfisEPermissoes() {
   const [aba, setAba] = useState("perfis");
   const [buscaRecurso, setBuscaRecurso] = useState("");
   const [buscaPermissao, setBuscaPermissao] = useState("");
   const [recurso, setRecurso] = useState("");

   const consultas = [useRoles(), useResources(), usePermissions()] as const;
   const [{ data: perfis }, { data: recursos }, { data: permissoes }] =
      consultas;
   const montar = <T,>(lista: () => T[]) =>
      juntarConsultas([...consultas], lista);

   const comum = {
      icon: FaShieldHalved,
      title: "Perfis & Permissões",
      nota: "Vale para todas as organizações",
      abas: {
         label: "Catálogo de acesso",
         value: aba,
         onChange: setAba,
         tabs: [
            { key: "perfis", label: "Perfis", total: perfis?.length },
            { key: "recursos", label: "Recursos", total: recursos?.length },
            {
               key: "permissoes",
               label: "Permissões",
               total: permissoes?.length,
            },
         ],
      },
   };
   const semResultado = (limpar: () => void) => ({
      title: "Nada encontrado",
      description: "Nenhum resultado para o filtro atual.",
      action: (
         <Button variant="outline" size="sm" onClick={limpar}>
            Limpar filtro
         </Button>
      ),
   });

   // A mesma posição nas três: o cabeçalho e as abas não remontam na troca.
   if (aba === "perfis")
      return (
         <ListaCadastro
            {...comum}
            nome="os perfis"
            termo={["perfil", "perfis"]}
            consulta={montar(() => perfis!)}
            chave={(perfil) => `perfil-${perfil.id}`}
            rotulo={(perfil) => roleLabel(perfil.name)}
            // Passa por todo gate, e a API recusa alterá-lo.
            fixo={(perfil) => isAdminRole(perfil)}
            colunas={[
               {
                  label: "Perfil",
                  className: "w-1/4",
                  esqueleto: "w-28",
                  celula: (perfil) => <RoleBadge roleName={perfil.name} />,
               },
               {
                  label: "Descrição",
                  className: "max-w-0",
                  esqueleto: "w-40",
                  celula: (perfil) => <Texto>{perfil.description}</Texto>,
               },
               {
                  label: "Permissões",
                  className: "w-1/3",
                  esqueleto: "w-40",
                  noCelular: true,
                  celula: (perfil) => {
                     if (isAdminRole(perfil))
                        return (
                           <span className="font-semibold text-slate-800">
                              Acesso total
                           </span>
                        );
                     const tem = idsDasPermissoes(perfil).length;
                     return (
                        <span className="flex items-center gap-3 tabular-nums">
                           <span className="md:w-10">
                              <strong className="text-slate-800">{tem}</strong>/
                              {permissoes!.length}
                           </span>
                           {/* Neutra: perfil mais amplo não é "mais completo". */}
                           <span
                              aria-hidden
                              className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 md:block"
                           >
                              <span
                                 className="block h-full bg-slate-500"
                                 style={{
                                    width: `${(100 * tem) / permissoes!.length}%`,
                                 }}
                              />
                           </span>
                        </span>
                     );
                  },
               },
            ]}
            linha={(perfil) => (
               <span className="min-w-0 flex-1 text-xs">
                  <RoleBadge roleName={perfil.name} />
                  <Texto>{perfil.description}</Texto>
               </span>
            )}
            linhasNoCelular={2}
            novo="Novo perfil"
            vazio={{
               title: "Nenhum perfil cadastrado",
               description: "Cadastre o primeiro perfil.",
            }}
            janela={(perfil, onClose) => (
               <PerfilModal
                  perfil={perfil}
                  perfis={perfis!}
                  permissoes={permissoes!}
                  onClose={onClose}
               />
            )}
         />
      );

   if (aba === "recursos") {
      const quantas = (nome: string) =>
         permissoes!.filter((p) => p.resource === nome).length;
      return (
         <ListaCadastro
            {...comum}
            nome="os recursos"
            termo={["recurso", "recursos"]}
            consulta={montar(() =>
               recursos!.filter(
                  (r) =>
                     contem(buscaRecurso, r.name, r.description) ||
                     String(r.id) === buscaRecurso.trim()
               )
            )}
            filtros={
               <Busca
                  label="Buscar recurso"
                  value={buscaRecurso}
                  onChange={setBuscaRecurso}
               />
            }
            chave={(r) => `recurso-${r.id}`}
            rotulo={(r) => r.name}
            colunas={[
               {
                  label: "ID",
                  className: "w-14",
                  esqueleto: "w-6",
                  celula: (r) => (
                     <span className="text-slate-600 tabular-nums">{r.id}</span>
                  ),
               },
               {
                  label: "Nome",
                  esqueleto: "w-36",
                  celula: (r) => (
                     <span className="font-mono font-semibold text-slate-800">
                        {r.name}
                     </span>
                  ),
               },
               {
                  label: "Descrição",
                  className: "w-1/2 max-w-0",
                  esqueleto: "w-48",
                  celula: (r) => <Texto>{r.description}</Texto>,
               },
               {
                  label: "Permissões",
                  esqueleto: "w-20",
                  noCelular: true,
                  celula: (r) => {
                     const total = quantas(r.name);
                     return (
                        <span className="whitespace-nowrap tabular-nums">
                           <span aria-hidden className="md:hidden">
                              {total}
                           </span>
                           <span className="max-md:sr-only">
                              {contar(total, PERMISSOES)}
                           </span>
                        </span>
                     );
                  },
               },
            ]}
            linha={(r) => (
               <span className="min-w-0 flex-1 text-xs">
                  <span
                     className="block truncate font-mono font-semibold text-slate-800"
                     title={r.name}
                  >
                     {r.name}
                  </span>
                  <Texto>{r.description}</Texto>
               </span>
            )}
            linhasNoCelular={2}
            novo="Novo recurso"
            vazio={
               buscaRecurso
                  ? semResultado(() => setBuscaRecurso(""))
                  : {
                       title: "Nenhum recurso cadastrado",
                       description: "Cadastre o primeiro recurso.",
                    }
            }
            janela={(r, onClose) => (
               <RecursoModal
                  recurso={r}
                  nomes={recursos!.map((outro) => outro.name)}
                  permissoes={r ? quantas(r.name) : 0}
                  onClose={onClose}
               />
            )}
         />
      );
   }

   return (
      <ListaCadastro
         {...comum}
         nome="as permissões"
         termo={PERMISSOES}
         consulta={montar(() =>
            permissoes!
               .filter(
                  (p) =>
                     (!recurso ||
                        p.resource ===
                           recursos!.find((r) => String(r.id) === recurso)
                              ?.name) &&
                     contem(buscaPermissao, p.resource, p.action, p.description)
               )
               .sort((a, b) => compareActions(a.action, b.action))
         )}
         filtros={
            <div className="flex gap-2">
               <Busca
                  label="Buscar permissão"
                  value={buscaPermissao}
                  onChange={setBuscaPermissao}
               />
               <div className="min-w-0 flex-1 md:max-w-60">
                  <NativeSelect
                     aria-label="Recurso"
                     value={recurso}
                     onChange={(e) => setRecurso(e.target.value)}
                  >
                     <option value="">Todos os recursos</option>
                     {recursos?.map((r) => (
                        <option key={r.id} value={r.id}>
                           {r.name}
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            </div>
         }
         grupos={{
            de: (p) => p.resource,
            titulo: (nome) => <span className="font-mono">{nome}</span>,
         }}
         chave={(p) => `permissao-${p.id}`}
         rotulo={(p) => `${p.resource}.${p.action}`}
         colunas={[
            {
               label: "Ação",
               className: "w-1/4",
               esqueleto: "w-14",
               celula: (p) => <Acao nome={p.action} />,
            },
            {
               label: "Descrição",
               className: "max-w-0",
               esqueleto: "w-48",
               celula: (p) => <Texto>{p.description}</Texto>,
            },
         ]}
         linha={(p) => (
            <>
               <Acao nome={p.action} />
               <span className="min-w-0 flex-1 text-xs">
                  <Texto>{p.description}</Texto>
               </span>
            </>
         )}
         novo="Nova permissão"
         vazio={
            buscaPermissao || recurso
               ? semResultado(() => {
                    setBuscaPermissao("");
                    setRecurso("");
                 })
               : {
                    title: "Nenhuma permissão cadastrada",
                    description: "Cadastre a primeira permissão.",
                 }
         }
         janela={(p, onClose) => (
            <PermissaoModal
               permissao={p}
               recursos={recursos!}
               permissoes={permissoes!}
               usadaPor={perfis!.filter((perfil) =>
                  perfil.permissions.some(({ id }) => id === p?.id)
               )}
               onClose={onClose}
            />
         )}
      />
   );
}

export default function RolePage() {
   // O admin de unidade lê os perfis na API, mas só o de sistema os grava.
   return useIsSystemAdmin() ? <PerfisEPermissoes /> : <PermDenied />;
}
