import {
   TbArrowsExchange,
   TbClockHour4,
   TbDroplet,
   TbGasStation,
   TbPackage,
   TbPackageExport,
   TbParachute,
   TbRoute,
   TbUsers,
} from "react-icons/tb";
import { minutesToTime } from "@/../utils/dateHandler";
import type { Metricas } from "services/routes/estatistica/indicadores";
import type { Total } from "../../components/Resumo";
import { num } from "../../utils";

/** O primeiro é o destaque do quadro. */
const INDICADORES = [
   {
      icon: TbClockHour4,
      label: "Horas voadas",
      valor: (t: Metricas) => minutesToTime(t.tvoo),
   },
   { icon: TbRoute, label: "Etapas", valor: (t: Metricas) => num(t.etapas) },
   {
      icon: TbPackage,
      label: "Carga transportada",
      unidade: "t",
      valor: (t: Metricas) => num(t.carga / 1000, 1),
   },
   { icon: TbUsers, label: "Passageiros", valor: (t: Metricas) => num(t.pax) },
   {
      icon: TbParachute,
      label: "PQD lançados",
      valor: (t: Metricas) => num(t.pqd),
   },
   {
      icon: TbGasStation,
      label: "Combustível",
      unidade: "L",
      valor: (t: Metricas) => num(t.comb),
   },
   {
      icon: TbDroplet,
      label: "Lubrificante",
      unidade: "L",
      valor: (t: Metricas) => num(t.lub, 1),
   },
   {
      icon: TbArrowsExchange,
      label: "Comb. transferido",
      unidade: "L",
      valor: (t: Metricas) => num(t.comb_transf),
   },
   {
      icon: TbPackageExport,
      label: "Cargas lançadas",
      valor: (t: Metricas) => num(t.heavy_qtd + t.cds_qtd),
   },
];

/** Sem `totais`, os itens esperam a carga. */
export const totaisDoAno = (totais?: Metricas): Total[] =>
   INDICADORES.map(({ valor, ...item }) => ({
      ...item,
      valor: totais && valor(totais),
   }));
