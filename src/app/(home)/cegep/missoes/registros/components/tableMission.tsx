import {
   Fragment,
   memo,
   ReactNode,
   useLayoutEffect,
   useMemo,
   useRef,
   useState,
} from "react";
import Link from "next/link";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { Missao } from "services/routes/cegep/missoes";
import clsx from "clsx";
import { formatNaiveDateTime } from "utils/dateHandler";
import { HiDocumentText } from "react-icons/hi2";
import { MissionMilitar } from "./missionDetail/militar/missionMilitar";
import { getSituacaoConfig, nomeMilitar, SELO } from "./useSituacaoConfig";
import { useLinhaLink } from "@/hooks/useLinhaLink";
import { SeloPendente } from "./SeloPendente";

interface TableMissionProps {
   missoes: Missao[];
}

/** Primeira coluna, presa na rolagem lateral. */
const FIXA = "sticky left-0 z-10 shadow-[1px_0_0_var(--border)]";

export const TableMission = memo(function TableMission({
   missoes,
}: TableMissionProps) {
   return (
      <Table className="[--cell-px:--spacing(2)] 2xl:[--cell-px:--spacing(4)]">
         <TableHeader>
            <TableRow className="border-b border-slate-200">
               <TableHead className={clsx("bg-slate-50", FIXA)}>
                  Documento
               </TableHead>
               <TableHead className="bg-slate-50">Tipo</TableHead>
               <TableHead className="bg-slate-50">Descrição</TableHead>
               <TableHead className="bg-slate-50">Afastamento</TableHead>
               <TableHead className="bg-slate-50">Regresso</TableHead>
               {/* Militares, Pernoites e Etiquetas dividem a sobra de largura;
                   as demais colunas ficam no tamanho do conteúdo. */}
               <TableHead className="w-[70%] bg-slate-50">Militares</TableHead>
               <TableHead className="w-1/5 bg-slate-50">Pernoites</TableHead>
               <TableHead className="bg-slate-50 px-1">
                  <span className="sr-only">Internacional</span>
               </TableHead>
               <TableHead className="w-[10%] bg-slate-50">Etiquetas</TableHead>
            </TableRow>
         </TableHeader>
         <TableBody className="border-b border-slate-200">
            {missoes.map((missao) => (
               <TableMissionRow key={missao.id} missao={missao} />
            ))}
         </TableBody>
      </Table>
   );
});

const TableMissionRow = memo(function TableMissionRow({
   missao,
}: {
   missao: Missao;
}) {
   const { linkRef, abrir } = useLinhaLink();

   const etiquetas = missao.etiquetas || [];
   const pendente = missao.status === "pendente";
   const users = missao.users || [];
   const pernoites = missao.pernoites || [];

   const cidades = useMemo(() => {
      const cidadeSet = new Set<string>();
      pernoites.forEach((p) => {
         if (p.cidade) {
            cidadeSet.add(`${p.cidade.nome}-${p.cidade.uf}`);
         }
      });
      return Array.from(cidadeSet);
   }, [pernoites]);

   return (
      <TableRow
         onClick={abrir}
         className="group cursor-pointer hover:bg-gray-50"
      >
         <TableCell
            className={clsx(
               "bg-white font-medium whitespace-nowrap group-hover:bg-gray-50",
               FIXA
            )}
         >
            <span className="flex items-center gap-2">
               <span
                  className={clsx(
                     "grid size-6 shrink-0 place-items-center rounded-md text-white",
                     missao.tipo_doc === "om" ? "bg-blue-600" : "bg-orange-600"
                  )}
               >
                  <HiDocumentText aria-hidden className="size-4" />
               </span>
               <Link
                  ref={linkRef}
                  href={`/cegep/missoes/${missao.id}`}
                  className="focus-visible:outline-primary-600 inline-flex min-h-6 items-center rounded font-mono text-slate-900 uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
               >
                  {missao.tipo_doc} {missao.n_doc}
               </Link>
            </span>
         </TableCell>

         <TableCell className="font-mono whitespace-nowrap uppercase">
            {missao.tipo}
         </TableCell>

         <TableCell>
            <span
               className="block max-w-40 truncate uppercase 2xl:max-w-72"
               title={missao.desc}
            >
               {missao.desc || "-"}
            </span>
         </TableCell>

         <TableCell className="font-mono whitespace-nowrap tabular-nums">
            {formatNaiveDateTime(missao.afast)}
         </TableCell>

         <TableCell className="font-mono whitespace-nowrap tabular-nums">
            {formatNaiveDateTime(missao.regres)}
         </TableCell>

         <TableCell>
            <ChipsQueCabem
               titulo={users
                  .map((u) => {
                     const nome = `${u.p_g.toUpperCase()} ${nomeMilitar(u.user.nome_guerra)}`;
                     const { label } = getSituacaoConfig(u.sit);
                     return label ? `${nome} (${label})` : nome;
                  })
                  .join(", ")}
               chips={users.map((u) => (
                  <MissionMilitar userMis={u} simple />
               ))}
            />
         </TableCell>

         <TableCell>
            <ChipsQueCabem
               titulo={cidades.join(", ").toUpperCase()}
               chips={cidades.map((c) => (
                  <span className={CHIP}>{c}</span>
               ))}
            />
         </TableCell>

         <TableCell className="px-1 text-center">
            {missao.internacional && (
               <span
                  role="img"
                  aria-label="Internacional"
                  title="Internacional"
               >
                  🌎
               </span>
            )}
         </TableCell>

         <TableCell>
            <ChipsQueCabem
               titulo={[
                  ...(pendente ? ["Pendente"] : []),
                  ...etiquetas.map((e) => e.nome),
               ].join(", ")}
               chips={[
                  ...(pendente ? [<SeloPendente />] : []),
                  ...etiquetas.map((etiqueta) => (
                     <EtiquetaChip
                        etiqueta={etiqueta}
                        size="sm"
                        className="h-5 shrink-0 text-xs! whitespace-nowrap"
                     />
                  )),
               ]}
            />
         </TableCell>
      </TableRow>
   );
});

