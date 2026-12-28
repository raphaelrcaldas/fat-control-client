import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { webkit } from "@playwright/test";

const { version } = createRequire(import.meta.url)(
   "@playwright/test/package.json"
);
const NODE_MODULES = path.resolve(import.meta.dirname, "../../../node_modules");
const IMAGEM = `mcr.microsoft.com/playwright:v${version}-noble`;

/**
 * WebKit, o motor do Safari. Roda na imagem oficial do Playwright porque o
 * Fedora nao tem as bibliotecas dele. O conteiner sobe com a sessao e termina
 * com ela. O Playwright de dentro e o do projeto, montado: cliente e servidor
 * precisam ser da mesma versao.
 */
export async function abrirWebkit() {
   const montar = (pacote) => [
      "-v",
      `${NODE_MODULES}/${pacote}:/pw/node_modules/${pacote}:ro`,
   ];
   const servidor = spawn(
      "podman",
      [
         ...["run", "--rm", "--init", "-i", "--pull=never", "--network=host"],
         ...["--name", `fat_webkit_${process.pid}`, "--memory=2g"],
         // Sem isto o SELinux barra a leitura do que foi montado.
         "--security-opt=label=disable",
         ...montar("playwright"),
         ...montar("playwright-core"),
         ...["--workdir=/pw", "--user=pwuser", IMAGEM, "sh", "-c"],
         // O conteiner vive enquanto a entrada dele estiver aberta: se este
         // processo morrer, mesmo a forca, ela fecha e ele termina.
         "node node_modules/playwright/cli.js run-server --host=127.0.0.1 --port=0 & exec cat",
      ],
      { stdio: "pipe" }
   );
   servidor.stdin.on("error", () => {});
   const fim = new Promise((ok) => {
      servidor.once("exit", ok);
      servidor.once("error", ok);
   });
   const encerrar = () => {
      servidor.stdin.end();
      servidor.kill();
      return fim;
   };

   try {
      const endereco = await new Promise((ok, falhar) => {
         let saida = "";
         const ler = (parte) => {
            saida += parte;
            const [ws] = /ws:\/\/\S+/.exec(saida) ?? [];
            if (ws) ok(ws);
         };
         servidor.stdout.on("data", ler);
         servidor.stderr.on("data", ler);
         servidor.once("error", (erro) =>
            falhar(new Error(`o iphone precisa do Podman — ${erro.message}`))
         );
         servidor.once("exit", () =>
            falhar(
               new Error(
                  `o WebKit nao subiu. Falta a imagem? podman pull ${IMAGEM}\n${saida}`
               )
            )
         );
         setTimeout(
            () => falhar(new Error("o WebKit nao respondeu em 30s")),
            30_000
         ).unref();
      });
      const browser = await webkit.connect(endereco);
      return {
         newContext: (opcoes) => browser.newContext(opcoes),
         close: async () => {
            await browser.close();
            await encerrar();
         },
      };
   } catch (erro) {
      await encerrar();
      throw erro;
   }
}
