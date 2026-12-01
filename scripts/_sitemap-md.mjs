// sitemap.md — o índice do site em Markdown, gerado do que já existe.
//
// A especificação de legibilidade para agentes (Vercel Agent Readability)
// espera um /sitemap.md com headings e links. Em vez de uma segunda lista
// escrita à mão — que divergia da XML na primeira rota nova — este script
// lê o out/sitemap.xml e o <title> de cada página exportada, e monta o
// documento a partir deles. Corre no postbuild, depois do export.
//
//   node scripts/_sitemap-md.mjs         escreve out/sitemap.md

import { readFile, writeFile, access } from "node:fs/promises";
import { join } from "node:path";

const OUT = join(process.cwd(), "out");
const BASE = "https://aocentimo.pt";

/** texto de título sem entidades HTML — as cinco do costume chegam */
function desescapar(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'");
}

/** o <title> de uma rota no out/, sem o sufixo « · AO CÊNTIMO» */
async function tituloDe(caminho) {
  // o export é plano: /salario vive em out/salario.html — a pasta com o
  // mesmo nome só tem payloads RSC, não o documento
  const ficheiro =
    caminho === "/"
      ? join(OUT, "index.html")
      : join(OUT, `${caminho.slice(1)}.html`);
  try {
    await access(ficheiro);
  } catch {
    return null;
  }
  const html = await readFile(ficheiro, "utf8");
  const m = html.match(/<title>([^<]*)<\/title>/);
  if (!m) return null;
  return desescapar(m[1]).replace(/ · AO CÊNTIMO$/, "");
}

const xml = await readFile(join(OUT, "sitemap.xml"), "utf8");
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
  // a home entra como «https://aocentimo.pt» — sem barra, e o caminho
  // vazio não é a raiz para a resolução do ficheiro
  const caminho = m[1].replace(BASE, "");
  return caminho === "" ? "/" : caminho;
});
if (urls.length === 0) {
  console.error("FALHA: o sitemap.xml não tem URLs");
  process.exit(1);
}

const entradas = [];
for (const caminho of urls) {
  const titulo = (await tituloDe(caminho)) ?? caminho;
  entradas.push({ caminho, titulo });
}

const glossario = entradas.filter((e) => e.caminho.startsWith("/aprender/"));
const paginas = entradas.filter((e) => !e.caminho.startsWith("/aprender/"));

const linhas = [
  "# AO CÊNTIMO — mapa do site",
  "",
  "> Índice completo das páginas públicas, gerado a partir do sitemap.xml no build. Para uma leitura orientada a agentes, ver [llms.txt](https://aocentimo.pt/llms.txt).",
  "",
  "## Páginas",
  "",
  ...paginas.map((e) => `- [${e.titulo}](${e.caminho === "/" ? BASE : `${BASE}${e.caminho}`})`),
  "",
  "## Glossário",
  "",
  ...glossario.map((e) => `- [${e.titulo}](${BASE}${e.caminho})`),
  "",
];

await writeFile(join(OUT, "sitemap.md"), linhas.join("\n"));
console.log(
  `sitemap.md: ${paginas.length} páginas + ${glossario.length} termos do glossário`,
);
