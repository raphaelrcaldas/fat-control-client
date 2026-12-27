import { parseLogPayload } from "@/components/audit/Historico";
import { Badge } from "@/components/ui/badge";
import { THEME_META, type OrgTheme } from "@/lib/orgTheme";
import { cn } from "@/lib/utils";
import type { UserActionLog } from "services/routes/logs";

const VERDE = "bg-green-100 text-green-800";
const ROXO = "bg-purple-100 text-purple-800";
const AMARELO = "bg-yellow-100 text-yellow-800";
const VERMELHO = "bg-red-100 text-red-800";
const CINZA = "bg-slate-100 text-slate-700";

/** Rótulo e cor de cada ação; a que não estiver aqui aparece crua. */
const ACOES: Record<string, [rotulo: string, cor: string]> = {
   login: ["Login", VERDE],
   dev_login: ["Login de desenvolvimento", CINZA],
   create: ["Criação", ROXO],
   update: ["Alteração", AMARELO],
   patch: ["Alteração", AMARELO],
   delete: ["Exclusão", VERMELHO],
   "change-pwd": ["Senha trocada", CINZA],
   "reset-pwd": ["Senha redefinida", CINZA],
   "role-add": ["Perfil atribuído", CINZA],
   "role-delete": ["Perfil retirado", CINZA],
   "role-update": ["Perfil alterado", CINZA],
   change: ["Troca de senha (antiga)", CINZA],
   ata_create: ["Ata criada", ROXO],
   ata_update: ["Ata alterada", AMARELO],
   ata_delete: ["Ata excluída", VERMELHO],
   export: ["Exportação", CINZA],
   resolve: ["Resolução", CINZA],
};

/** No filtro, a API aceita uma ação por vez: `patch` precisa de nome próprio. */
export const OPCOES_DE_ACAO = Object.entries(ACOES).map(
   ([value, [rotulo]]) => ({
      value,
      label: value === "patch" ? "Alteração parcial" : rotulo,
   })
);

export function EtiquetaAcao({ acao }: { acao: string }) {
   const [rotulo, cor] = ACOES[acao] ?? [acao, CINZA];
   return <Badge className={cn("whitespace-nowrap", cor)}>{rotulo}</Badge>;
}

const CORES_DE_ORIGEM: Record<string, string> = {
   fatcontrol: "bg-sky-500",
   fatbird: "bg-orange-500",
};

/** Aplicativo de um login; nas demais ações não há. */
export function appDoLogin({ action, after }: UserActionLog): string | null {
   if (action !== "login") return null;
   const { client } = parseLogPayload(after);
   return typeof client === "string" && client ? client : null;
}

export function PontoDeOrigem({ app }: { app: string }) {
   return (
      <span
         aria-hidden
         className={cn(
            "size-2 shrink-0 rounded-full",
            CORES_DE_ORIGEM[app] ?? "bg-slate-400"
         )}
      />
   );
}

export const recursoDoLog = ({ resource, resource_id }: UserActionLog) =>
   resource_id === null ? resource : `${resource} #${resource_id}`;

/** O aplicativo, no login; o registro mexido, nas demais ações. */
export function Origem({ log }: { log: UserActionLog }) {
   const app = appDoLogin(log);
   const texto = app ?? recursoDoLog(log);
   return (
      <span className="flex min-w-0 items-center gap-1.5" title={texto}>
         {app && <PontoDeOrigem app={app} />}
         <span className={cn("truncate", !app && "font-mono")}>{texto}</span>
      </span>
   );
}

/** Ponto na cor da organização e a sigla, que é quem informa. */
export function Unidade({ sigla, tema }: { sigla: string; tema?: OrgTheme }) {
   return (
      <span className="inline-flex shrink-0 items-center gap-1.5">
         <span
            aria-hidden
            className={cn(
               "size-2 shrink-0 rounded-full",
               tema ? THEME_META[tema].swatch : "bg-slate-300"
            )}
         />
         <span className="uppercase">{sigla}</span>
      </span>
   );
}

export function Militar({ user }: { user: UserActionLog["user"] }) {
   return (
      <>
         <span className="uppercase">{user.p_g}</span>{" "}
         <span className="capitalize">{user.nome_guerra}</span>
      </>
   );
}
