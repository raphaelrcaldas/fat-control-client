/**
 * Cena da saudação no canvas: céu, decolagem do KC-390, rastro que forma "2027"
 * e fogos. Os arquivos do avião ficam em `public/ano-novo/`.
 */

type Cor = [number, number, number];

interface Faisca {
   x: number;
   y: number;
   vx: number;
   vy: number;
   a: { x: number; y: number };
   vai: number;
   f: number;
   r: number;
}

interface Fogo {
   x: number;
   y: number;
   vx: number;
   vy: number;
   vida: number;
   dura: number;
   c: Cor;
}

export interface OpcoesDaCena {
   /** Variável CSS com o tom da organização usado no brilho. */
   varBrilho: string;
   /** O primeiro quadro saiu. */
   onInicio?: () => void;
   /** A mensagem pode entrar. */
   onTexto: () => void;
   /** A animação terminou (ou não vai acontecer). */
   onFim: () => void;
}

/** Instantes, em segundos de cena, da mensagem e do fim da animação. */
const INICIO_DO_TEXTO = 3.5;
const FIM_DA_ANIMACAO = 4.8;
/** Depois disto a cena para no último desenho, para não gastar bateria. */
const PARADA_DA_CENA = 60;

const OURO: Cor = [255, 214, 120];
const BRANCO: Cor = [255, 246, 228];
const BRILHO_PADRAO: Cor = [255, 100, 103];

const PROPORCAO = 618 / 1784;
/** Pontos do desenho do avião, em fração da imagem. */
const PIVO = [0.554, 0.997];
const CAUDA = [0.102, 0.597];
const ESTROBO = [0.103, 0.598];
const FAROL = [0.925, 0.87];

/** Foguetes da abertura: instante, x e y (fração da tela), ouro ou marca. */
const SALVA = [
   [2.75, 0.2, 0.2, 0],
   [2.95, 0.8, 0.13, 1],
   [3.35, 0.5, 0.09, 0],
   [3.75, 0.1, 0.34, 1],
   [3.95, 0.9, 0.36, 0],
];

const RAD = Math.PI / 180;
const ac = (a: number, b: number, x: number) =>
   Math.min(1, Math.max(0, (x - a) / (b - a)));
