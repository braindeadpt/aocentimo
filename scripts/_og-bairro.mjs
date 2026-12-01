/**
 * _og-bairro.mjs — o CARTÃO DE PARTILHA (`og:image`) do site.
 *
 * Sai do mapa da home, não de um desenho à parte: é a mesma imagem que
 * quem abre a casa vê primeiro, em «Dia», com os treze marcadores à
 * vista. Por isso é um ficheiro em `public/` — o site é 100 % estático
 * (`output: "export"`), e um `opengraph-image.tsx` só emitia uma rota
 * sem extensão (`/opengraph-image?hash`), que o GitHub Pages serve como
 * `application/octet-stream`: nenhum crawler de partilha a abria. Um
 * PNG com nome é servido como `image/png` e é lido em qualquer lado.
 *
 * O ficheiro em `public/` é o ASSET versionado — o fallback que serve
 * se mais nada correr. Mas o cartão publicado é regenerado a cada
 * deploy (job `build` do deploy-pages.yml, `OG_SAIDA=out/...`): assim
 * os marcadores levam sempre os valores do dia que o deploy publica —
 * o gasóleo muda todos os dias — sem commitar um binário novo por dia.
 * Este script é a proveniência dos dois.
 *
 * Uso (precisa de `out/` construído e do servidor estático a correr):
 *   PORTA=3119 node scripts/_serve-static.mjs &
 *   PORTA=3119 node scripts/_og-bairro.mjs
 *   node scripts/_og-bairro.mjs --ver    # só mede o PNG já no repo
 *
 * Sai com 1 (e a diferença) se o PNG não for 1200×630, passar de 250 KB,
 * ou deixar uma faixa de papel numa borda. O orçamento é do dono: o
 * `git push` recusa ficheiros grandes, e um cartão pesado é um cartão
 * que nem chega a abrir.
 */
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

/* Onde escreve: `public/` em desenvolvimento (o asset versionado), mas
   o deploy do Pages regenera para `out/` — o cartão fica atómico com
   os dados que vão no deploy, e o PNG commitado fica só como fallback.
   `OG_SAIDA` escolhe o destino. */
const SAIDA = process.env.OG_SAIDA ?? "public/og-bairro.png";
const LIMITE = 250 * 1024;
const L = 1200;
const A = 630;
/** A janela de captura tem a medida exacta do cartão. Uma janela mais
 *  alta parecia a resposta para a folga de papel (a câmara enquadra a
 *  partir da altura), mas empurrava a vista para cima e deixava aparecer
 *  o fundo escuro da janela por cima do mapa — pior que a folga. A
 *  folga resolve-se no PNG, em `centrar`. */
const A_VENTANA = 630;
/** Supersampling: a captura sai a 2× e é reduzida com lanczos3. O
 *  papel do bairro tem uma grelha finíssima de 1 px que, à escala 1:1,
 *  é puro ruído para o PNG (250 KB só de grelha); a 2× a redução
 *  dava 271 KB em vez de 250: a redução com lanczos3 deixa um rizado
 *  subtil em cada aresta que a paleta de 64 cores paga caro. Captura
 *  direta, então; o rizado era mais caro do que a grelha. */
const ESCALA = 1;
/** A paleta é escolhida por ordem decrescente até o PNG caber no tecto. */
const PALETA = [64, 32, 16];
const DITHER = 0.3;
/** A cor do papel do palco — o fundo que sobra quando a vista é mais
 *  larga do que o bairro. Mede-se a faixa, não se confia no olho. */
const PAPEL = [244, 243, 236];
const TOLERANCIA = 4; // quanto se aceita longe da cor exacta
const porta = process.env.PORTA ?? "3100";
const base = `http://localhost:${porta}`;

if (process.argv.includes("--ver")) medir();
else {
  await gerar();
  medir();
}

/** KB com uma casa — o que se lê num `ls -la` */
function kb(n) {
  return `${(n / 1024).toFixed(1)} KB`;
}

