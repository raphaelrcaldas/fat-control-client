import { useMemo, useState, type ComponentProps } from "react";
import { ExportCartBar } from "@/components/export/ExportCartBar";
import { ExportCartDrawer } from "@/components/export/ExportCartDrawer";
import { ExportColumnsModal } from "@/components/export/ExportColumnsModal";
import type { ExportCart } from "@/components/export/useExportCart";
import type { ConfigLista } from "./listaValidades";

const NOUN = { one: "militar", many: "militares" };

/** Barra da seleção, revisão e escolha das colunas da planilha. */
export function ExportacaoMilitares<T>({
   cart,
   dados,
   militar,
   oculta,
   ...planilha
}: {
   cart: ExportCart<T>;
   dados: T[] | undefined;
   militar: ConfigLista<T, never, never>["militar"];
   /** Há outra janela aberta. */
   oculta: boolean;
} & Pick<
   ComponentProps<typeof ExportColumnsModal<T>>,
   "columns" | "fileBaseName" | "sheetName"
>) {
   const [revisando, setRevisando] = useState(false);
   const [exportando, setExportando] = useState(false);

   const getId = (item: T) => militar(item).id;
   const getLabel = (item: T) => `${militar(item).pg} ${militar(item).nome}`;

   // O carrinho guarda o retrato do clique; na hora de exportar, cada item é
   // trocado pela linha atual. O retrato fica para quem saiu da lista (filtro
   // que é da API).
   const rows = useMemo(() => {
      const atual = new Map(dados?.map((item) => [militar(item).id, item]));
      return cart.items.map((item) => atual.get(militar(item).id) ?? item);
   }, [cart.items, dados, militar]);

   return (
      <>
         {/* `desktopOnly={false}`: a tabela, e com ela a seleção, já aparece em
             `md`, abaixo do `lg` padrão da barra. */}
         <ExportCartBar
            cart={cart}
            getId={getId}
            getLabel={getLabel}
            onReview={() => setRevisando(true)}
            onExport={() => setExportando(true)}
            noun={NOUN}
            desktopOnly={false}
            hidden={revisando || exportando || oculta}
         />
         <ExportCartDrawer
            show={revisando}
            onClose={() => setRevisando(false)}
            cart={cart}
            getId={getId}
            getLabel={(item) => ({
               primary: getLabel(item),
               secondary: militar(item).nomeCompleto ?? undefined,
            })}
            onExport={() => {
               setRevisando(false);
               setExportando(true);
            }}
            title="Militares selecionados"
            noun={NOUN}
         />
         <ExportColumnsModal
            show={exportando}
            onClose={() => setExportando(false)}
            rows={rows}
            {...planilha}
         />
      </>
   );
}