const suave = (k: number) => k * k * (3 - 2 * k);
const rampa = (v: number, a: number, b: number) => suave(ac(a, b, v));
const sorte = (a: number, b: number) => a + Math.random() * (b - a);
const cor = (c: Cor, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function contexto(
   tela: HTMLCanvasElement,
   opcoes?: CanvasRenderingContext2DSettings
) {
   const g = tela.getContext("2d", opcoes);
   if (!g) throw new Error("Canvas indisponível");
   return g;
}

async function carregarImagem(src: string) {
   const imagem = new Image();
   imagem.src = src;
   await imagem.decode();
   return imagem;
}

/** Começa a cena no canvas e devolve a função que a encerra. */
export function iniciarCena(
   cv: HTMLCanvasElement,
   { varBrilho, onInicio, onTexto, onFim }: OpcoesDaCena
): () => void {
   const calmo =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

   let g: CanvasRenderingContext2D;
   let encerrada = false;
   let animando = false;
   let pronta = false;
   let raf = 0;
   let esperaDoResize: ReturnType<typeof setTimeout> | undefined;
   let avisouTexto = false;
   let avisouFim = false;
   let avisouInicio = false;

   let W = 0;
   let H = 0;
   let dpr = 1;
   let t = 0;
   let ultimo = 0;
   let brilho = BRILHO_PADRAO;
   let estrelas: {
      x: number;
      y: number;
      r: number;
      f: number;
      v: number;
   }[] = [];
   let faiscas: Faisca[] = [];
   let fogos: Fogo[] = [];
   let brasas: { x: number; y: number; vida: number; c: Cor }[] = [];
   let alvos: { x: number; y: number }[] = [];
   let emitidas = 0;
   let salvaI = 0;
   let proximo = 0;
   let imagens: { trem: HTMLImageElement; limpo: HTMLImageElement } | null =
      null;
   let aviaoPronto: {
      trem: HTMLCanvasElement;
      limpo: HTMLCanvasElement;
   } | null = null;
   let pistaPronta: HTMLCanvasElement | null = null;
   const carimbos = new Map<string, HTMLCanvasElement>();

   const liberarTexto = () => {
      if (avisouTexto) return;
      avisouTexto = true;
      onTexto();
   };
   const liberarTudo = () => {
      liberarTexto();
      if (avisouFim) return;
      avisouFim = true;
      onFim();
   };

   const estreita = () => W < 700 || H > W;
   const chaoDaPista = () => H * 0.915;
   const tam = () => Math.max(230, Math.min(W * 0.26, 380));

   const lerCor = (): Cor => {
      const valor = getComputedStyle(cv).getPropertyValue(varBrilho).trim();
      if (!valor) return BRILHO_PADRAO;
      const tela = document.createElement("canvas");
      tela.width = tela.height = 1;
      const x = contexto(tela, { willReadFrequently: true });
      // Se o navegador não entender o valor, o `fillStyle` anterior fica.
      x.fillStyle = cor(BRILHO_PADRAO, 1);
      x.fillStyle = valor;
      x.fillRect(0, 0, 1, 1);
      const d = x.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2]];
   };

   /** Pontos que formam "2027", lidos de um texto desenhado fora da tela. */
   const lerAlvos = () => {
      const o = document.createElement("canvas");
      const larg = Math.min(W * 0.86, H * 0.78, 760);
      const x = contexto(o, { willReadFrequently: true });
      const fonte = (f: number) =>
         `800 ${f}px Roboto,"Segoe UI",Arial,sans-serif`;
      let f = larg * 0.44;
      o.width = larg;
      o.height = f * 1.1;
      x.font = fonte(f);
      f *= (larg * 0.97) / x.measureText("2027").width;
      o.height = Math.ceil(f * 0.86);
      x.font = fonte(f);
      x.textAlign = "center";
      x.textBaseline = "alphabetic";
      x.fillText("2027", larg / 2, f * 0.79);
      const d = x.getImageData(0, 0, o.width, o.height).data;
      const passoDaGrade = Math.max(3.8, larg / 118);
      const r: { x: number; y: number }[] = [];
      for (let j = 0; j < o.height; j += passoDaGrade)
         for (let i = 0; i < o.width; i += passoDaGrade)
            if (d[((j | 0) * o.width + (i | 0)) * 4 + 3] > 120)
               r.push({
                  x: (W - larg) / 2 + i + sorte(-0.6, 0.6),
                  y: H * 0.285 - o.height / 2 + j + sorte(-0.6, 0.6),
               });
      for (let i = r.length - 1; i > 0; i--) {
         const k = (Math.random() * (i + 1)) | 0;
         [r[i], r[k]] = [r[k], r[i]];
      }
      return r;
   };

   /**
    * Decolagem: corre na pista, roda pelo trem principal e sobe para onde o
    * nariz aponta. Tela estreita: entra pela esquerda, corrida curta e subida
    * forte, afastando-se. Tela larga: começa inteiro na pista e sai pelo alto.
    */
   const aviao = (instante: number) => {
      const e = estreita();
      const T = tam();
      const h = T * PROPORCAO;
      const chao = chaoDaPista() + 2;
      const k = ac(e ? 0 : 0.35, 3.1, instante);
      const s = e ? 0.45 * k + 0.55 * k * k : k * k * (1.6 - 0.6 * k);
      const x0 = e ? -0.15 * T : PIVO[0] * T + 10;
      const x1 = W + 0.75 * T;
      const x = x0 + s * (x1 - x0);
      const xr = e ? 0.17 * W : x0 + (x1 - x0) * 0.14;
      const r = e ? 0.25 * W : 0.3 * (W - xr);
      // Inclinação da subida: a que chega à altura de saída, com teto.
      const alvo = chao - H * 0.31 - h * 0.25;
      const gama = e
         ? 45 * RAD
         : Math.min(30 * RAD, Math.atan(alvo / (W - xr - 0.5 * r)));
      const giro = e
         ? 32 * RAD
         : Math.min(25 * RAD, Math.max(14 * RAD, gama * 0.9));
      let subiu = 0;
      const n = 32;
      const dx = Math.max(0, x - xr) / n;
      for (let i = 0; i < n; i++)
         subiu += Math.tan(gama * rampa(xr + (i + 0.5) * dx, xr, xr + r)) * dx;
      const ang = -(
         12 * RAD * rampa(x, xr - 0.25 * r, xr + 0.3 * r) +
         (giro - 12 * RAD) * rampa(x, xr + 0.3 * r, xr + 1.3 * r)
      );
      const esc = 1 - (e ? 0.3 : 0.15) * rampa(x, xr, x1);
      return { x, y: chao - subiu, ang, k, subiu, esc };
   };

   /** Converte um ponto do desenho do avião para a tela. */
   const noAviao = (p: ReturnType<typeof aviao>, [u, v]: number[]) => {
      const T = tam() * p.esc;
      const dx = (u - PIVO[0]) * T;
      const dy = (v - PIVO[1]) * T * PROPORCAO;
      const c = Math.cos(p.ang);
      const s = Math.sin(p.ang);
      return [p.x + dx * c - dy * s, p.y + dx * s + dy * c];
   };

   /** Rasteriza uma vez por tamanho: o SVG a cada quadro custa caro. */
   const prepararAviao = () => {
      if (!imagens) return null;
      const rasterizar = (imagem: HTMLImageElement) => {
         const tela = document.createElement("canvas");
         tela.width = Math.ceil(tam() * dpr);
         tela.height = Math.ceil(tam() * PROPORCAO * dpr);
         contexto(tela).drawImage(imagem, 0, 0, tela.width, tela.height);
         return tela;
      };
      return {
         trem: rasterizar(imagens.trem),
         limpo: rasterizar(imagens.limpo),
      };
   };

   const desenharAviao = (p: ReturnType<typeof aviao>) => {
      if (!aviaoPronto) return;
      const w = tam() * p.esc;
      const h = w * PROPORCAO;
      const x = -PIVO[0] * w;
      const y = -PIVO[1] * h;
      const surgiu = ac(0, 0.35, t);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.ang);
      g.globalAlpha = surgiu;
      // Facho do farol.
      const fx = x + FAROL[0] * w;
      const fy = y + FAROL[1] * h;
      const luz = g.createLinearGradient(fx, fy, fx + w * 0.7, fy);
      luz.addColorStop(0, "rgba(255,244,214,.3)");
      luz.addColorStop(1, "rgba(255,244,214,0)");
      g.fillStyle = luz;
      g.beginPath();
      g.moveTo(fx, fy);
      g.lineTo(fx + w * 0.7, fy - h * 0.16);
      g.lineTo(fx + w * 0.7, fy + h * 0.24);
      g.closePath();
      g.fill();
      const trem = 1 - ac(6, 6 + h * 0.4, p.subiu);
      if (trem < 1) g.drawImage(aviaoPronto.limpo, x, y, w, h);
      if (trem > 0) {
         g.globalAlpha *= trem;
         g.drawImage(aviaoPronto.trem, x, y, w, h);
         g.globalAlpha = surgiu;
      }
      if ((t * 1.4) % 1 < 0.09) {
         const ex = x + ESTROBO[0] * w;
         const ey = y + ESTROBO[1] * h;
         const r = w * 0.05;
         const clarao = g.createRadialGradient(ex, ey, 0, ex, ey, r);
         clarao.addColorStop(0, "#fff");
         clarao.addColorStop(1, "rgba(255,255,255,0)");
         g.fillStyle = clarao;
         g.fillRect(ex - r, ey - r, 2 * r, 2 * r);
      }
      g.restore();
   };

   const foguete = (x: number, y: number, c: Cor, n: number, v = 1) => {
      const q = Math.min(W, H) * 0.0062 * v;
      for (let i = 0; i < n; i++) {
         const a = (i / n) * 6.283 + sorte(-0.05, 0.05);
         const r = q * (i % 3 ? sorte(0.82, 1.05) : sorte(0.3, 0.6)) * 60;
         fogos.push({
            x,
            y,
            vx: Math.cos(a) * r,
            vy: Math.sin(a) * r,
            vida: 0,
            dura: sorte(1.2, 2.1),
            c: i % 4 ? c : BRANCO,
         });
      }
      brasas.push({ x, y, vida: 0, c });
   };

   const passo = (dt: number) => {
      t += dt;
      // O rastro solta uma faísca para cada ponto do número.
      const querer = Math.floor(ac(1.0, 2.9, t) * alvos.length);
      while (emitidas < querer) {
         const a = alvos[emitidas++];
         const [qx, qy] = noAviao(aviao(t - Math.random() * dt), CAUDA);
         faiscas.push({
            x: qx,
            y: qy,
            vx: sorte(-46, 10),
            vy: sorte(-22, 34),
            a,
            vai: Math.max(2.35, t + 0.35) + sorte(0, 0.6),
            f: sorte(0, 6),
            r: sorte(0.8, 1.25),
         });
      }
      for (const f of faiscas) {
         if (t > f.vai) {
            const k = 15;
            const am = 6.6;
            f.vx += ((f.a.x - f.x) * k - f.vx * am) * dt;
            f.vy += ((f.a.y - f.y) * k - f.vy * am) * dt;
         } else {
            f.vy += 16 * dt;
            f.vx *= 1 - 1.1 * dt;
            f.vy *= 1 - 1.1 * dt;
         }
         f.x += f.vx * dt;
         f.y += f.vy * dt;
      }
      while (salvaI < SALVA.length && t > SALVA[salvaI][0]) {
         const [, fx, fy, ouro] = SALVA[salvaI++];
         foguete(W * fx, H * fy, ouro ? OURO : brilho, W < 600 ? 64 : 100);
      }
      if (t > proximo) {
         proximo = t + sorte(1.5, 2.8);
         const lado = Math.random() < 0.5;
         foguete(
            W * (lado ? sorte(0.05, 0.22) : sorte(0.78, 0.95)),
            H * sorte(0.1, 0.42),
            Math.random() < 0.5 ? OURO : brilho,
            W < 600 ? 50 : 80,
            0.8
         );
      }
      for (const f of fogos) {
         f.vida += dt;
         const a = Math.pow(0.18, dt);
         f.vx *= a;
         f.vy = f.vy * a + 34 * dt;
         f.x += f.vx * dt;
         f.y += f.vy * dt;
      }
      for (const b of brasas) b.vida += dt;
      fogos = fogos.filter((f) => f.vida < f.dura);
      brasas = brasas.filter((b) => b.vida < 0.9);
   };

   /** Desenho pronto uma vez e carimbado: degradê a cada quadro custa caro. */
   const carimbo = (c: Cor, cheio: boolean) => {
      const chave = c.join() + cheio;
      let s = carimbos.get(chave);
      if (s) return s;
      const lado = cheio ? 16 : 128;
      const m = lado / 2;
      s = document.createElement("canvas");
      s.width = s.height = lado;
      const x = contexto(s);
      if (cheio) {
         x.fillStyle = cor(c, 1);
         x.beginPath();
         x.arc(m, m, m, 0, 7);
         x.fill();
      } else {
         const h = x.createRadialGradient(m, m, 0, m, m, m);
         h.addColorStop(0, cor(c, 1));
         h.addColorStop(1, cor(c, 0));
         x.fillStyle = h;
         x.fillRect(0, 0, lado, lado);
      }
      carimbos.set(chave, s);
      return s;
   };

   const brilhar = (x: number, y: number, R: number, c: Cor, a: number) => {
      g.globalAlpha = a;
      g.drawImage(carimbo(c, false), x - R, y - R, 2 * R, 2 * R);
      g.globalAlpha = 1;
   };

   const pintarPista = (alvo: CanvasRenderingContext2D, instante: number) => {
      const y = chaoDaPista();
      alvo.fillStyle = "#070b14";
      alvo.fillRect(0, y, W, H - y);
      // Serra ao fundo.
      alvo.fillStyle = "#0b1120";
      alvo.beginPath();
      alvo.moveTo(0, y);
      for (let i = 0; i <= 40; i++) {
         const altura =
            0.018 +
            0.022 * Math.abs(Math.sin(i * 0.55) + 0.5 * Math.sin(i * 1.3));
         alvo.lineTo((i / 40) * W, y - H * altura);
      }
      alvo.lineTo(W, y);
      alvo.fill();
      const n = Math.max(12, Math.round(W / 64));
      for (let fila = 0; fila < 2; fila++)
         for (let i = 0; i <= n; i++) {
            const on = ac((i / n) * 0.55, (i / n) * 0.55 + 0.12, instante);
            if (!on) continue;
            const x = ((i + (fila ? 0.5 : 0)) / n) * W;
            const yy = y + 4 + fila * H * 0.035;
            const r = 1.5 + fila * 0.9;
            const c: Cor = fila ? [150, 190, 255] : OURO;
            alvo.globalAlpha = 0.55 * on;
            alvo.drawImage(
               carimbo(c, false),
               x - r * 7,
               yy - r * 7,
               r * 14,
               r * 14
            );
            alvo.globalAlpha = on;
            alvo.drawImage(
               carimbo([255, 255, 255], true),
               x - r * 0.8,
               yy - r * 0.8,
               r * 1.6,
               r * 1.6
            );
            alvo.globalAlpha = 1;
         }
   };

   const pista = () => {
      if (t < 0.7) {
         pintarPista(g, t);
         return;
      }
      const topo = Math.floor(chaoDaPista() - H * 0.07);
      if (!pistaPronta) {
         pistaPronta = document.createElement("canvas");
         pistaPronta.width = cv.width;
         pistaPronta.height = Math.ceil((H - topo) * dpr);
         const x = contexto(pistaPronta);
         x.setTransform(dpr, 0, 0, dpr, 0, -topo * dpr);
         pintarPista(x, 1);
      }
      g.drawImage(pistaPronta, 0, topo, W, pistaPronta.height / dpr);
   };

   const desenhar = () => {
      g.clearRect(0, 0, W, H);
      for (const e of estrelas) {
         g.fillStyle = `rgba(226,235,255,${0.35 + 0.45 * Math.sin(t * e.v + e.f) ** 2})`;
         g.fillRect(e.x, e.y, e.r, e.r);
      }
      g.globalCompositeOperation = "lighter";
      for (const b of brasas) {
         const k = 1 - b.vida / 0.9;
         brilhar(b.x, b.y, Math.min(W, H) * 0.34, b.c, 0.3 * k * k);
      }
      g.lineCap = "round";
      for (const f of fogos) {
         const k = 1 - f.vida / f.dura;
         g.strokeStyle = cor(f.c, k);
         g.lineWidth = 1.8 * k + 0.4;
         g.beginPath();
         g.moveTo(f.x, f.y);
         g.lineTo(f.x - f.vx * 0.07, f.y - f.vy * 0.07);
         g.stroke();
      }
      g.globalCompositeOperation = "source-over";
      pista();
      g.globalCompositeOperation = "lighter";
      const base = Math.max(1.5, Math.min(W * 0.86, H * 0.78, 760) / 330);
      const halo = ac(3.1, 4.2, t);
      if (halo)
         brilhar(W / 2, H * 0.285, Math.min(W * 0.6, 520), brilho, 0.26 * halo);
      // Riscos das faíscas rápidas: um traço só por cor.
      const riscos = new Map<Cor, Path2D>();
      g.lineWidth = base;
      for (const f of faiscas) {
         const rapida = f.vx * f.vx + f.vy * f.vy > 8100;
         const pousou = t > f.vai + 0.9;
         const c = pousou
            ? f.f < 1.8
               ? BRANCO
               : OURO
            : f.f < 2.4
              ? brilho
              : OURO;
         const r = base * f.r;
         if (rapida) {
            let p = riscos.get(c);
            if (!p) riscos.set(c, (p = new Path2D()));
            p.moveTo(f.x, f.y);
            p.lineTo(f.x - f.vx * 0.035, f.y - f.vy * 0.035);
         }
         g.globalAlpha = pousou
            ? 0.86 + 0.14 * Math.sin(t * 2.6 + f.f * 2 + f.a.x * 0.02)
            : 1;
         g.drawImage(carimbo(c, true), f.x - r, f.y - r, 2 * r, 2 * r);
      }
      g.globalAlpha = 1;
      for (const [c, p] of riscos) {
         g.strokeStyle = cor(c, 0.7);
         g.stroke(p);
      }
      g.globalCompositeOperation = "source-over";
      const p = aviao(t);
      if (p.k < 1) desenharAviao(p);
   };

   const medir = () => ({
      largura: cv.clientWidth || window.innerWidth,
      altura: cv.clientHeight || window.innerHeight,
   });

   const montar = () => {
      ({ largura: W, altura: H } = medir());
      dpr = Math.min(window.devicePixelRatio || 1, estreita() ? 1.5 : 2);
      cv.width = W * dpr;
      cv.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      t = 0;
      ultimo = 0;
      faiscas = [];
      fogos = [];
      brasas = [];
      emitidas = 0;
      salvaI = 0;
      proximo = 5.6;
      estrelas = Array.from({ length: Math.round((W * H) / 5200) }, () => ({
         x: Math.random() * W,
         y: Math.pow(Math.random(), 1.3) * H * 0.8,
         r: sorte(0.4, 1.4),
         f: sorte(0, 6),
         v: sorte(0.6, 2),
      }));
      alvos = lerAlvos();
      aviaoPronto = prepararAviao();
      pistaPronta = null;
   };

   const avancar = (ate: number) => {
      while (t < ate) passo(1 / 60);
   };

   const pintarFinal = () => {
      avancar(5.2);
      fogos = [];
      brasas = [];
      desenhar();
   };

   const falhar = () => {
      animando = false;
      cancelAnimationFrame(raf);
      liberarTudo();
   };

   const quadro = (agora: number) => {
      // Pelo tempo real, em fatias curtas: aparelho lento não vê câmera lenta.
      let dt = ultimo ? Math.min(0.1, (agora - ultimo) / 1000) : 0;
      ultimo = agora;
      try {
         do {
            const d = Math.min(dt, 1 / 30);
            passo(d);
            dt -= d;
         } while (dt > 1e-4);
         desenhar();
      } catch {
         falhar();
         return;
      }
      if (!avisouInicio) {
         avisouInicio = true;
         onInicio?.();
      }
      if (t >= INICIO_DO_TEXTO) liberarTexto();
      if (t >= FIM_DA_ANIMACAO) liberarTudo();
      if (t >= PARADA_DA_CENA) {
         animando = false;
         return;
      }
      raf = requestAnimationFrame(quadro);
   };

   const retomar = () => {
      ultimo = 0;
      raf = requestAnimationFrame(quadro);
   };

   const aoMudarVisibilidade = () => {
      if (!animando) return;
      cancelAnimationFrame(raf);
      if (!document.hidden) retomar();
   };

   const aoRedimensionar = () => {
      clearTimeout(esperaDoResize);
      esperaDoResize = setTimeout(() => {
         const { largura, altura } = medir();
         if (!pronta || (largura === W && altura === H)) return;
         // Remonta no tamanho novo e volta ao ponto em que estava.
         const instante = t;
         try {
            montar();
            if (animando) avancar(Math.min(instante, 6));
            else pintarFinal();
         } catch {
            falhar();
         }
      }, 200);
   };

   const comecar = async () => {
      let comImagem = true;
      try {
         const [trem, limpo] = await Promise.all([
            carregarImagem("/ano-novo/kc390-trem.svg"),
            carregarImagem("/ano-novo/kc390.svg"),
         ]);
         imagens = { trem, limpo };
      } catch {
         comImagem = false;
      }
      if (encerrada) return;

      try {
         g = contexto(cv);
         // Lido só agora: o tema da organização já está no <html>.
         brilho = lerCor();
         montar();
         pronta = true;
         if (calmo || !comImagem) {
            liberarTudo();
            pintarFinal();
            return;
         }
         animando = true;
         if (!document.hidden) retomar();
      } catch {
         falhar();
      }
   };

   window.addEventListener("resize", aoRedimensionar);
   document.addEventListener("visibilitychange", aoMudarVisibilidade);
   void comecar();

   return () => {
      encerrada = true;
      animando = false;
      cancelAnimationFrame(raf);
      clearTimeout(esperaDoResize);
      window.removeEventListener("resize", aoRedimensionar);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
   };
}