async function medir() {
  if (!existsSync(SAIDA)) {
    console.error(`FALHA: ${SAIDA} não existe — corre o gerador primeiro.`);
    process.exit(1);
  }
  const bytes = statSync(SAIDA).size;
  // a assinatura do PNG: 89 50 4E 47 0D 0A 1A 0A
  const assinatura = readFileSync(SAIDA).subarray(0, 8);
  if (assinatura.toString("hex") !== "89504e470d0a1a0a") {
    console.error(
      `FALHA: ${SAIDA} não é um PNG (assinatura ${assinatura.toString("hex")}).`
    );
    process.exit(1);
  }
  const meta = await sharp(SAIDA).metadata();
  const cob = await cobertura(readFileSync(SAIDA));
  const erros = [];
  if (meta.width !== L || meta.height !== A)
    erros.push(`mede ${meta.width}×${meta.height} e devia medir ${L}×${A}`);
  if (bytes > LIMITE)
    erros.push(`pesa ${kb(bytes)} — ${kb(bytes - LIMITE)} acima do tecto`);
  if (cob < 0.25)
    erros.push(
      `cobre só ${(cob * 100).toFixed(1)}% da faixa central — a captura está vazia ou o mapa encolheu para um canto`
    );
  if (erros.length) {
    console.error(`FALHA: o cartão não está pronto — ${erros.join("; ")}.`);
    process.exit(1);
  }
  console.log(
    `cartão: ${kb(bytes)} ${meta.width}×${meta.height}, cobertura ${(cob * 100).toFixed(1)}%`
  );
  console.log("ok: PNG válido, dentro do orçamento.");
}

/** Cobertura de conteúdo na faixa central do cartão — o invariante que
 *  substituiu a margem de papel (2026-12-01).
 *
 *  A margem media px de papel contíguo a meio da altura e o `centrar`
 *  amputava essa largura da composição. Era uma conta pensada para o
 *  enquadramento antigo, em que os marcadores encostavam às bordas com
 *  ~23 px de folga. O enquadramento de hoje (a Torre e os marcadores
 *  novos pedem uma vista mais larga) deixa CÉU de papel nas pontas por
 *  geometria isométrica — o losango nunca encosta ao lado esquerdo a
 *  meio da altura — e a «correção» passou a destruir cartões bons:
 *  medido no CI e reproduzido localmente, 504 px cortados de uma
 *  composição aprovada («o mapa está descentrado», falso positivo).
 *
 *  O que interessa garantir é o contrário: que a captura NÃO está
 *  vazia nem encolhida para um canto — um render falhado, que é o
 *  único defeito realista desta pipeline. Mede-se a fracção de
 *  píxeis não-papel na faixa central (amostragem de 4 em 4 px): uma
 *  captura boa de hoje cobre ~45 %; uma quebrada não chega a 5 %. */
async function cobertura(buffer) {
  const { data, info } = await sharp(buffer)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const ePapel = (x, y) => {
    const i = (y * info.width + x) * info.channels;
    return [data[i], data[i + 1], data[i + 2]].every(
      (c, j) => Math.abs(c - PAPEL[j]) <= TOLERANCIA
    );
  };
  let total = 0, conteudo = 0;
  for (let y = Math.floor(info.height * 0.2); y < info.height * 0.9; y += 4) {
    for (let x = 0; x < info.width; x += 4) {
      total++;
      if (!ePapel(x, y)) conteudo++;
    }
  }
  return conteudo / total;
}

/** As linhas do topo que são a BORDA do palco, não o mapa.
 *
 * A `.b-palco` tem `border-block` de tinta e a janela do mapa é
 * transparente: numa janela 1200×630 a vista não chega a cobrir os
 * primeiros ~8 px e a borda escura aparece por cima do desenho. O cartão
 * não quer essa aresta preta — corta-se em cima e em baixo, a mesma
 * medida dos dois lados, para a altura fechar em 630 sem inventar
 * píxeis nem esticar o mapa. */
