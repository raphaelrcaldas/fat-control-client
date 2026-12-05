import { describe, expect, it } from "vitest";
import { toastSucesso } from "utils/toastSucesso";

describe("toastSucesso", () => {
   it("usa a mensagem do servidor e mantém o toast comum numa linha só", () => {
      expect(toastSucesso("Soldo criado com sucesso", "Soldo salvo")).toEqual({
         title: "Sucesso!",
         message: "Soldo criado com sucesso",
         type: "success",
      });
   });

   it("cai no texto fixo quando o servidor não manda mensagem", () => {
      expect(toastSucesso(null, "Soldo salvo")).toMatchObject({
         message: "Soldo salvo",
         type: "success",
      });
      expect(toastSucesso("  ", "Soldo salvo").message).toBe("Soldo salvo");
   });

   it("mensagem multilinha vira aviso persistente, com as quebras preservadas", () => {
      const msg =
         "Soldo atualizado com sucesso\nMissões que continuam sem valor vigente (não recalculadas):\n- OS 12 (11GT)";
      expect(toastSucesso(msg, "Soldo salvo")).toEqual({
         key: "pendencias-escrita",
         title: "Concluído com pendências",
         message: msg,
         type: "warning",
         duration: 0,
      });
   });
});