const CHIP = clsx(SELO, "border-slate-200 bg-gray-100 text-gray-700 uppercase");

/**
 * Chips inteiros numa linha só, quantos couberem na largura da célula; o que
 * não cabe vira "+N", e a lista completa fica no `title` (mouse) e num
 * `sr-only` (leitor de tela). As posições dos chips são lidas numa cópia
 * invisível — já com o gap real, que acompanha a fonte do navegador — e
 * observadas, porque mudam quando a fonte carrega. A cópia é recortada pelo
 * `overflow-hidden` da caixa: sem ele, ela entra na área rolável da tabela e
 * cria scroll lateral. A caixa tem `w-0` para não ditar a largura da coluna;
 * quem dita o mínimo é um calço invisível com o primeiro chip e o "+N", então
 * o primeiro chip sempre aparece inteiro. O resto vem da sobra da tabela.
 */
function ChipsQueCabem({
   chips,
   titulo,
}: {
   chips: ReactNode[];
   titulo: string;
}) {
   const caixaRef = useRef<HTMLDivElement>(null);
   const medidaRef = useRef<HTMLDivElement>(null);
   const [visiveis, setVisiveis] = useState(chips.length);
   const total = chips.length;

   useLayoutEffect(() => {
      const caixa = caixaRef.current;
      const medida = medidaRef.current;
      if (!caixa || !medida) return;

      const calcular = () => {
         // Borda direita de cada chip, contada do início da cópia; o último
         // filho é o "+N". Cada fim sai do layout, sem somar arredondamentos.
         const inicio = medida.getBoundingClientRect().left;
         const fins = Array.from(medida.children).map(
            (el) => el.getBoundingClientRect().right - inicio
         );
         const fimMais = fins.pop() ?? 0;
         const reservaMais = fimMais - (fins[fins.length - 1] ?? 0); // gap + "+N"
         const disponivel = caixa.getBoundingClientRect().width;
         let n = 0;
         while (n < fins.length) {
            const reserva = n < fins.length - 1 ? reservaMais : 0;
            if (fins[n] + reserva > disponivel) break;
            n++;
         }
         setVisiveis(Math.max(n, 1));
      };

      calcular();
      const ro = new ResizeObserver(calcular);
      ro.observe(caixa);
      ro.observe(medida);
      return () => ro.disconnect();
   }, [total, titulo]);

   if (total === 0) return <span className="text-gray-400">-</span>;

   const resto = total - visiveis;

   return (
      <>
         <div className="invisible flex h-0 gap-1 overflow-hidden">
            {chips[0]}
            {total > 1 && <span className={CHIP}>+{total - 1}</span>}
         </div>
         <div
            ref={caixaRef}
            className="relative w-0 min-w-full overflow-hidden"
         >
            <div
               ref={medidaRef}
               className="invisible absolute flex w-max gap-1"
            >
               {chips.map((chip, i) => (
                  <Fragment key={i}>{chip}</Fragment>
               ))}
               <span className={CHIP}>+{total}</span>
            </div>
            <span className="sr-only">{titulo}</span>
            <div aria-hidden className="flex gap-1" title={titulo}>
               {chips.slice(0, visiveis).map((chip, i) => (
                  <Fragment key={i}>{chip}</Fragment>
               ))}
               {resto > 0 && <span className={CHIP}>+{resto}</span>}
            </div>
         </div>
      </>
   );
}
