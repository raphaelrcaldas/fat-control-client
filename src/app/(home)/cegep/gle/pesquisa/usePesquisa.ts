"use client";

import { useState } from "react";

import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { usePesquisaLocEsp } from "@/hooks/queries/useGle";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { GRUPO_A, GRUPO_B, type LocEsp } from "services/routes/cegep/gle";
import { isDataIsoValida, todayIso } from "utils/dateHandler";

/** Filtros (na URL) e resultado da aba Pesquisa. */
export function usePesquisa(ativa: boolean, localidades?: LocEsp[]) {
   const { searchParams, setParams } = useSearchParamsUpdater();
   const { hasPerm } = usePermBased();
   // A aba entra por `cegep.gle.view`, mas o endpoint lê etapa: sem esta
   // permissão a API nem é chamada, e a tela diz o motivo.
   const podeConsultar = hasPerm("estatistica.etapas", "view");

   // Do 1º de janeiro até hoje: o exercício pelo qual a GLE é apurada.
   const hoje = todayIso();
   const padrao = {
      ini: `${hoje.slice(0, 4)}-01-01`,
      fim: hoje,
      grupo: "",
      local: "",
   };

   const data = (chave: "ini" | "fim") => {
      const valor = searchParams.get(chave) ?? "";
      return isDataIsoValida(valor) ? valor : padrao[chave];
   };
   // Valor que o seletor não oferece é ignorado, como a data inválida.
   const opcao = (chave: "grupo" | "local", ids?: number[]) => {
      const valor = searchParams.get(chave) ?? "";
      const existe = ids
         ? ids.map(String).includes(valor)
         : /^\d+$/.test(valor);
      return existe ? valor : "";
   };
   const ini = data("ini");
   const daUrl = {
      ini,
      fim: data("fim") < ini ? ini : data("fim"),
      grupo: opcao("grupo", [GRUPO_A, GRUPO_B]),
      local: opcao(
         "local",
         localidades?.map((l) => l.id)
      ),
   };

   const [exibido, escolher] = useEscolhaDaUrl(daUrl, (valor) =>
      setParams(
         Object.fromEntries(
            Object.entries(valor).map(([chave, v]) => [
               chave,
               v === padrao[chave as keyof typeof padrao] ? undefined : v,
            ])
         )
      )
   );

   /** A data que inverteria o período arrasta a outra junto. */
   const gravarData = (chave: "ini" | "fim", valor: string) => {
      if (!isDataIsoValida(valor)) return false;
      const novo = { ...exibido, [chave]: valor };
      escolher(
         novo.ini > novo.fim ? { ...novo, ini: valor, fim: valor } : novo
      );
      return true;
   };

   /** Tira um filtro; se a data padrão inverteria o período, voltam as duas. */
   const tirarFiltro = (chave: keyof typeof padrao) => {
      const novo = { ...exibido, [chave]: padrao[chave] };
      escolher(
         novo.ini > novo.fim
            ? { ...novo, ini: padrao.ini, fim: padrao.fim }
            : novo
      );
   };

   // Aqui, e não na aba, para continuarem abertas ao voltar a ela.
   const [abertas, setAbertas] = useState<number[]>([]);

   const consulta = usePesquisaLocEsp(
      {
         data_ini: daUrl.ini,
         data_fim: daUrl.fim,
         grupo: daUrl.grupo ? Number(daUrl.grupo) : undefined,
         loc_esp_id: daUrl.local ? Number(daUrl.local) : undefined,
      },
      { enabled: ativa && podeConsultar }
   );

   return {
      ...consulta,
      podeConsultar,
      padrao,
      daUrl,
      exibido,
      escolher,
      gravarData,
      tirarFiltro,
      abertas,
      setAbertas,
      temFiltro: Object.entries(daUrl).some(
         ([chave, v]) => v !== padrao[chave as keyof typeof padrao]
      ),
   };
}
