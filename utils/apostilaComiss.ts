"use client";

import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import { ComissWithMiss } from "services/routes/cegep/comiss";
import { isoStrToDate } from "./dateHandler";
import { periodosPagos } from "./periodosPagos";

export async function gerarRelatorioDocx(
   comiss: ComissWithMiss
): Promise<Blob> {
   try {
      // Carregar o template
      const response = await fetch("/templates/apostila.docx");
      const arrayBuffer = await response.arrayBuffer();

      const zip = new PizZip(arrayBuffer);
      const doc = new Docxtemplater(zip, {
         paragraphLoop: true,
         linebreaks: true,
      });

      // Preparar dados do usuário
      const user = comiss.user;
      const nameLabel = [
         user.p_g,
         user.quadro,
         user.esp,
         `${user.nome_completo} (${user.saram})`,
      ]
         .filter(Boolean)
         .join(" ")
         .toUpperCase();

      // Preparar dados das missões
      const modulos = (comiss.missoes || []).map((mis, index) => {
         const romano = romanize(index + 1);
         const om_os = `${mis.tipo_doc} ${mis.n_doc}`.toUpperCase();
         const obs = mis.obs?.trim().replace(/\s+/g, " ") || "";
         const tipo =
            mis.tipo == "tal"
               ? "Transporte Aerologístico"
               : `Missão ${mis.tipo.toUpperCase()}`;
         const localidades = mis.pernoites
            .map(
               (pnt) =>
                  `${pnt.cidade.nome}-${
                     pnt.cidade.uf
                  } (${pnt.custo.dias.toFixed(1)})`
            )
            .join(", ");

         const data = (iso: string) => isoStrToDate(iso).toLocaleDateString();
         const afast = new Date(mis.afast).toLocaleDateString();
         const regres = new Date(mis.regres).toLocaleDateString();
         let quando = `de ${afast} a ${regres}`;

         const periodos = periodosPagos(mis);
         // dia pago duas vezes no cadastro abre outro período sem haver intervalo
         const semRepetir = periodos.every(
            (p, i) => !i || p.inicio > periodos[i - 1].fim
         );
         if (periodos.length > 1 && semRepetir) {
            const trechos = periodos.map((p, i) => {
               const inicio = data(p.inicio);
               // o último termina no regresso, mesmo com o dia da volta sem pagar
               const fim = i === periodos.length - 1 ? regres : data(p.fim);
               return inicio === fim ? `em ${inicio}` : `de ${inicio} a ${fim}`;
            });
            quando = `${trechos.slice(0, -1).join(", ")} e ${trechos.at(-1)}`;
         }

         const d = mis.dias > 1 ? "dias" : "dia";
         return `\t${romano} - ${om_os}${obs ? ` - ${obs}` : ""}, ${tipo}, ${localidades}, ${quando} (${mis.dias} ${d});`;
      });

      // Renderizar o documento com os dados
      doc.render({
         name: nameLabel,
         total_dias: comiss.dias_comp,
         modulos: modulos.join("\n"),
      });

      // Gerar o buffer
      const buffer = doc.getZip().generate({
         type: "arraybuffer",
         mimeType:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });

      // Criar e retornar o blob
      const blob = new Blob([buffer], {
         type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });

      return blob;
   } catch (error) {
      console.error("Erro ao gerar relatório DOCX:", error);
      throw new Error("Falha ao gerar o relatório DOCX");
   }
}

function romanize(num: number) {
   if (isNaN(num)) return NaN;
   var digits = String(+num).split(""),
      key = [
         "",
         "C",
         "CC",
         "CCC",
         "CD",
         "D",
         "DC",
         "DCC",
         "DCCC",
         "CM",
         "",
         "X",
         "XX",
         "XXX",
         "XL",
         "L",
         "LX",
         "LXX",
         "LXXX",
         "XC",
         "",
         "I",
         "II",
         "III",
         "IV",
         "V",
         "VI",
         "VII",
         "VIII",
         "IX",
      ],
      roman = "",
      i = 3;
   while (i--) roman = (key[+digits.pop() + i * 10] || "") + roman;

   return Array(+digits.join("") + 1).join("M") + roman;
}
