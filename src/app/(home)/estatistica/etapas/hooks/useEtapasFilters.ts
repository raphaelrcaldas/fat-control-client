"use client";

import {
   useCallback,
   useEffect,
   useMemo,
   useRef,
   useLayoutEffect,
   startTransition,
} from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useEtapas } from "@/hooks/queries";
import { useAllAeronaves } from "@/hooks/queries/useAeronaves";
import { useEsfAerList } from "@/hooks/queries/useEsfAer";
import { useTiposMissao } from "@/hooks/queries/useTiposMissao";
import {
   isDataIsoValida,
   isoDateToString,
   todayUtcIso,
} from "@/../utils/dateHandler";

// A data da etapa é Zulu: "hoje" é o dia UTC. Com o dia local, entre 21h e 24h
// de Brasília a etapa do dia Zulu seguinte ficaria fora do período padrão.
export const getDefaultDataIni = () => todayUtcIso(-30);
export const getDefaultDataFim = () => todayUtcIso();

// Formato ISO estrito E data de calendário real (a regex sozinha aceitaria
// "2026-02-30", que sobreviveria até virar chip "NaN/NaN/NaN" e 422 do
// backend): `isDataIsoValida`, em `utils/dateHandler`, compartilhada com o `DateFilterInput`. Uma data
// que "rola" (2026-02-30 -> 2026-03-02) cai no default, como qualquer outro
// valor inválido.
function isValidDateParam(raw: string | null): raw is string {
   return raw !== null && isDataIsoValida(raw);
}

// `esf_aer_id` viaja como id numérico positivo em forma canônica: `Number()`
// aceita "1.0", " 1", "0x1", "1e0", "01", que chegam à API como 1 mas não
// batem com a opção "1" do select (chip mostra "#1.0"). Teto de 32767: o id
// de `EsforcoAereo` é `smallint`, e o backend recusa acima disso (422). O
// valor enviado continua `Number(raw)` depois de validado.
const ESF_AER_ID_RE = /^[1-9]\d{0,4}$/;
const ESF_AER_ID_MAX = 32767;
function isValidEsfAerId(raw: string | null): raw is string {
   return (
      raw !== null && ESF_AER_ID_RE.test(raw) && Number(raw) <= ESF_AER_ID_MAX
   );
}

const FALTA = [
   { value: "sagem", label: "Sem SAGEM" },
   { value: "parte1", label: "Sem Parte 1" },
] as const;
type Falta = (typeof FALTA)[number]["value"];
const isFalta = (raw: string | null): raw is Falta =>
   FALTA.some((f) => f.value === raw);

// Tetos de tamanho da API: acima deles a consulta volta 422.
const TAMANHO_MAXIMO = { origem: 4, destino: 4, funcao: 3 } as const;
const COM_TETO = Object.keys(TAMANHO_MAXIMO) as (keyof typeof TAMANHO_MAXIMO)[];
const cabe = (
   p: { get(k: string): string | null },
   k: (typeof COM_TETO)[number]
) => (p.get(k)?.length ?? 0) <= TAMANHO_MAXIMO[k];

// Mesmo saneamento usado na leitura e no seed: data inválida cai no default;
// se isso inverter o período (a data sã vira depois da que ficou), as DUAS
// caem no default — o saneamento não pode ser a causa de "período inválido".
// A leitura sempre passa por aqui, inclusive com um par já invertido mas com
// as DUAS datas válidas: a condição abaixo exige que pelo menos uma seja
// inválida, então esse par sai intacto (a inversão é intenção do link).
function sanitizeDatePair(
   rawDataIni: string | null,
   rawDataFim: string | null
): { dataIni: string; dataFim: string } {
   const dataIniInvalid = !isValidDateParam(rawDataIni);
   const dataFimInvalid = !isValidDateParam(rawDataFim);
   let dataIni = isValidDateParam(rawDataIni)
      ? rawDataIni
      : getDefaultDataIni();
   let dataFim = isValidDateParam(rawDataFim)
      ? rawDataFim
      : getDefaultDataFim();
   if (dataIni > dataFim && (dataIniInvalid || dataFimInvalid)) {
      dataIni = getDefaultDataIni();
      dataFim = getDefaultDataFim();
   }
   return { dataIni, dataFim };
}

// Escrita na URL: um valor, ou vários para um parâmetro repetido (`anv`).
type Updates = Record<string, string | string[] | undefined>;

