"use client";

import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import { ComissWithMiss } from "services/routes/cegep/comiss";
import { isoStrToDate } from "./dateHandler";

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

         // um trecho por sequência de pernoites encadeados, com as datas deles
         const trechos: { ini: string; fim: string }[] = [];
         for (const { data_ini, data_fim } of [...mis.pernoites].sort((a, b) =>
            a.data_ini.localeCompare(b.data_ini)
         )) {
            const ultimo = trechos.at(-1);
            if (!ultimo || data_ini > ultimo.fim) {
               trechos.push({ ini: data_ini, fim: data_fim });
            } else if (data_fim > ultimo.fim) {
               ultimo.fim = data_fim;
            }
         }
         const data = (iso: string) => isoStrToDate(iso).toLocaleDateString();
         const periodos = trechos.map(({ ini, fim }) =>
            trechos.length > 1 && ini === fim
               ? `em ${data(ini)}`
               : `de ${data(ini)} a ${data(fim)}`
         );
         const quando = [periodos.slice(0, -1).join(", "), periodos.at(-1)]
            .filter(Boolean)
            .join(" e ");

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
