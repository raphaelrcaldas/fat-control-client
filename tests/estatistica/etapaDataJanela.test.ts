import { afterEach, describe, expect, it, vi } from "vitest";
import { deriveFormErrors } from "@/app/(home)/estatistica/etapas/missao/context/validators";
import type { EtapaFormData } from "@/app/(home)/estatistica/etapas/missao/context/types";

// Só a data importa aqui: sem dep/arr nem números, as outras regras calam.
const erroDaData = (data: string) =>
   deriveFormErrors({ data } as EtapaFormData, 0).data;

// Instantes em UTC explícito: a etapa é Zulu, e o teste não pode depender do
// fuso da máquina que o roda.
const agora = (iso: string) => {
   vi.useFakeTimers({ toFake: ["Date"] });
   vi.setSystemTime(new Date(iso));
};

afterEach(() => {
   vi.useRealTimers();
});

describe("janela da data da etapa (2020 até hoje, dia Zulu)", () => {
   it("aceita até o dia UTC e recusa o seguinte: etapa registra voo que já aconteceu", () => {
      agora("2026-12-09T15:00:00Z");
      expect(erroDaData("2020-01-01")).toBeUndefined();
      expect(erroDaData("2026-12-09")).toBeUndefined();
      expect(erroDaData("2026-12-10")).toBe("Posterior a hoje.");
      expect(erroDaData("2027-01-01")).toBe("Posterior a hoje.");
   });

   it("aceita o voo da noite com data Zulu do dia seguinte", () => {
      // 01:30Z de 10/12 = 22:30 de 09/12 em Brasília.
      agora("2026-12-10T01:30:00Z");
      expect(erroDaData("2026-12-10")).toBeUndefined();
      expect(erroDaData("2026-12-11")).toBe("Posterior a hoje.");
   });

   it("o teto acompanha a virada do dia Zulu com a aba aberta", () => {
      agora("2026-12-09T23:30:00Z");
      expect(erroDaData("2026-12-10")).toBe("Posterior a hoje.");
      vi.setSystemTime(new Date("2026-12-10T00:30:00Z"));
      expect(erroDaData("2026-12-10")).toBeUndefined();
   });

   it.each(["2019-12-31", "0006-03-10", "20260-01-01"])(
      "recusa %s pelo piso ou pelo formato",
      (data) => {
         expect(erroDaData(data)).toBe("Ano a partir de 2020.");
      }
   );
});