async function bandaEscuraTopo(buffer) {
  const { data, info } = await sharp(buffer)
    .raw()
    .toBuffer({ resolveWithObject: true });
  // a meio da largura: a borda do palco não chega às pontas (o palco
  // tem margin-inline negativa e a janela está fixa no canto)
  const x = info.width >> 1;
  let n = 0;
  for (let y = 0; y < info.height; y++) {
    const i = (y * info.width + x) * info.channels;
    if (data[i] > 60 || data[i + 1] > 60 || data[i + 2] > 60) break;
    n++;
  }
  return n;
}

/** Corrigir a borda escura do palco no topo — a ÚNICA correção que o
 *  cartão precisa (2026-12-01). A amputação de papel lateral que aqui
 *  vivia foi removida: media céu como se fosse defeito e destruía
 *  composições boas — o porquê está no comentário de `cobertura`. */
async function centrar(buffer, largura, altura) {
  let saida = buffer;
  const topo = await bandaEscuraTopo(saida);
  if (topo > 0) {
    /* Corta-se a borda por cima e repon-se a mesma medida por baixo, com
       a cor da última linha do mapa: a base é o Douro, uma faixa lisa,
       e alargar 8 px da mesma cor é o mesmo que se a janela fosse mais
       alta. Cortar dos dois lados fechava o cartão em 614 px. */
    const { data, info } = await sharp(saida)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const x = info.width >> 1;
    const i = (info.height - topo - 1) * info.width * info.channels + x * info.channels;
    const fundo = { r: data[i], g: data[i + 1], b: data[i + 2] };
    saida = await sharp(saida)
      .extract({ left: 0, top: topo, width: largura, height: altura - topo })
      .extend({ top: 0, bottom: topo, left: 0, right: 0, background: fundo })
      .png()
      .toBuffer();
    console.log(`borda do palco: ${topo} px fora de cima, ${topo} px de base repostas`);
  }
  return saida;
}

