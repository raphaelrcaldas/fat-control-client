import type { IconType } from "react-icons";
import {
   HiOutlineArchiveBox,
   HiOutlineArrowPath,
   HiOutlinePaperAirplane,
   HiOutlineUser,
} from "react-icons/hi2";
import type { StatusPassaporte } from "services/routes/inteligencia/passaportes";

/**
 * Situação do passaporte físico: onde o caderno está. Não confundir com a
 * validade (`@/utils/dateStatus`), que ocupa a mesma tela.
 *
 * `short`: na janela, onde as quatro dividem uma linha.
 */
export const STATUS_PASSAPORTE: {
   value: StatusPassaporte;
   label: string;
   short: string;
   cor: string;
   icon: IconType;
}[] = [
   {
      value: "disponivel",
      label: "Disponível",
      short: "Disponível",
      cor: "border-emerald-200 bg-emerald-50 text-emerald-700",
      icon: HiOutlineArchiveBox,
   },
   {
      value: "militar",
      label: "Com o militar",
      short: "Militar",
      cor: "border-slate-300 bg-slate-100 text-slate-700",
      icon: HiOutlineUser,
   },
   {
      value: "missao",
      label: "Em missão",
      short: "Missão",
      cor: "border-sky-200 bg-sky-50 text-sky-700",
      icon: HiOutlinePaperAirplane,
   },
   {
      value: "renovacao",
      label: "Em renovação",
      short: "Renovação",
      cor: "border-violet-200 bg-violet-50 text-violet-700",
      icon: HiOutlineArrowPath,
   },
];

export const getStatusPassaporte = (status: StatusPassaporte) =>
   STATUS_PASSAPORTE.find((s) => s.value === status)!;
