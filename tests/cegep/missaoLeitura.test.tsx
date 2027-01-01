// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ClassificacaoSection } from "@/app/(home)/cegep/missoes/components/sections/ClassificacaoSection";
import { DescricaoSection } from "@/app/(home)/cegep/missoes/components/sections/DescricaoSection";
import { DocumentoSection } from "@/app/(home)/cegep/missoes/components/sections/DocumentoSection";
import { ObservacoesSection } from "@/app/(home)/cegep/missoes/components/sections/ObservacoesSection";
import { PeriodoSection } from "@/app/(home)/cegep/missoes/components/sections/PeriodoSection";

const nada = vi.fn();
const secoes = (editMode: boolean) => (
   <>
      <DocumentoSection
         tipoDoc="om"
         setTipoDoc={nada}
         nDoc="213"
         setNDoc={nada}
         editMode={editMode}
      />
      <DescricaoSection
         desc="Apoio Proantar"
         setDesc={nada}
         editMode={editMode}
      />
      <ClassificacaoSection
         tipo="tal"
         setTipo={nada}
         ind="n_ind"
         setInd={nada}
         internacional
         setInternacional={nada}
         status="pendente"
         setStatus={nada}
         editMode={editMode}
         enviando={false}
      />
      <PeriodoSection
         afast="2026-12-15T08:00:00"
         setAfast={nada}
         regres="2026-12-18T17:30:00"
         setRegres={nada}
         acrecDesloc={false}
         setAcrecDesloc={nada}
         editMode={editMode}
         enviando={false}
      />
      <ObservacoesSection obs="" setObs={nada} editMode={editMode} />
   </>
);
const CAMPOS = "input, select, textarea, button";

afterEach(cleanup);

describe("missão do CEGEP em leitura", () => {
   it("mostra rótulo e texto, sem nenhum campo", () => {
      const { container } = render(secoes(false));
      expect(container.querySelector(CAMPOS)).toBeNull();
      const valores = Object.fromEntries(
         [...container.querySelectorAll("dt")].map((dt) => [
            dt.textContent,
            dt.nextElementSibling?.textContent,
         ])
      );
      expect(valores).toEqual({
         "Tipo de Ordem": "OM",
         "Nº do Documento": "213",
         "Tipo de Missão": "TAL",
         Natureza: "Não indenizável",
         Internacional: "Sim",
         Status: "Pendente",
         Afastamento: "15/12/26 08:00",
         Regresso: "18/12/26 17:30",
         "Acréscimo de Deslocamento": "Não",
      });
      expect(screen.getByText("Apoio Proantar")).toBeTruthy();
      expect(screen.getByText("Nenhuma observação adicionada.")).toBeTruthy();
   });

   it("em edição, os mesmos dados viram campos", () => {
      const { container } = render(secoes(true));
      expect(container.querySelector("dl")).toBeNull();
      expect(
         (screen.getByLabelText("Nº do Documento") as HTMLInputElement).value
      ).toBe("213");
      expect(
         (screen.getByLabelText("Natureza") as HTMLSelectElement).value
      ).toBe("n_ind");
      expect(screen.getByLabelText("Observações")).toBeTruthy();
   });
});