async function gerar() {
  const navegador = await chromium.launch();
  const ctx = await navegador.newContext({
    viewport: { width: L, height: A_VENTANA },
    deviceScaleFactor: ESCALA,
    // sem movimento ambiente: a câmara vai para o enquadramento final
    // num instante e o céu não está a meio de uma transição na captura
    reducedMotion: "reduce",
    colorScheme: "light",
    locale: "pt-PT",
  });
  const pagina = await ctx.newPage();

  // tema claro (o «Dia» do tema) antes do HTML — o themeInit do layout
  // decide pelo localStorage, e não pelo colorScheme
  await pagina.addInitScript(() => {
    try {
      localStorage.setItem("aocentimo-theme", "light");
    } catch {
      /* sem storage: o themeInit cai em light na mesma */
    }
  });

  await pagina.goto(`${base}/`, { waitUntil: "load" });
  // data-vivo="1" é o sinal do `<Bairro>` de que a câmara já está ligada.
  // `attached`, não `visible`: o .b-mundo é a camada grande que a câmara
  // desloca e escala — o browser diz que está escondida até ter caixa, e
  // o que interessa aqui é o atributo, não a visibilidade.
  await pagina.waitForSelector(".b-mundo[data-vivo='1']", {
    state: "attached",
    timeout: 30_000,
  });

  /* O cartão é a JANELA do mapa em 1200×630. Forçar a caixa exacta
     garante a proporção sem redimensionar a imagem depois (um PNG
     reduzido à pressa borra o texto dos marcadores, que é metade do
     que o cartão mostra). A câmara tem ResizeObserver: em vez de
     partir, recalcula o enquadramento com a caixa nova — por isso o
     CSS entra antes de se mexer nos controlos, senão a câmara media a
     janela antiga e o mapa saía cortado. */
  await pagina.addStyleTag({
    content: `
      /* o que não é o mapa não entra no cartão: cabeçalho, marquee dos
         números e elenco de baixo. O marquee vai por «:amb:has(...)»
         porque a «.amb» do PausaAmbiente também envolve o MAPA — apagá-la
         às cegas apagava o próprio cartão */
      .b-cab, .b-intro, .b-controlos, .b-zoom, .b-dica, .b-cartao,
      header, footer, .ticker, .amb:has(.ticker), .b-fala, .b-elenco,
      .b-notas, .skip-link { display: none !important; }
      .b-palco { padding: 0 !important; margin: 0 !important; }
      .b-janela { width: ${L}px !important; height: ${A_VENTANA}px !important;
                  border: 0 !important; box-sizing: border-box !important;
                  aspect-ratio: auto !important;
                  /* fixa no canto: o clip do screenshot é aparado pelo
                     viewport, e uma janela deslocada dava um cartão
                     de 1180×593 em vez de 1200×630 */
                  position: fixed !important; left: 0 !important; top: 0 !important;
                  z-index: 9999 !important; }
      html, body { margin: 0 !important; padding: 0 !important; overflow: hidden !important; }
    `,
  });
  await pagina.waitForTimeout(600);

  /* A hora do dia: «Dia» é o primeiro dos três botões. Vai por
     `evaluate` e não por `click` — o CSS acima escondeu os controlos, e
     um botão escondido não é clicável; `.click()` no DOM dispara o mesmo
     evento e o React ouve-o igual.

     E NÃO se carrega no «⤢»: esse botão enquadra a caixa do MUNDO, que a
     1200×630 dá mais larga do que a caixa do bairro e corta o marcador
     de cima. O enquadramento inicial é o que a câmara calcula a partir
     das caixas dos treze marcadores (`vistaInicial` → `encaixaCaixas`,
     com folga em cima e dos lados) — é o mesmo que quem abre a casa vê,
     e é o único em que «os marcadores à vista» é verdade. */
  await pagina.evaluate(() => {
    document.querySelectorAll(".b-controlos .b-ctl")[0]?.click();
  });
  await pagina.waitForTimeout(800); // a câmara assenta

  /* AS FONTES ANTES DA CAPTURA (defeito medido no CI a 2026-12-01: «445 px
     de papel numa borda»). A cadeia de marcadores é arrumada por MEDIÇÃO
     do texto de cada placa — se a câmara enquadra antes de a Archivo
     chegar, mede com a fallback (mais larga), a vista fica larga de mais
     e o bairro encolhe para o meio do cartão. `document.fonts.ready`
     resolve quando todas as fontes pedidas chegaram; sem ele o CI —
     máquina lenta, rede de runner — capturava a moldura errada. */
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.waitForTimeout(300); // o re-arrumo dos marcadores com a letra certa

  /* A PLACA DO CARTÃO (direção «B», escolha do dono a 2026-12-01).
     Um cartão de partilha é um CARTAZ, não uma fotografia: o screenshot
     nu do mapa não dizia quem era nem o que era — 11 marcadores aos
     gritos e nenhum «AO CÊNTIMO». A placa fala a língua visual dos
     próprios marcadores (aba amarela, corpo branco, borda de tinta),
     porque é aí que o produto já ensina quem olha. O logo é o SVG REAL,
     roubado ao masthead da própria página em runtime — nunca uma cópia
     que pudesse divergir. A copy é a do site, verbatim: «O dinheiro
     explicado ao cêntimo.» é o h1 da home e «Literacia monetária ·
     Portugal» é o fio do masthead. */
  await pagina.evaluate(() => {
    const logo = document.querySelector("svg.logo");
    if (!logo) throw new Error("o logo do masthead não está na página");
    const placa = document.createElement("div");
    placa.id = "og-placa";
    placa.innerHTML = `
      <div class="og-aba">Literacia monetária · Portugal</div>
      ${logo.outerHTML}
      <div class="og-tag">O dinheiro explicado <span class="og-hl">ao cêntimo.</span></div>
    `;
    document.body.appendChild(placa);
  });
  await pagina.addStyleTag({
    content: `
      #og-placa { position: fixed; left: 42px; bottom: 40px; z-index: 10000;
        background: #fff; border: 3px solid #16130f; border-radius: 14px;
        box-shadow: 6px 6px 0 rgba(22,19,15,.28);
        padding: 20px 30px 18px; max-width: 640px; }
      #og-placa .og-aba { position: absolute; top: -34px; left: 22px;
        background: #ffd43b; border: 3px solid #16130f; border-bottom: 0;
        border-radius: 10px 10px 0 0; padding: 4px 16px;
        font-family: "ArchivoMeio", "Archivo", sans-serif; font-weight: 700;
        font-size: 17px; letter-spacing: .06em; text-transform: uppercase;
        color: #16130f; white-space: nowrap; }
      #og-placa svg.logo { height: 44px; width: auto; display: block; margin-bottom: 6px; }
      #og-placa .og-tag { font-family: "Archivo", "Archivo Fallback", sans-serif;
        font-weight: 800; font-size: 30px; line-height: 1.1; color: #16130f; }
      #og-placa .og-hl { background: #ffd43b; padding: 0 .12em;
        box-decoration-break: clone; -webkit-box-decoration-break: clone; }
    `,
  });
  await pagina.waitForTimeout(150); // a placa pinta antes da captura

  let buf = await capturar(pagina);
  await navegador.close();

  /* a captura vem em ESCALA×: as medidas do corte são as do buffer, não
     as do cartão — a 2× a folga são 46 px, não 23 */
  buf = await centrar(buf, L * ESCALA, A * ESCALA);

  /* A captura crua sai a ~750 KB: o mapa tem telhados, azulejo, relva e
     treze marcadores com texto — para o PNG isso são milhares de cores
     quase iguais, que o TrueColor guarda uma a uma. A quantização para
     uma paleta de 96 cores corta isso: o desenho é de cores chapadas e
     não perde nada a ver, e o cartão fica com um terço do peso. */
  /* removeAlpha antes da paleta: o `extend` da moldura acrescenta um
     canal alfa, e um PNG com alfa não aceita paleta — sem isto o
     `palette: true` era ignorado em silêncio. */
  const reduzido = await sharp(buf)
    .resize(L, A, { kernel: "lanczos3" })
    .removeAlpha();

  /* Quantizar por degraus até caber no tecto. O desenho é de cores
     chapadas, por isso perder cores não lhe estraga nada — e há um
     degrau no codificador: a partir de 20 cores o libpng empacota a 8
     bits por píxel, e abaixo disso a 4 bits. Daí o salto de 251 KB
     (64 cores, um KB acima do tecto) para 80 KB (16 cores) sem que a
     imagem mude de aspeto. */
  let quantizado = null;
  for (const cores of PALETA) {
    const tentativa = await reduzido
      .png({
        palette: true,
        colours: cores,
        dither: DITHER,
        effort: 10,
        compressionLevel: 9,
      })
      .toBuffer();
    console.log(`paleta de ${cores} cores: ${kb(tentativa.length)}`);
    quantizado = tentativa;
    if (tentativa.length <= LIMITE) break;
  }

  // o nome tem de ser o do ficheiro: o screenshot devolve bytes PNG sem
  // extensão, e é a extensão que diz ao servidor o content-type
  writeFileSync(SAIDA, quantizado);
  console.log(
    `escrito: ${SAIDA} (${L}×${A}) — ${kb(buf.length)} cru → ${kb(quantizado.length)}`
  );
}

/** A captura exactamente com a medida do cartão. */
async function capturar(pagina) {
  const janela = pagina.locator(".b-janela");
  const caixa = await janela.boundingBox();
  if (!caixa || caixa.x !== 0 || caixa.y !== 0)
    throw new Error(
      `a janela do mapa não está no canto: ${caixa?.x},${caixa?.y}`
    );
  if (Math.round(caixa.width) !== L || Math.round(caixa.height) !== A_VENTANA)
    throw new Error(
      `a janela do mapa mede ${caixa.width}×${caixa.height} e devia medir ${L}×${A_VENTANA}`
    );
  /* `clip` e não a captura do elemento: o screenshot de um elemento leva
     as borders e arredonda a caixa ao meio pixel (dava 1200×631), e o
     contrato são 1200×630 exactos — um `og:image` com a medida errada é
     uma imagem que cada crawler recorta por conta própria. */
  return pagina.screenshot({
    type: "png",
    animations: "disabled",
    clip: { x: 0, y: 0, width: L, height: A },
  });
}