export function useEtapasFilters() {
   const searchParams = useSearchParams();
   const router = useRouter();

   // Use the serialized form as a stable primitive dep so callbacks/memos
   // don't re-create on every render if Next returns a new searchParams ref.
   const spString = searchParams.toString();

   // Query mais recente PRETENDIDA. `router.replace` só reflete em
   // `useSearchParams` quando a transição comita — DEPOIS do render urgente
   // do estado local que disparou a escrita. Toda escrita de URL parte desta
   // ref (nunca de `spString` diretamente), então uma segunda escrita
   // disparada antes do commit da primeira compõe sobre ela em vez de
   // reconstruir a partir da URL velha: clearFilters() seguido do efeito de
   // [filterTrip] restaurava datas e origem antigos porque os dois montavam a
   // query a partir da mesma `spString` desatualizada (ver
   // docs/ai/notes/frontend-armadilhas.md).
   const latestQsRef = useRef(spString);

   // Mantém a ref em dia quando a URL muda por navegação EXTERNA (voltar/
   // avançar, link colado) — a única fonte de verdade nesse caso é a própria
   // `spString` comitada. Um layout effect (em vez de atribuição direta no
   // render) roda antes de todo efeito passivo, filhos inclusive, e é seguro: escrever num ref durante a renderização é impuro e o
   // React não garante que rode uma única vez por commit (StrictMode chama o
   // corpo do componente duas vezes em dev). Declarado ANTES do efeito de seed
   // abaixo: a cada mudança de `spString` os dois disparam na ordem de
   // declaração, então o seed sempre lê a ref já sincronizada.
   useLayoutEffect(() => {
      latestQsRef.current = spString;
   }, [spString]);

   // --- Read URL params ---
   const urlAnv = useMemo(() => searchParams.getAll("anv"), [spString]);
   const urlTipoMissao = useMemo(
      () => searchParams.getAll("tipo_missao_cod"),
      [spString]
   );
   const urlOrigem = cabe(searchParams, "origem")
      ? (searchParams.get("origem") ?? "")
      : "";
   const urlDestino = cabe(searchParams, "destino")
      ? (searchParams.get("destino") ?? "")
      : "";
   const urlTrip = searchParams.get("trip_search") ?? "";
   const urlFuncao = cabe(searchParams, "funcao")
      ? (searchParams.get("funcao") ?? "")
      : "";
   const rawEsfAerId = searchParams.get("esf_aer_id");
   const urlEsfAerId = isValidEsfAerId(rawEsfAerId) ? rawEsfAerId : "";
   const rawFalta = searchParams.get("falta");
   const urlFalta = isFalta(rawFalta) ? rawFalta : "";
   const { dataIni: urlDataIni, dataFim: urlDataFim } = sanitizeDatePair(
      searchParams.get("data_ini"),
      searchParams.get("data_fim")
   );

   // --- Seed default dates into URL whenever it lacks them ---
   // Aproveita para varrer page/per_page/esf_aer: a listagem deixou de
   // paginar e o esforço aéreo passou a viajar por id (`esf_aer_id`), mas
   // link salvo e histórico ainda carregam os parâmetros antigos, e nada mais
   // os removeria.
   // Deps `[spString]`, não `[]`: navegar para esta rota pelo menu lateral usa
   // `router.push` sem remontar a página (a chave de estado do layout-router
   // ignora a query), então um efeito de montagem não roda de novo e a URL
   // fica sem datas. Lê de `new URLSearchParams(latestQsRef.current)` — não de
   // `searchParams` diretamente — para compor sobre a última escrita
   // pretendida; o efeito que mantém a ref em dia com `spString` está
   // declarado ANTES deste, então já rodou no mesmo commit. Sem laço: depois
   // da escrita, `latestQsRef.current` já contém as datas semeadas e nada
   // sobra para varrer, então a próxima execução retorna cedo.
   useEffect(() => {
      const params = new URLSearchParams(latestQsRef.current);
      const stale = ["page", "per_page", "esf_aer"].filter((key) =>
         params.has(key)
      );
      // Mesmo critério de validade usado na leitura acima: id malformado na
      // URL (texto, 0, negativo) é varrido em vez de sobreviver escondido.
      if (
         params.has("esf_aer_id") &&
         !isValidEsfAerId(params.get("esf_aer_id"))
      ) {
         stale.push("esf_aer_id");
      }
      stale.push(...COM_TETO.filter((key) => !cabe(params, key)));
      if (params.has("falta") && !isFalta(params.get("falta"))) {
         stale.push("falta");
      }
      const rawDataIni = params.get("data_ini");
      const rawDataFim = params.get("data_fim");
      const needsDates =
         !isValidDateParam(rawDataIni) || !isValidDateParam(rawDataFim);
      if (!needsDates && stale.length === 0) return;

      // Mesma regra de `sanitizeDatePair`: se o saneamento (não a URL) causar
      // a inversão, grava as DUAS datas default. Um par já invertido com as
      // DUAS datas válidas na URL é intenção do link: não aciona
      // `needsDates` e, se houver `stale` a varrer, atravessa
      // `sanitizeDatePair` intacto.
      const { dataIni: seededDataIni, dataFim: seededDataFim } =
         sanitizeDatePair(rawDataIni, rawDataFim);

      params.set("data_ini", seededDataIni);
      params.set("data_fim", seededDataFim);
      stale.forEach((key) => params.delete(key));
      const qs = params.toString();
      latestQsRef.current = qs;
      router.replace(`?${qs}`, { scroll: false });
   }, [spString]);

   // --- URL update helper ---
   const updateParams = useCallback(
      (updates: Updates) => {
         const params = new URLSearchParams(latestQsRef.current);

         for (const [key, value] of Object.entries(updates)) {
            if (Array.isArray(value)) {
               params.delete(key);
               value.forEach((v) => params.append(key, v));
            } else if (value === undefined || value === "") {
               params.delete(key);
            } else {
               params.set(key, value);
            }
         }

         const qs = params.toString();
         latestQsRef.current = qs;
         router.replace(qs ? `?${qs}` : "?", { scroll: false });
      },
      [router]
   );

   // --- Campos de texto: rascunho local + gravação adiada na URL ---
   // `useCampoDaUrl` ignora o eco das próprias gravações (apagar o campo antes
   // do commit de uma gravação anterior não devolve o texto) e adota a URL que
   // vem por fora (voltar/avançar). A consulta segue a URL (`url*`), não o
   // rascunho: o atraso é só o do `useCampoDaUrl`.
   const [filterOrigem, setFilterOrigem, limparOrigem] = useCampoDaUrl(
      urlOrigem,
      (value) => updateParams({ origem: value || undefined }),
      350
   );
   const [filterDestino, setFilterDestino, limparDestino] = useCampoDaUrl(
      urlDestino,
      (value) => updateParams({ destino: value || undefined }),
      350
   );
   // Sem tripulante a função não tem sentido: sai da URL junto.
   const [filterTrip, setFilterTrip, limparTrip] = useCampoDaUrl(
      urlTrip,
      (value) =>
         updateParams(
            value
               ? { trip_search: value }
               : { trip_search: undefined, funcao: undefined }
         ),
      350
   );

   // --- Escolhas: valem na hora; a URL só as alcança no commit ---
   // Controles, chips e contador mostram a escolha, e a consulta segue a URL
   // (`url*`): não dispara por uma escolha que a navegação pode descartar.
   // Uma ação que mexe em vários (Limpar, X de data) grava a query UMA vez:
   // `escolher*(v, { gravar: false })` troca só o exibido, e a escrita vai à
   // parte, na mesma transição.
   const [dataIni, escolherDataIni] = useEscolhaDaUrl(urlDataIni, (v) =>
      updateParams({ data_ini: v })
   );
   const [dataFim, escolherDataFim] = useEscolhaDaUrl(urlDataFim, (v) =>
      updateParams({ data_fim: v })
   );
   const [anv, escolherAnv] = useEscolhaDaUrl(urlAnv, (values: string[]) =>
      updateParams({ anv: values })
   );
   const [tipoMissao, escolherTipoMissao] = useEscolhaDaUrl(
      urlTipoMissao,
      (values: string[]) => updateParams({ tipo_missao_cod: values })
   );
   const [esfAerId, escolherEsfAer] = useEscolhaDaUrl(urlEsfAerId, (v) =>
      updateParams({ esf_aer_id: v || undefined })
   );
   const [funcaoEscolhida, escolherFuncao] = useEscolhaDaUrl(urlFuncao, (v) =>
      updateParams({ funcao: v || undefined })
   );
   const [falta, escolherFalta] = useEscolhaDaUrl(urlFalta, (v) =>
      updateParams({ falta: v || undefined })
   );
   // A função só vale com tripulante: sem ele o select está desabilitado e o
   // chip some, mesmo antes de a URL perder o `funcao`.
   const funcao = filterTrip ? funcaoEscolhida : "";

   // --- Opções ---
   const { data: aeronaveData } = useAllAeronaves({ is_sim: false });
   const aeronaveOptions = useMemo(
      () =>
         (aeronaveData ?? []).map((a) => ({
            value: a.matricula,
            label: a.matricula,
         })),
      [aeronaveData]
   );

   // --- Esforco Aereo data ---
   const { data: esfAerData } = useEsfAerList();
   const esfAerOptions = useMemo(
      () =>
         (esfAerData ?? []).map((e) => ({
            value: String(e.id),
            label: e.descricao,
         })),
      [esfAerData]
   );

   // --- Tipos de missao data ---
   const { data: tiposMissaoData } = useTiposMissao();
   const tipoMissaoOptions = useMemo(
      () =>
         (tiposMissaoData ?? []).map((t) => ({
            value: t.cod,
            label: `${t.cod} - ${t.desc}`,
         })),
      [tiposMissaoData]
   );

   // --- Datas ---
   // Limpar uma data (etiqueta): se o default inverte o período em relação à
   // outra, voltam as DUAS. A outra data vem de `latestQsRef`, não do render:
   // `useSearchParams` só atualiza no commit.
   const resetData = (campo: "data_ini" | "data_fim") => {
      const cur = new URLSearchParams(latestQsRef.current);
      const vigente = sanitizeDatePair(
         cur.get("data_ini"),
         cur.get("data_fim")
      );
      const padrao = {
         dataIni: getDefaultDataIni(),
         dataFim: getDefaultDataFim(),
      };
      const chave = campo === "data_ini" ? "dataIni" : "dataFim";
      const novo = { ...vigente, [chave]: padrao[chave] };
      const par = novo.dataIni > novo.dataFim ? padrao : novo;
      startTransition(() => {
         escolherDataIni(par.dataIni, { gravar: false });
         escolherDataFim(par.dataFim, { gravar: false });
         updateParams({ data_ini: par.dataIni, data_fim: par.dataFim });
      });
   };

   // `<input type="date">` emite valores de digitação em andamento: "" ao
   // apagar um segmento e anos parciais ("0002-06-01") enquanto o ano é
   // digitado — nenhum deles é uma escolha do usuário. Gravar um desses na
   // URL faria o seed sanear a data para o default e, se isso invertesse o
   // período, trocar as DUAS datas, descartando a outra sem o usuário tocar
   // nela. Por isso só data válida vai à URL, e o retorno diz se o valor foi
   // aceito: o `DateFilterInput` mantém o rascunho durante a edição e, no
   // blur, volta ao valor vigente se a data não foi aceita.
   // Limpar explicitamente continua pelo X do chip, que chama os resets
   // acima.
   const handleDataIniChange = (value: string): boolean => {
      if (!isValidDateParam(value)) return false;
      escolherDataIni(value);
      return true;
   };

   const handleDataFimChange = (value: string): boolean => {
      if (!isValidDateParam(value)) return false;
      escolherDataFim(value);
      return true;
   };

   // Limpar volta ao estado inicial — datas default, o resto vazio — zerando
   // campos e escolhas na hora e gravando a query numa só escrita. Os
   // parâmetros que a tela varre (`page`, `per_page`, `esf_aer`) saem junto.
   // Os campos de texto zeram fora da transição: o rascunho é `useState`.
   const clearFilters = () => {
      limparOrigem();
      limparDestino();
      limparTrip();
      const novaDataIni = getDefaultDataIni();
      const novaDataFim = getDefaultDataFim();
      startTransition(() => {
         escolherDataIni(novaDataIni, { gravar: false });
         escolherDataFim(novaDataFim, { gravar: false });
         escolherAnv([], { gravar: false });
         escolherTipoMissao([], { gravar: false });
         escolherEsfAer("", { gravar: false });
         escolherFuncao("", { gravar: false });
         escolherFalta("", { gravar: false });
         updateParams({
            origem: undefined,
            destino: undefined,
            trip_search: undefined,
            funcao: undefined,
            esf_aer_id: undefined,
            falta: undefined,
            anv: [],
            tipo_missao_cod: [],
            data_ini: novaDataIni,
            data_fim: novaDataFim,
            page: undefined,
            per_page: undefined,
            esf_aer: undefined,
         });
      });
   };

   // Período com data inicial posterior à final: strings ISO comparam certo
   // lexicograficamente. Não é "nenhuma etapa encontrada" — é entrada
   // inválida, então a query nem dispara (mesmo 422 que o backend devolveria).
   const periodoInvalido = urlDataIni > urlDataFim;

   // --- React Query ---
   // Sem paginacao: o backend devolve as missoes da janela de datas inteira.
   const params = {
      anv: urlAnv.length > 0 ? urlAnv : undefined,
      origem: urlOrigem || undefined,
      destino: urlDestino || undefined,
      trip_search: urlTrip || undefined,
      funcao: urlTrip && urlFuncao ? urlFuncao : undefined,
      esf_aer_id: urlEsfAerId ? Number(urlEsfAerId) : undefined,
      tipo_missao_cod: urlTipoMissao.length > 0 ? urlTipoMissao : undefined,
      data_ini: urlDataIni || undefined,
      data_fim: urlDataFim || undefined,
      falta: urlFalta || undefined,
      is_simulador: false,
   };

   const {
      data,
      isLoading: loading,
      isFetching,
      isError,
      error,
      refetch,
   } = useEtapas(params, !periodoInvalido);

   // `placeholderData: keepPreviousData` devolve o dado anterior mesmo com
   // `enabled: false` (status ainda "pending") — com período inválido a query
   // nem chega a disparar, então a lista (e quem deriva dela, como a seleção)
   // não pode herdar resultado de uma consulta anterior válida.
   const missoes = periodoInvalido ? [] : (data ?? []);
   const totalMissoes = missoes.length;
   const totalEtapas = missoes.reduce((acc, m) => acc + m.etapas.length, 0);

   // Etiquetas pelo que o operador vê (escolhas exibidas e texto dos campos),
   // não pela URL, que só chega no commit. Data só conta fora do default, que é
   // sempre semeado. A busca fica à vista no campo e não ganha etiqueta.
   const chips = [
      dataIni !== getDefaultDataIni() && {
         key: "data_ini",
         label: `De: ${isoDateToString(dataIni)}`,
         onRemove: () => resetData("data_ini"),
      },
      dataFim !== getDefaultDataFim() && {
         key: "data_fim",
         label: `Até: ${isoDateToString(dataFim)}`,
         onRemove: () => resetData("data_fim"),
      },
      anv.length > 0 && {
         key: "anv",
         label: `Aeronave: ${anv.join(", ")}`,
         onRemove: () => escolherAnv([]),
      },
      falta && {
         key: "falta",
         label: FALTA.find((f) => f.value === falta).label,
         onRemove: () => escolherFalta(""),
      },
      filterOrigem && {
         key: "origem",
         label: `Origem: ${filterOrigem}`,
         // Sai na hora, sem a pausa da digitação.
         onRemove: () => {
            limparOrigem();
            updateParams({ origem: undefined });
         },
      },
      filterDestino && {
         key: "destino",
         label: `Destino: ${filterDestino}`,
         onRemove: () => {
            limparDestino();
            updateParams({ destino: undefined });
         },
      },
      esfAerId && {
         key: "esf_aer_id",
         label: `ESF: ${esfAerOptions.find((o) => o.value === esfAerId)?.label ?? `#${esfAerId}`}`,
         onRemove: () => escolherEsfAer(""),
      },
      tipoMissao.length > 0 && {
         key: "tipo",
         label: `Tipo de missão: ${tipoMissao.join(", ")}`,
         onRemove: () => escolherTipoMissao([]),
      },
      funcao && {
         key: "funcao",
         label: `Função: ${funcao.toUpperCase()}`,
         onRemove: () => escolherFuncao(""),
      },
   ].filter((c) => !!c);

   const hasActiveFilters = chips.length > 0 || !!filterTrip;

   // Segundo indicador, pelo que a consulta usou (`params`: a URL comitada):
   // é ele que diz o que a lista em tela, ou a falta dela, representa. `hasActiveFilters` acende com o clique; entre o Limpar
   // e o commit, uma lista vazia ainda é a do filtro antigo.
   const listaFiltrada =
      urlDataIni !== getDefaultDataIni() ||
      urlDataFim !== getDefaultDataFim() ||
      !!(
         params.anv ||
         params.tipo_missao_cod ||
         params.esf_aer_id ||
         params.falta ||
         params.origem ||
         params.destino ||
         params.trip_search
      );
   const isRefetching = !loading && isFetching;

   return {
      missoes,
      totalMissoes,
      totalEtapas,
      loading,
      isRefetching,
      isError,
      error,
      refetch,
      chips,
      hasActiveFilters,
      listaFiltrada,
      periodoInvalido,

      // Valores da URL: o que o alerta de pendências usa
      urlDataIni,
      urlDataFim,

      // Valores exibidos (escolhas e texto dos campos)
      dataIni,
      dataFim,
      anv,
      tipoMissao,
      esfAerId,
      falta,
      filterOrigem,
      setFilterOrigem,
      filterDestino,
      setFilterDestino,
      filterTrip,
      setFilterTrip,
      filterFuncao: funcao,

      // Options for selects
      aeronaveOptions,
      esfAerOptions,
      tipoMissaoOptions,
      faltaOptions: [...FALTA],

      // Handlers
      escolherAnv,
      escolherTipoMissao,
      escolherEsfAer,
      escolherFuncao,
      escolherFalta,
      handleDataIniChange,
      handleDataFimChange,
      clearFilters,
   };
}
