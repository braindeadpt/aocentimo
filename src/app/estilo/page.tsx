import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { metaDeRota } from "@/lib/seo";
import { m } from "@/lib/messages";
import { comUnidade } from "@/lib/format";
import Link from "next/link";
import { Delta } from "@/components/Delta";
import { NumHero } from "@/components/NumHero";
import { Stat } from "@/components/Stat";
import { Figure } from "@/components/Figure";
import { EuroBar } from "@/components/EuroBar";
import { Source } from "@/components/Source";
import { Logo, LogoMark } from "@/components/Logo";
import { MotionDemo } from "./MotionDemo";
import { CampoCentimosDemo } from "./CampoCentimosDemo";
import { CampoCentimos } from "@/components/CampoCentimos";
import { Haltere } from "@/components/Haltere";
import { BarraTracos } from "@/components/BarraTracos";
import { AnelPontos } from "@/components/AnelPontos";
import { Valor } from "@/components/Valor";
import { IsometricoDemo } from "./IsometricoDemo";
import { Cartao } from "@/components/Cartao";
import { OrbeEstado } from "@/components/OrbeEstado";
import { Botao } from "@/components/Botao";
import { BotaoCopiar } from "@/components/BotaoCopiar";
import { Chip } from "@/components/Chip";
import { ControlosDemo } from "./ControlosDemo";
import { EstadosDemo } from "./EstadosDemo";
import { EstadoVazio } from "@/components/EstadoVazio";
import { ACarregar } from "@/components/ACarregar";
import { ZeroInformativo } from "@/components/ZeroInformativo";
import { Icone, IconeEmblema, type NomeIcone } from "@/components/Icone";
import { Pagina, PaginaDetalhe } from "@/components/Pagina";
import { PapelDefs } from "@/components/Papel";
import { PecaPapel } from "@/components/PecaPapel";
import { arestaRasgada } from "@/lib/materia";
import { cenarioCanonico, BRUTO_CANONICO } from "@/lib/canonico";
import { loadPainel } from "@/lib/data";
import { FINO, fmtEUR0, fmtNum, fmtPeriodo } from "@/lib/format";
import eur1m from "@data/sources/bpstat/euribor-1m-mensal.json";
import eur3m from "@data/sources/bpstat/euribor-3m-mensal.json";
import eur6m from "@data/sources/bpstat/euribor-6m-mensal.json";
import eur12m from "@data/sources/bpstat/euribor-12m-mensal.json";
import { TituloPagina } from "@/components/Voo";
import { JsonLd, webPage } from "@/lib/jsonld";

// indexável de propósito: é peça de portefólio, ligada do rodapé
export const metadata: Metadata = metaDeRota("/estilo");

// Euribor por prazo — cauda real de 24 meses para a comparação de rampas
const EURIBOR = [eur1m, eur3m, eur6m, eur12m].map((s) =>
  s.series.slice(-24)
);

// A história canónica em cêntimos por euro de custo — a demonstração do
// campo. Os valores saem do motor canónico (servidor), nunca escritos à mão.
const CAN = cenarioCanonico(BRUTO_CANONICO);
const EURO_CENTIMOS = (() => {
  const c = CAN;
  const porEuro = 100 / c.custoEmpresaMes;
  const mes = (v: number) => `${fmtEUR0(v)}/mês`;
  return {
    bruto: c.brutoMes,
    custo: c.custoEmpresaMes,
    partes: [
      { id: "tsu", rotulo: "TSU da empresa", rotuloCurto: "TSU", valor: c.tsuEntidadeMes * porEuro, tom: "sai" as const, detalhe: mes(c.tsuEntidadeMes) },
      { id: "irs", rotulo: "IRS retido", rotuloCurto: "IRS", valor: c.irsRetidoMes * porEuro, tom: "sai" as const, detalhe: mes(c.irsRetidoMes) },
      { id: "ss", rotulo: "Segurança Social", rotuloCurto: "SS", valor: c.ssMes * porEuro, tom: "sai" as const, detalhe: mes(c.ssMes) },
      { id: "fica", rotulo: "Chegam à tua conta", rotuloCurto: "Ficam-te", valor: c.liquidoMes * porEuro, tom: "fica" as const, detalhe: mes(c.liquidoMes) },
    ],
  };
})();
const EURO_SAEM = 100 - EURO_CENTIMOS.partes[3].valor;
const EURO_EQ = `De cada euro que a empresa gasta contigo (bruto de ${fmtEUR0(EURO_CENTIMOS.bruto)}): ${fmtNum(EURO_CENTIMOS.partes[3].valor)} cêntimos chegam à tua conta; ${fmtNum(EURO_CENTIMOS.partes[0].valor)} vão para a TSU da empresa, ${fmtNum(EURO_CENTIMOS.partes[1].valor)} para o IRS e ${fmtNum(EURO_CENTIMOS.partes[2].valor)} para a Segurança Social.`;

// ————— catálogo V4 (S1-05): dados das demonstrações —————

// Haltere: taxas oficiais «há um ano → agora», todas em % — a mesma
// série que a home usa (loadPainel), antes = valor − variação homóloga.
const HALTERE = (() => {
  const painel = loadPainel();
  const busca = (id: string) => painel?.series.find((s) => s.id === id);
  const defs = [
    { id: "inflacao-homologa", rotulo: "Inflação", rotuloCurto: "Infl." },
    { id: "euribor-3m-mensal", rotulo: "Euribor 3M", rotuloCurto: "Eur 3M" },
    { id: "euribor-12m-mensal", rotulo: "Euribor 12M", rotuloCurto: "Eur 12M" },
    { id: "ca-base", rotulo: "Cert. Aforro", rotuloCurto: "CA" },
    { id: "une-pt-total", rotulo: "Desemprego", rotuloCurto: "Desemp." },
  ];
  const categorias = defs
    .map((d) => {
      const s = busca(d.id);
      if (!s) return null;
      return { ...d, antes: s.valor - s.variacao.abs, agora: s.valor };
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);
  const ref = busca("inflacao-homologa");
  return {
    categorias,
    antes: ref ? fmtPeriodo(ref.variacao.periodo) : "antes",
    agora: ref ? fmtPeriodo(ref.t) : "agora",
  };
})();

// BarraTracos: o ano em pagamentos — 12 salários + subsídios de férias
// e de Natal (a estrutura do ano português, parte da história canónica).
const TRACOS_ANO = [
  { n: 12, tom: "neutro" as const, rotulo: "salários mensais" },
  { n: 2, tom: "fica" as const, rotulo: "subsídios de férias e de Natal" },
];

// AnelPontos: os 12 meses do ano canónico — cada ponto é um recibo de
// CAN.liquidoMes; jun e dez (verde) trazem os subsídios; o mês «agora»
// vem da série oficial mais recente (o HICP do painel).
const MESES_PT = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
const MESES_CURTO = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];
const ANEL_ANO = (() => {
  const hicp = loadPainel()?.series.find((s) => s.id === "hicp-pt-cp00");
  const mesAgora = Number(hicp?.t.split("-")[1] ?? 0);
  return {
    mesAgora,
    periodoAgora: hicp ? fmtPeriodo(hicp.t) : "",
    pontos: MESES_PT.map((rotulo, i) => ({
      id: `m${i + 1}`,
      rotulo,
      rotuloCurto: MESES_CURTO[i],
      tom: (i === 5 || i === 11 ? "fica" : "neutro") as "fica" | "neutro",
      atual: i + 1 === mesAgora,
    })),
  };
})();

const TOKENS: [string, string, string][] = [
  ["floor", "bg-floor", "#f6f2ea / #141a33 — chão da página (--chao)"],
  ["panel", "bg-panel", "#ffffff / #1d2442 — cartão e conteúdo (--papel)"],
  ["raised", "bg-raised", "#ffffff / #1d2442 — resultado (--papel)"],
  ["overlay", "bg-overlay", "#ffffff / #1d2442 — sobreposição (--papel)"],
  ["ink", "bg-ink", "#16130f / #f4efe4 — tinta e traço (--tinta)"],
  ["ink2", "bg-ink2", "#4a4540 / #c6c0b4 — secundário (--tinta-2)"],
  ["muted", "bg-muted", "#6e675e / #a49d90 — fontes e notas (--suave, AA)"],
  ["line", "bg-line", "#e4e1da / #2f3760 — divisões (--linha)"],
  ["line2", "bg-line2", "#6e675e / #a49d90 — regra e borda de campo (--suave)"],
  ["accent", "bg-accent", "#c73a1d / #ff7a5c — vermelho-txt, o que sai"],
  ["accent-ink", "bg-accent-ink", "#c73a1d / #ff7a5c — corte mais fundo"],
  ["keep", "bg-keep", "#0a7a4f / #3fc48a — verde-txt, o que fica contigo"],
  ["mark", "bg-mark", "#2445d6 / #8da2ff — azul: foco, fonte, acento neutro"],
  ["warn", "bg-warn", "#8a5f08 / #f0c468 — aviso"],
  ["up", "bg-up", "#c73a1d / #ff7a5c — sobe (mau em preços)"],
  ["down", "bg-down", "#0a7a4f / #3fc48a — desce (bom em preços)"],
  ["papel-sai", "bg-papel-sai", "#f0d5c6 — papel avermelhado, o troço arrancado (fixo nos dois temas)"],
  ["papel-sai-tinta", "bg-papel-sai-tinta", "#7a2a10 — a tinta desse papel (6,9:1)"],
  ["papel-fica", "bg-papel-fica", "#dcead4 — papel esverdeado, o que é teu (fixo)"],
  ["papel-fica-tinta", "bg-papel-fica-tinta", "#1d4f31 — a tinta desse papel (7,6:1)"],
];

const REGRAS = [
  "Verde só para «o teu dinheiro» — nunca decoração nem fundo genérico.",
  "Azul como marcador funcional na pele V5: foco, fonte e acento neutro.",
  "Vermelho só no dinheiro que sai do bolso — nunca no chrome.",
  "Claro por omissão — a folha de papel do bairro; o escuro é a noite sobre o Porto.",
];

// 1B-01 — o conjunto fechado de ícones, por família
const ICONES_PAGINAS: readonly NomeIcone[] = [
  "salario", "irs", "trabalho", "impostos", "precos", "inflacao",
  "credito", "casa", "poupanca", "dados", "aprender",
];
const ICONES_ACCOES: readonly NomeIcone[] = [
  "ver", "json", "copiar-ligacao", "repor", "abrir", "menu",
  "pesquisa", "sol", "lua",
];
const ICONES_ESTADO: readonly NomeIcone[] = [
  "em-dia", "a-recolher", "atrasado", "aviso", "informacao",
];

const REGRAS_SUPERFICIE = [
  "Cor chapada na V5: chão plano (#f6f2ea no claro, #141a33 na noite), sem malha nem textura.",
  "Cartões, resultados e menus usam papel (#ffffff / #1d2442), traço grosso de tinta e sombra dura.",
  "Sem gradientes decorativos, sem vidro e sem sombras difusas.",
  "overlay não leva texto muted — só ink/ink2. Meta e fontes vivem nos níveis baixos.",
  ".blueprint (pontos) não é um nível: é a textura de uma zona de medição, atrás de diagramas.",
];

export default function EstiloPage() {
  // a copy do contrato V5 vive em messages/pt.json (P3c) e é PROPOSTA —
  // listada em docs/NOTAS-V5.md à espera da revisão do dono
  const E = m.estilo;
  return (
    <div className="rt5 mx-auto max-w-6xl px-5 pt-14 pb-10">
      <JsonLd data={{ "@context": "https://schema.org", ...webPage("Contrato visual", "/estilo") }} />
      <p className="kicker">Referência viva</p>
      <TituloPagina rota="/estilo">Contrato visual</TituloPagina>
      <p className="lede mt-5">
        Direcção «O Bairro»: um bairro do Porto em cartoon claro, traço
        preto grosso e cor chapada, para dos 11 aos 50 anos.{" "}
        <strong>Archivo</strong> faz todo o trabalho — o eixo da largura
        aperta a manchete e alarga o número, e é isso que separa título de
        corpo. <strong>Caveat</strong> só escreve à mão, nos gráficos e no
        quadro da escola. O talão e o recibo levam a monoespaçada do
        sistema. Verde é o que fica contigo, vermelho é o que sai, azul é
        neutro. Claro por omissão — o escuro é a noite do bairro.
      </p>

      {/* ————— contrato V5 (P3c) ————— este bloco é o que a página passa
          a prometer: as amostras são os tokens reais, lidas no browser,
          por isso mudam com o tema sem uma linha de CSS extra. */}
      <section className="stack-sec" data-contrato-v5="">
        <h2 className="kicker mb-4">{E.titulo}</h2>
        <p className="footnote mb-6 max-w-2xl">{E.nota}</p>

        <h3 className="kicker mb-2">{E.cor}</h3>
        <p className="footnote mb-4 max-w-2xl">{E.corNota}</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {(
            [
              ["papel", "--papel", "fundo de cartão"],
              ["chão", "--chao", "fundo da página"],
              ["tinta", "--tinta", "texto e traço"],
              ["tinta-2", "--tinta-2", "texto secundário"],
              ["suave", "--suave", "fontes e notas"],
              ["linha", "--linha", "divisões"],
              ["amarelo", "--amarelo", "destaque"],
              ["azul", "--azul", "informação"],
              ["verde", "--verde", "o que fica"],
              ["vermelho", "--vermelho", "o que sai"],
            ] as const
          ).map(([nome, token, uso]) => (
            <li key={nome} className="border border-linha px-3 py-2">
              <span
                aria-hidden
                className="mb-2 block h-10 w-full border border-linha"
                style={{ background: `var(${token})` }}
              />
              <code className="num block text-rotulo">{nome}</code>
              <span className="footnote block">{uso}</span>
            </li>
          ))}
        </ul>

        <h3 className="kicker mt-8 mb-2">{E.tipografia}</h3>
        <p className="footnote mb-4 max-w-2xl">{E.tipografiaNota}</p>
        <div className="divide-y divide-linha border-y border-linha">
          <div className="py-4">
            <p className="kicker-xs mb-2">{E.arquivoEixo}</p>
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <span className="titulo-hero">Onde pára o teu euro</span>
              <span className="text-corpo">Corpo em Archivo, peso 400</span>
            </div>
            <p className="footnote mt-2">{E.arquivoEixoNota}</p>
          </div>
          <div className="py-4">
            <p className="kicker-xs mb-2">{E.mao}</p>
            <p
              className="text-[1.7rem] leading-tight"
              style={{ fontFamily: "var(--mao)" }}
            >
              e foi assim que a Inês juntou o primeiro euro
            </p>
            <p className="footnote mt-1">{E.maoNota}</p>
          </div>
          <div className="py-4">
            <p className="kicker-xs mb-2">{E.mono}</p>
            {/* a ponte número–unidade é sempre o FINO (U+202F) — este
                excerto é a especificação, logo tem de ser exemplar */}
            <p className="num text-[1.4rem] leading-tight">
              {comUnidade("38,40", "€")} · {comUnidade("1\u202f234,56", "€")}
            </p>
            <p className="footnote mt-1">{E.monoNota}</p>
          </div>
        </div>

        <h3 className="kicker mt-8 mb-2">{E.forma}</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="border border-linha px-4 py-3">
            <p className="kicker-xs mb-3">{E.pilha}</p>
            <span className="pil-nav">Botão em pílula</span>
            {/* O amarelo é superfície clara nos dois temas: leva sempre tinta
                escura, senão o contraste no escuro desce a 1,4:1. */}
            <span
              className="pil-nav ml-2"
              style={{ background: "var(--amarelo)", color: "#16130f" }}
            >
              Em destaque
            </span>
            <p className="footnote mt-3">{E.pilhaNota}</p>
          </div>
          <div
            className="px-4 py-3"
            style={{
              background: "var(--papel)",
              border: "var(--traco) solid var(--tinta)",
              borderRadius: "var(--raio-cartao)",
              boxShadow: "var(--sombra-dura)",
            }}
          >
            <p className="kicker-xs mb-2">{E.cartao}</p>
            <p className="text-corpo">Um cartão de papel com traço de tinta.</p>
            <p className="footnote mt-2">{E.cartaoNota}</p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="border border-linha px-4 py-3">
            <p className="kicker-xs mb-2">{E.grafico}</p>
            <svg viewBox="0 0 300 90" className="block w-full" role="img"
                 aria-label="Duas séries de exemplo: uma sobe, outra desce.">
              <polyline
                fill="none"
                stroke="var(--seq-1)"
                strokeWidth={3}
                points={[20, 70, 45, 35, 60, 25, 80, 15, 105, 30, 130, 20, 160, 12, 190, 22, 220, 10, 250, 18, 280].join(" ")}
              />
              <polyline
                fill="none"
                stroke="var(--seq-2)"
                strokeWidth={3}
                points={[20, 25, 45, 40, 60, 35, 80, 55, 105, 48, 130, 62, 160, 58, 190, 70, 220, 66, 250, 75, 280].join(" ")}
              />
            </svg>
            <p className="footnote mt-2">{E.graficoNota}</p>
          </div>
          <div className="border border-linha px-4 py-3">
            <p className="kicker-xs mb-2">{E.papel}</p>
            <div className="talao-wrap w-48">
              <div className="talao">
                <div className="talao-face px-3 pb-3 pt-3">
                  <p className="talao-head text-center">Mercearia</p>
                  <p className="talao-total mt-2 flex justify-between">
                    <span>Fica</span>
                    <span className="num text-talao-numero">
                      {comUnidade("12,30", "€")}
                    </span>
                  </p>
                  <p className="talao-total flex justify-between">
                    <span>Sai</span>
                    <span className="num text-talao-numero">
                      {comUnidade("26,10", "€")}
                    </span>
                  </p>
                </div>
              </div>
            </div>
            <p className="footnote mt-2">{E.papelNota}</p>
          </div>
        </div>

        <h3 className="kicker mt-8 mb-2">{E.noite}</h3>
        <p className="footnote mb-3 max-w-2xl">{E.noiteNota}</p>
        <p className="footnote max-w-2xl">
          <button type="button" className="pil-nav" data-theme-toggle="">
            {m.tema.mudarParaEscuro}
          </button>{" "}
          <span className="footnote">
            — o botão é o mesmo nos dois temas; muda só o céu por trás dele.
          </span>
        </p>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Marca — «o cêntimo»</h2>
        <p className="footnote mb-4 max-w-xl">
          O logótipo são os contornos reais da Archivo (largura 125 · peso
          800): vetor, não texto — fica certo antes de a fonte carregar e sem
          JavaScript. O C de CÊNTIMO é o sinal de cêntimo, cortado por uma
          haste verde: o que fica contigo. Decisão do dono de 22.09.2026 —
          haste contínua (A) e símbolo em azulejo.
        </p>

        {/* a palavra nos dois temas — tinta = currentColor, haste = --keep */}
        <div className="grid gap-3 md:grid-cols-2">
          <div
            className="border border-line p-8"
            style={{ background: "#f4f3ec", color: "#1b1811", ["--keep" as string]: "#1f6b4d" } as CSSProperties}
          >
            <Logo className="h-[32.2px]" />
            <p className="num mt-4 text-rotulo" style={{ color: "#57534a" }}>
              tema claro · tinta #1B1811 · haste #1F6B4D
            </p>
          </div>
          <div
            className="border border-line p-8"
            style={{ background: "#0d0b08", color: "#f2ecdd", ["--keep" as string]: "#63d6a4" } as CSSProperties}
          >
            <Logo className="h-[32.2px]" />
            <p className="num mt-4 text-rotulo" style={{ color: "#aba28c" }}>
              tema escuro · tinta #F2ECDD · haste #63D6A4
            </p>
          </div>
        </div>

        {/* os dois mestres + o símbolo */}
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <div className="border border-line bg-panel p-6">
            <p className="kicker-xs mb-4">mestre normal</p>
            <Logo className="h-[39px] w-auto max-w-full" />
            <p className="footnote mt-4">
              ≥ 20 px de capitular — a fenda do C tem 1 px exato. É o mestre
              do cabeçalho (20,6 px no telemóvel · 24,8 px no computador).
            </p>
          </div>
          <div className="border border-line bg-panel p-6">
            <p className="kicker-xs mb-4">mestre pequeno</p>
            <Logo massa="pequeno" className="h-[25px] w-auto max-w-full" />
            <p className="footnote mt-4">
              12–20 px de capitular — sem fenda, haste mais grossa e
              espaçamento aberto, para não se colar a ler.
            </p>
          </div>
          <div className="border border-line bg-panel p-6">
            <p className="kicker-xs mb-4">símbolo — o ¢ em azulejo</p>
            <div className="flex items-end gap-4">
              <LogoMark className="h-16 w-16" />
              <LogoMark className="h-8 w-8" />
              <LogoMark className="h-4 w-4" />
            </div>
            <p className="footnote mt-4">
              64 · 32 · 16 px. Abaixo de 12 px de capitular, ou em espaço
              quadrado, usa-se o símbolo — a haste sangra de ponta a ponta.
            </p>
          </div>
        </div>

        {/* área de proteção + proibições */}
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="border border-line bg-panel p-6">
            <p className="kicker-xs mb-4">área de proteção — x = altura das capitulares</p>
            <div className="inline-block max-w-full border border-dashed border-mark p-[20.6px]">
              <Logo className="h-[32.2px] w-auto max-w-full" />
            </div>
            <p className="footnote mt-4">
              À volta da palavra fica um espaço livre de x (aqui 20,6 px de
              cada lado). Nada entra aí: nem texto, nem arestas de painel.
            </p>
          </div>
          <div className="border border-line bg-panel p-6">
            <p className="kicker-xs mb-4">proibições — o que protege o desenho</p>
            <ul className="space-y-2">
              <li className="footnote">
                <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
                A haste nunca noutra cor — é sempre o verde de «fica contigo»
                (--keep); nunca --accent, nunca a cor da tinta.
              </li>
              <li className="footnote">
                <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
                A haste nunca sem recorte — a letra abre-se à volta dela; uma
                barra pousada por cima do C não é a marca.
              </li>
              <li className="footnote">
                <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
                Nunca esticar nem redesenhar as letras — os contornos vêm da
                Archivo e não se editam à mão.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section id="icones" className="stack-sec">
        <h2 className="kicker mb-4">Ícones — traço próprio, conjunto fechado</h2>
        <p className="footnote mb-4 max-w-xl">
          Um sistema de símbolos, não uma biblioteca: <strong>25 desenhos
          à mão</strong> numa grelha de <code className="num">20×20</code>,
          traço de <code className="num">1,5 px</code>, terminações
          redondas, sem preenchimentos — em{" "}
          <code className="num">currentColor</code> para seguirem a tinta
          do sítio onde vivem. Iconografia stock é proibida; o conjunto é
          fechado — um nome fora da lista falha. Passa o rato por cima de
          cada célula: o traço desenha-se uma vez (
          <code className="num">--dur-micro</code>), como faz dentro dos
          controlos.
        </p>

        {/* os três grupos — cada célula é gatilho do desenho ao passar */}
        {(
          [
            ["páginas — um sinal por pergunta", ICONES_PAGINAS],
            ["acções — dentro de <button>/<a> com nome acessível", ICONES_ACCOES],
            ["estado — a família do OrbeEstado, em pontos de traço", ICONES_ESTADO],
          ] as const
        ).map(([grupo, nomes]) => (
          <div key={grupo} className="mb-5">
            <p className="kicker-xs mb-2">{grupo}</p>
            <div className="flex flex-wrap gap-2">
              {nomes.map((n) => (
                <span
                  key={n}
                  data-icone={n}
                  data-icone-gatilho
                  className="flex flex-col items-center gap-2 border border-line bg-panel px-3 py-3 text-ink"
                >
                  <Icone nome={n} className="h-6 w-6" />
                  <span className="kicker-xs">{n}</span>
                </span>
              ))}
            </div>
          </div>
        ))}

        {/* o emblema + as acções com nome acessível */}
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="border border-line bg-panel p-6">
            <p className="kicker-xs mb-4">
              IconeEmblema — o quadrado de contorno tracejado
            </p>
            <div className="flex items-center gap-4">
              <IconeEmblema nome="salario" />
              <IconeEmblema nome="poupanca" />
              <IconeEmblema nome="inflacao" />
            </div>
            <p className="footnote mt-4">
              A moldura da referência — contorno tracejado, raio pormenor —
              para o cabeçalho dos cartões <code className="num">Cartao</code>{" "}
              (prop <code className="num">icone</code>). Dentro de um cartão
              o traço desenha-se ao foco/à passagem.
            </p>
          </div>
          <div className="border border-line bg-panel p-6">
            <p className="kicker-xs mb-4">
              acções — o nome acessível é o do controlo, nunca o do ícone
            </p>
            <div className="flex items-center gap-3">
              <Botao
                variante="icone"
                icone="repor"
                ariaLabel="Repor valores"
              />
              <BotaoCopiar
                variante="icone"
                icone="copiar-ligacao"
                texto="/estilo"
                ariaLabel="Copiar ligação"
              />
              <Botao
                variante="icone"
                icone="abrir"
                ariaLabel="Abrir detalhe"
              />
              <Botao
                variante="icone"
                icone="ver"
                href="/dados"
                ariaLabel="Ver dados"
              />
            </div>
            <p className="footnote mt-4">
              O svg é <code className="num">aria-hidden</code> por omissão —
              quem ouve o ecrã escuta o <code className="num">aria-label</code>{" "}
              do botão, não o desenho. Ícone solto com significado próprio
              (o caso raro) leva <code className="num">rotulo</code> e fica{" "}
              <code className="num">role=&quot;img&quot;</code>. Os botões
              de ícone são a variante <code className="num">icone</code> do{" "}
              <code className="num">&lt;Botao&gt;</code> (≥44×44); o de
              copiar é <code className="num">&lt;BotaoCopiar&gt;</code> —
              carrega e vê o «Copiado».
            </p>
          </div>
        </div>

        <p className="footnote mt-4 max-w-xl">
          O <strong>¢</strong> não é um ícone — é a marca. Fora do logótipo
          só pode aparecer como símbolo da casa (o azulejo{" "}
          <code className="num">LogoMark</code>: favicons, OG, partilha) e
          como marcador do selo «1 ponto = 1 cêntimo» nos campos de pontos —
          nunca como glifo de menu, nem junto de um número (aí escreve-se
          «cêntimos» ou «c»). Regras completas em PRODUTO.md §6.
        </p>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Cor — semântica primeiro, dados depois</h2>
        <p className="footnote mb-4 max-w-xl">
          Três cores com significado fixo — vermelho é o que sai (nunca no
          chrome), verde é o que fica contigo, azul é o acento neutro e foco
          na pele V5. Os dados vivem fora delas:
          uma rampa azul-aço para famílias ordinais e uma rampa neutra de
          «data ink» para contexto. Os swatches são ao vivo — mudam com o
          tema (botão no topo).
        </p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {TOKENS.map(([nome, cls, desc]) => (
            <div key={nome} className="border border-line bg-panel">
              <div className={`h-14 ${cls}`} />
              <p className="num px-2 py-1.5 text-rotulo text-ink2">{nome}</p>
              <p className="footnote px-2 pb-2">{desc}</p>
            </div>
          ))}
        </div>
        <ul className="mt-4 space-y-1">
          {REGRAS.map((r) => (
            <li key={r} className="footnote">
              <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
              {r}
            </li>
          ))}
        </ul>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="border border-line bg-panel px-5 py-4 md:col-span-2">
            <p className="kicker mb-1">Rampa sequencial — duas opções, escolha do dono</p>
            <p className="footnote mb-4 max-w-xl">
              As Euribor reais (1M→12M, últimos 24 meses, mesma escala)
              desenhadas pelas duas rampas candidatas. A decisão fica
              registada em NOTAS-NOITE — os rácios AA e a leitura em
              daltonismo estão lá medidos.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {(["seq", "seqb"] as const).map((rampa, ri) => (
                <div key={rampa} className="border border-line px-4 py-3">
                  <p className="kicker-xs">
                    {ri === 0 ? "A — azul-aço (actual)" : "B — âmbar escurecido (proposta)"}
                  </p>
                  <svg viewBox="0 0 300 110" className="mt-2 block w-full" aria-hidden>
                    {EURIBOR.map((serie, i) => {
                      const vs = EURIBOR.flat().map((p) => p.v);
                      const mn = Math.min(...vs);
                      const mx = Math.max(...vs);
                      const span = mx - mn || 1;
                      return (
                        <polyline
                          key={i}
                          fill="none"
                          stroke={`var(--color-${rampa}-${i + 1})`}
                          strokeWidth={2.5}
                          strokeLinejoin="round"
                          points={serie
                            .map((p, j) => {
                              const x = 6 + (j / (serie.length - 1)) * 288;
                              const y = 100 - ((p.v - mn) / span) * 88;
                              return `${x.toFixed(1)},${y.toFixed(1)}`;
                            })
                            .join(" ")}
                        />
                      );
                    })}
                  </svg>
                  <div className="mt-1 flex justify-between">
                    {["1M", "3M", "6M", "12M"].map((k, i) => (
                      <span key={k} className="num flex items-center gap-1.5 text-rotulo text-muted">
                        <span aria-hidden className="inline-block size-2.5" style={{ background: `var(--color-${rampa}-${i + 1})` }} />
                        {k}
                      </span>
                    ))}
                  </div>
                  <p className="footnote mt-2">
                    {ri === 0
                      ? "Único matiz fora da identidade quente. No claro, os degraus 3–4 caem abaixo de 3:1 no painel."
                      : "Da família do torrado — a mesma tinta da evidência. Os 4 degraus passam 3:1 nos dois temas; colide em matiz com o mark (fonte/foco)."}
                  </p>
                </div>
              ))}
            </div>
            <p className="footnote mt-3">
              Euribor por prazo, escalões de IRS, anos do IRS Jovem — famílias
              ordenadas. Os degraus separam-se por luminância: a ordem lê-se
              em deuteranopia e protanopia porque não depende do matiz.
            </p>
          </div>
          <div className="border border-line bg-panel px-5 py-4">
            <p className="kicker mb-3">Data ink — contexto que recua</p>
            <svg viewBox="0 0 300 90" className="block w-full" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <polyline
                  key={i}
                  fill="none"
                  stroke={`var(--color-dink-${i + 1})`}
                  strokeWidth={2}
                  points={Array.from({ length: 13 }, (_, j) => {
                    const x = 8 + j * 24;
                    const y = 18 + i * 13 + Math.sin(j * 0.8 + i * 1.3) * 4;
                    return `${x},${y}`;
                  }).join(" ")}
                />
              ))}
            </svg>
            <div className="mt-1 flex justify-between">
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className="num flex items-center gap-1.5 text-rotulo text-muted">
                  <span aria-hidden className="inline-block size-2.5" style={{ background: `var(--color-dink-${i})` }} />
                  dink-{i}
                </span>
              ))}
            </div>
            <p className="footnote mt-3">
              Séries de contexto (média histórica, referência) recuam pela
              rampa neutra — ink → ink2 → muted → line2. Sem matiz, sem
              leitura falsa.
            </p>
          </div>
        </div>

        <div className="mt-4 border border-line bg-panel px-5 py-4">
          <p className="kicker mb-3">Proibido — o sistema também é o que recusa</p>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <svg viewBox="0 0 200 60" className="block w-full" aria-hidden>
                <polyline fill="none" stroke="var(--color-accent)" strokeWidth={2.5}
                  points="8,45 40,30 72,38 104,18 136,26 168,12 192,20" />
                <polyline fill="none" stroke="var(--color-keep)" strokeWidth={2.5}
                  points="8,40 40,42 72,35 104,40 136,30 168,34 192,28" />
                <polyline fill="none" stroke="var(--color-mark)" strokeWidth={2.5}
                  points="8,50 40,48 72,44 104,46 136,40 168,42 192,38" />
              </svg>
              <p className="footnote mt-2">
                Cores semânticas como cor de série — «sai»/«fica» não são
                legendas de dados.
              </p>
            </div>
            <div>
              <svg viewBox="0 0 200 60" className="block w-full" aria-hidden>
                <polyline fill="none" stroke="#b93a17" strokeWidth={2.5}
                  points="8,45 40,30 72,38 104,18 136,26 168,12 192,20" />
                <polyline fill="none" stroke="#1f6b4d" strokeWidth={2.5}
                  points="8,40 40,42 72,35 104,40 136,30 168,34 192,28" />
                <polyline fill="none" stroke="#a07c17" strokeWidth={2.5}
                  points="8,50 40,48 72,44 104,46 136,40 168,42 192,38" />
              </svg>
              <p className="footnote mt-2">
                Paleta categórica em série ordinal — três matizes sem relação
                para uma família ordenada (o que as Euribor eram antes).
              </p>
            </div>
            <div>
              <svg viewBox="0 0 200 60" className="block w-full" aria-hidden>
                <defs>
                  <linearGradient id="proibido-grad" x1="0" x2="1">
                    <stop offset="0" stopColor="var(--color-accent)" />
                    <stop offset="1" stopColor="var(--seq-1)" />
                  </linearGradient>
                </defs>
                <rect x="8" y="8" width="184" height="44" fill="url(#proibido-grad)" />
              </svg>
              <p className="footnote mt-2">
                Gradiente decorativo — cor que não codifica dados.
              </p>
            </div>
          </div>
          <p className="footnote mt-3">
            Regra do verde verificada a cada revisão: <code className="num">color-keep</code>{" "}
            só aparece onde o dinheiro fica contigo — «Fica contigo» na barra
            do euro, poupança líquida, dedução ao IRS. O preço de uma casa
            não é verde: sai do teu bolso para o vendedor.
          </p>
        </div>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Superfícies — aliases de elevação na pele V5</h2>
        <p className="footnote mb-4 max-w-xl">
          Os quatro aliases herdados da V4 apontam hoje para a pele V5 (.rt5):
          floor é o chão plano (--chao) e panel, raised e overlay vestem papel
          (--papel) com sombra dura sem desfoque. Troca o tema para ver o
          papel e a noite do bairro.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-line bg-floor px-4 py-6">
            <p className="kicker-xs">0 — floor</p>
            <p className="footnote mt-2">
              fundo da página · chão plano (--chao), sem textura
            </p>
          </div>
          <div className="border border-line bg-panel px-4 py-6">
            <p className="kicker-xs">1 — panel</p>
            <p className="footnote mt-2">
              bloco de conteúdo · sem textura
            </p>
          </div>
          <div className="border border-line bg-raised px-4 py-6 shadow-raised">
            <p className="kicker-xs">2 — raised</p>
            <p className="footnote mt-2">
              resultado de simulador · o que o instrumento devolve
            </p>
          </div>
          <div className="border border-line bg-overlay px-4 py-6 shadow-overlay">
            <p className="kicker-xs text-ink">3 — overlay</p>
            <p className="mt-2 text-nota leading-normal text-ink2">
              menu e tooltip · só ink/ink2, nunca muted
            </p>
          </div>
        </div>
        <ul className="mt-4 space-y-1">
          {REGRAS_SUPERFICIE.map((r) => (
            <li key={r} className="footnote">
              <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Ritmo — três degraus de respiro</h2>
        <p className="footnote mb-4 max-w-xl">
          O ar entre blocos é medido, não sentido. Três degraus nomeados
          — figura, secção, capítulo — aplicados como margin-block para
          colapsarem como margens de texto. O pé de página fecha sempre
          com o degrau de capítulo. À escala: 2 · 4 · 6 rem.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["fig", "2rem", "h-8", "entre figuras e instrumentos duma secção — .stack-fig"],
            ["sec", "4rem", "h-16", "entre secções duma página — .stack-sec"],
            ["cap", "6rem", "h-24", "capítulos da home e o pé de página — .stack-cap"],
          ].map(([nome, val, h, uso]) => (
            <div key={nome} className="border border-line bg-panel px-5 py-4">
              <div className="flex items-baseline justify-between">
                <span className="kicker-xs">{nome}</span>
                <span className="num text-rotulo text-muted">{val}</span>
              </div>
              <div className={`${h} my-3 w-full border-y border-dashed border-line2`} aria-hidden />
              <p className="footnote">{uso}</p>
            </div>
          ))}
        </div>
        <p className="kicker mb-3 mt-8">Larguras — três molduras, sem excepções</p>
        <div className="space-y-3" aria-hidden>
          <div className="border border-line bg-panel px-4 py-2.5">
            <span className="num text-rotulo text-muted">referência — esta página · max-w-6xl</span>
          </div>
          <div className="mx-auto max-w-5xl border border-line bg-panel px-4 py-2.5">
            <span className="num text-rotulo text-muted">instrumento — todas as páginas de dados e simuladores · max-w-5xl</span>
          </div>
          <div className="mx-auto max-w-2xl border border-line bg-panel px-4 py-2.5">
            <span className="num text-rotulo text-muted">leitura — prosa corrida, ~68 caracteres · max-w-2xl</span>
          </div>
        </div>
        <p className="footnote mt-4">
          Superfícies na V5: o chão e os cartões são cor chapada (a malha e o
          filtro de ruído da V4 foram desligados nas rotas e na home);{" "}
          <code className="num">.blueprint</code> fica reservado a uma zona de
          medição, atrás de diagramas. Nenhuma textura fica em cima de texto
          corrido.
        </p>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Tipografia — escala fechada</h2>
        <p className="footnote mb-4 max-w-xl">
          Sete papéis e nada mais: <strong>kicker</strong>,{" "}
          <strong>rótulo</strong>, <strong>corpo</strong>,{" "}
          <strong>insight</strong>, <strong>número de leitura</strong>,{" "}
          <strong>número herói</strong> e <strong>título</strong>. Cada
          degrau é um token <code className="num">--text-*</code> que gera
          o utilitário <code className="num">text-*</code> — nenhum
          elemento escreve um tamanho fora da escala. Os tamanhos dentro
          de viewBox vivem em <code className="num">--text-svg-*</code>{" "}
          (unidades do desenho, não da página) e o talão tem a sua
          sub-escala <code className="num">--text-talao-*</code>: é um
          documento de impressora térmica, não chrome do site.
        </p>
        <div className="divide-y divide-line border-y border-line">
          <div className="py-5">
            <p className="kicker mb-2">
              Título de herói — .titulo-hero · Archivo condensado (wdth 75)
            </p>
            <p className="titulo-hero !mt-0">
              Onde pára o teu euro.
            </p>
            <p className="footnote mt-2">
              Só na home — o monumento. O eixo wdth aperta a manchete para
              ela pesar; nunca se usa em mais lado nenhum.
            </p>
          </div>
          <div className="py-5">
            <p className="kicker mb-2">
              Título de página — .titulo-pagina · Archivo expandido (wdth 125)
            </p>
            <p className="titulo-pagina !mt-0">Para onde vai o teu dinheiro</p>
            <p className="footnote mt-2">
              Um por página, caixa-alta. Os dois estilos de título são a
              mesma fonte — o wdth é o que os separa; não há terceiro.
            </p>
          </div>
          <div className="py-5">
            <p className="kicker mb-2">
              Display de secção — .font-display + escada text-display-*
            </p>
            <p className="font-display text-display-sm tracking-manchete-xl text-ink md:text-display-md">
              Os capítulos e as secções
            </p>
            <p className="footnote mt-2">
              Os h2 e números grandes partilham a escada{" "}
              <code className="num">text-display-xs → 3xl</code> — não são
              um estilo de título, são degraus da mesma escala.
            </p>
          </div>
          <div className="py-5">
            <p className="kicker mb-2">Insight — Archivo · .lede / .leitura-insight</p>
            <p className="lede">
              Entre o que a empresa paga e o que tu recebes há três cortes:
              Segurança Social, IRS e a TSU que nunca vês no recibo.
            </p>
          </div>
          <div className="py-5">
            <p className="kicker mb-2">Corpo — Archivo · .body-copy / text-corpo(-sm)</p>
            <p className="body-copy">
              O corpo da interface e das páginas. Neutro, técnico, sem ser
              genérico — o par natural da monoespaçada do sistema, que
              escreve os números.
            </p>
          </div>
          <div className="py-5">
            <p className="kicker mb-2">Kicker — mono maiúsculo · .kicker, .kicker-sm, .kicker-xs</p>
            <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
              <p className="kicker">.kicker · text-kicker</p>
              <p className="kicker-sm">.kicker-sm · text-kicker-sm</p>
              <p className="kicker-xs">.kicker-xs · text-micro</p>
            </div>
          </div>
          <div className="py-5">
            <p className="kicker mb-2">Rótulo e nota — text-rotulo · .footnote (text-nota)</p>
            <p className="num text-rotulo text-muted">
              rótulos, readouts, meta de lista — 12px
            </p>
            <p className="footnote mt-1">
              a nota de rodapé e o detalhe — 13px, sempre em muted ou ink2.
            </p>
          </div>
          <div className="py-5">
            <p className="kicker mb-2">Papel — a sub-escala do talão · text-talao-*</p>
            <div className="talao-wrap mt-3 w-56">
              <div className="talao">
                <div className="talao-face px-4 pb-3 pt-4">
                  <p className="talao-head text-center">Talao</p>
                  <p className="talao-sub talao-dim mt-1 text-center">
                    typesetting de impressora térmica
                  </p>
                  <p className="talao-total mt-3 flex justify-between">
                    <span>Total</span>
                    <span className="num text-talao-hero">38,40 €</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Números — três registos</h2>
        <p className="footnote mb-4 max-w-xl">
          A escala de números tem três registos com papéis diferentes. O
          herói é a resposta do instrumento — um por painel de resultado.
          Unidade e sinal são membros da mesma linha de base, compostos em
          tinta secundária — nunca notas de rodapé.
        </p>
        <div className="divide-y divide-line border-y border-line">
          <div className="py-6">
            <p className="kicker mb-2">
              Herói — .num-hero · Archivo expandido, dígitos tabulares
            </p>
            <NumHero valor="1 234,56 €" sufixo="/mês" />
            <div className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
              <NumHero valor="1 234,56 €" sinal="+" className="text-keep" compacto />
              <NumHero valor="412 345,67 €" compacto className="text-muted" />
            </div>
            <p className="footnote mt-3">
              O sinal herda a cor semântica (keep/up) e sobe ao óptico; a
              unidade fica em ink2. Valores sem teto usam .num-hero-compact.
              No talão o herói fala a língua do artefacto — double-strike de
              impressora térmica, não Archivo.
            </p>
          </div>
          <div className="py-5">
            <p className="kicker mb-2">Leitura — .num-read · monoespaçada do sistema ~1.4rem</p>
            <div className="flex flex-wrap items-baseline gap-x-10 gap-y-2">
              <p className="num-read">4 320,00 €</p>
              <p className="num-read text-up">23,0 %</p>
              <p className="num-read text-keep">+1 024,00 €</p>
            </div>
          </div>
          <div className="py-5">
            <p className="kicker mb-2">Denso — .num-dense · tabelas e séries</p>
            <p className="num-dense">
              2026-01 · 2,516 % &nbsp;&nbsp; 2026-02 · 2,489 % &nbsp;&nbsp;
              2026-03 · 2,441 %
            </p>
          </div>
        </div>
        <ul className="mt-4 space-y-1">
          {[
            "tabular-nums é obrigatório em qualquer registo — medido na Archivo real: «11111.11» e «88888.88» têm a mesma largura; sem tnum dançam.",
            "Um herói por painel de resultado — a resposta do instrumento. Os apoios ficam em leitura.",
            "«—» é um estado, não um erro — renderiza-se no mesmo registo do número que falhou.",
          ].map((r) => (
            <li key={r} className="footnote">
              <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section id="controlos" className="stack-sec">
        <h2 className="kicker mb-4">Botões e controlos — um sistema, todos os estados</h2>
        <p className="footnote mb-4 max-w-xl">
          Um sistema, não peças avulsas: <code className="num">Botao</code>{" "}
          (primário · secundário · terciário · ícone ≥44×44),{" "}
          <code className="num">Interruptor</code>, <code className="num">Chip</code>,{" "}
          <code className="num">Segmentado</code>, <code className="num">Regua</code> e{" "}
          <code className="num">BotaoCopiar</code> partilham a mesma
          geometria — pílula de raio-controlo, pressão{" "}
          <code className="num">scale(.97)</code> em{" "}
          <code className="num">--dur-micro</code>, foco no anel torrado
          global. Desactivado é <code className="num">aria-disabled</code>{" "}
          com a razão acessível; a-carregar troca o ícone pelo mini-orbe
          e o rótulo diz o que se passa.
        </p>

        {/* as quatro variantes — repouso; hover/pressão/foco sentem-se */}
        <div className="border border-line bg-panel p-6">
          <p className="kicker-xs mb-4">as quatro variantes do Botao</p>
          <div className="flex flex-wrap items-center gap-3">
            <Botao variante="primario">Acção principal</Botao>
            <Botao variante="secundario">Acção secundária</Botao>
            <Botao variante="terciario">Acção de texto</Botao>
            <Botao variante="icone" icone="repor" ariaLabel="Repor valores" />
          </div>
          <p className="footnote mt-4">
            Primário = a pílula de tinta cheia; secundário = a pílula com
            contorno; terciário = texto; ícone = o quadrado de acção
            (≥44×44, nome em <code className="num">aria-label</code>). Ao
            passar escurece, ao carregar esmaga{" "}
            <code className="num">scale(.97)</code>, ao focar aparece o
            anel <code className="num">--mark</code> de 3 px.
          </p>
        </div>

        {/* desativado — a razão acessível na mesma peça */}
        <div className="mt-3 border border-line bg-panel p-6">
          <p className="kicker-xs mb-4">desativado — com a razão acessível</p>
          <div className="flex flex-wrap items-center gap-3">
            <Botao
              variante="primario"
              desativado
              razao="a série do BPstat está atrasada — sem dados não se calcula"
            >
              Calcular
            </Botao>
            <Botao
              variante="icone"
              icone="repor"
              ariaLabel="Repor valores"
              desativado
              razao="os valores já estão na predefinição"
            />
            <Chip desativado razao="o BPstat não publica a Euribor 1 semana nesta série">
              1S
            </Chip>
          </div>
          <p className="footnote mt-4">
            Nunca um controlo morto sem explicação: a razão vai em{" "}
            <code className="num">title</code> e dentro do nome acessível
            (texto escondido no rótulo) e o controlo fica focável (
            <code className="num">aria-disabled</code>, não{" "}
            <code className="num">disabled</code>) para ela se anunciar.
          </p>
        </div>

        {/* as peças vivas — interruptor, chips, segmentado, régua,
            a-carregar e «Copiado» */}
        <div className="mt-3">
          <ControlosDemo
            eur={EURIBOR[3]}
            agora={eur12m.series.at(-1)?.v ?? null}
            dicaRegua="arrasta, clica na régua ou usa ← → · PageUp/PageDown saltam 10× · Home/End vão aos extremos"
          />
        </div>

        {/* a dica — o tooltip por âncora, onde já existia */}
        <div className="mt-3 border border-line bg-panel p-6">
          <p className="kicker-xs mb-4">A dica — tooltip por âncora</p>
          <span
            className="dica-alvo inline-block"
            style={{ "--qa": "--q-estilo" } as CSSProperties}
          >
            <span className="dica-mae inline-block border border-line bg-raised px-3 py-2">
              <span className="num text-rotulo text-ink2">euribor-12m-mensal</span>
            </span>
            <span className="dica">
              euribor-12m-mensal — Banco de Portugal, BPstat
            </span>
          </span>
          <p className="footnote mt-4">
            Passa o rato: a dica resolve-se contra a célula por CSS anchor
            positioning (<code className="num">position-anchor</code> por
            célula via <code className="num">--qa</code>;{" "}
            <code className="num">flip-block</code> vira-a quando encosta
            à borda). Sem suporte fica a posição clássica por cima — o
            mesmo conteúdo. Aplica-se só onde já havia tooltip: as
            células do quadro de frescura em{" "}
            <Link href="/metodologia" className="underline decoration-line2 underline-offset-2">
              /metodologia
            </Link>
            ; os gráficos mantêm o readout fixo, nunca tooltips
            flutuantes.
          </p>
        </div>

        <div className="mt-3 border border-line bg-panel p-6">
          <p className="kicker-xs mb-4">O campo de formulário</p>
          <input className="field max-w-56" defaultValue="1 500" aria-label="exemplo de campo" />
        </div>
        <p className="footnote mt-3">
          <code className="num">.field</code> é o único campo de formulário —
          chapa de nível 1 com recess (cavidade), borda line2, foco pelo anel
          torrado global. Todos os simuladores usam esta classe.
        </p>
      </section>

      <section id="estados" className="stack-sec">
        <h2 className="kicker mb-4">Estados — cada estado tem desenho e texto</h2>
        <p className="footnote mb-4 max-w-xl">
          A regra nº 1 com desenho: fonte falha → a falha mostra-se, nunca um
          número inventado. <code className="num">EstadoVazio</code> marca o
          lugar do instrumento (peça em falta a tracejado no isométrico
          fantasma, orbe «atrasada», o que falhou, desde quando e a fonte
          oficial); <code className="num">ACarregar</code> só onde há espera
          real; <code className="num">ZeroInformativo</code> diz o zero que é
          informação; e a <code className="num">Regua</code> explica o limite
          junto ao polegar — discreta, anunciada ao leitor de ecrã, nunca
          vermelho de erro.
        </p>

        {/* vazio / fonte indisponível — o lugar fica marcado */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="kicker-xs mb-3">vazio — a fonte falhou</p>
            <EstadoVazio
              titulo="a série da Euribor 12M"
              falha="a série não chegou da fonte"
              desde={fmtPeriodo(eur12m.meta.serieAte)}
              fonte={{
                nome: eur12m.meta.fonte,
                url: eur12m.meta.url,
              }}
            />
          </div>
          <div>
            <p className="kicker-xs mb-3">vazio compacto — dentro de figuras</p>
            <EstadoVazio
              compacto
              titulo="a série do IHPC"
              falha="falhou a atualização"
              fonte={{ nome: "Eurostat" }}
            />
          </div>
        </div>
        <p className="footnote mt-3 max-w-xl">
          A ilustração é a mecânica isométrica de traço fino da casa: as placas
          que chegaram sólidas e a peça em falta só a tracejado, com a sua
          linha de chamada. A frase diz o que falhou, o último dado conhecido
          e onde ver a fonte oficial — e a ligação abre em separador novo.
        </p>

        {/* a carregar + o zero informativo */}
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="border border-line bg-panel p-6">
            <p className="kicker-xs mb-3">a carregar — espera real</p>
            <ACarregar rotulo="A calcular…" />
            <p className="footnote mt-4">
              O mini-orbe de pontos a rodar (o «a-recolher» do OrbeEstado) +
              o rótulo do que se passa, num{" "}
              <code className="num">role=&quot;status&quot;</code>. Num site
              estático quase nada carrega — usa-se onde há espera real (o{" "}
              <code className="num">aCarregar</code> do Botao consome-o).
            </p>
          </div>
          <div className="border border-line bg-panel p-6">
            <p className="kicker-xs mb-3">
              zero informativo — «0{FINO}c — não te toca»
            </p>
            <p className="num text-corpo">
              <ZeroInformativo valor="0" unidade="c" />
            </p>
            <p className="num text-corpo mt-2">
              <ZeroInformativo valor="0,00" unidade="€" nota="não te toca" />
            </p>
            <p className="footnote mt-4">
              O ponto oco é o cêntimo que não existe — a mesma leitura do
              campo de cêntimos: uma parte a 0 não tem pontos, e isso é
              informação, não erro. No recibo ao salário mínimo é a linha do
              IRS: <em>0,00{FINO}€ — não te toca</em>.
            </p>
          </div>
        </div>

        {/* o limite da régua — explicado junto ao polegar */}
        <div className="mt-3 border border-line bg-panel p-6">
          <p className="kicker-xs mb-3">
            o limite da régua — a régua não deixa sair e explica
          </p>
          <EstadosDemo />
          <p className="footnote mt-4">
            Seta no extremo, PageUp a transbordar, o preset «para lá do fim»
            ou o dedo para lá da pista: o valor nunca sai e a nota aparece no
            lugar do rótulo do extremo — tinta discreta, sem vermelho de erro
            (não é erro, é a régua a fazer o dela). O mesmo texto anuncia-se
            num live region sr-only — cada insistência de teclado re-anuncia.
          </p>
        </div>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Raio — a aresta diz a matéria</h2>
        <p className="footnote mb-4 max-w-xl">
          Quatro raios com significado, nenhum avulso:{" "}
          <code className="num">--raio-papel</code> (0 — o documento é
          cortado, nunca arredondado),{" "}
          <code className="num">--raio-pormenor</code> (2px, derivado do
          instrumento — carimbos, trilhos, peças maquinadas),{" "}
          <code className="num">--raio-instrumento</code> (14px — o
          objecto completo: cartão, resultado, overlay) e{" "}
          <code className="num">--raio-controlo</code> (999px — a pílula:
          presets, toggles, botões, marcadores). Geometria de desenho
          (círculos, <code className="num">rx</code> de svg) não é raio
          de objecto — fica fora da escala por natureza, não por
          excepção.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-line bg-panel px-4 py-5">
            <p className="kicker-xs">papel · 0</p>
            <div className="talao-wrap mt-3">
              <div className="talao">
                <div className="talao-face px-3 py-2">
                  <p className="talao-meta talao-dim text-center">
                    aresta recta — cortado
                  </p>
                </div>
              </div>
            </div>
            <p className="footnote mt-3">
              talões, recibos, campos (.field), picotados — o papel nunca
              é arredondado.
            </p>
          </div>
          <div className="border border-line bg-panel px-4 py-5">
            <p className="kicker-xs">pormenor · 2px</p>
            <div className="talao-wrap mt-3">
              <div className="talao">
                <div className="talao-face px-3 py-2 text-center">
                  <span className="carimbo">simulação</span>
                </div>
              </div>
            </div>
            <p className="footnote mt-3">
              carimbo de borracha, trilho de barra, gauge — a aresta
              mínima da peça maquinada. É{" "}
              <code className="num">--raio-instrumento / 7</code>, não um
              valor solto.
            </p>
          </div>
          <div className="border border-line bg-panel px-4 py-5">
            <p className="kicker-xs">instrumento · 14px</p>
            <div className="mt-3 rounded-instrumento border border-line bg-raised px-3 py-3 shadow-raised">
              <p className="num text-rotulo text-ink">o cartão Leitura</p>
              <p className="footnote">resultado · overlay · explosão</p>
            </div>
            <p className="footnote mt-3">
              um objecto completo é maquinado — elevação ≥ 1 pede o raio;
              a chapa de nível 1 fica recta.
            </p>
          </div>
          <div className="border border-line bg-panel px-4 py-5">
            <p className="kicker-xs">controlo · 999px</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Chip ativo>preset</Chip>
              <span className="tema-ponto" aria-hidden />
            </div>
            <p className="footnote mt-3">
              pílulas, toggles, botões e marcadores — o que se carrega é
              redondo; o que se lê é recto.
            </p>
          </div>
        </div>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Movimento — a gramática</h2>
        <p className="footnote mb-4 max-w-xl">
          Três tipos de movimento: o que <em>explica</em> (a transformação
          dos dados à vista — a fita a rasgar, a série a desenhar-se), o
          que <em>responde</em> (hover, foco, o gráfico ao cursor — a
          sensação de instrumento) e o que <em>decora</em> — na lista
          negra, não existe. Uma duração é um significado, não um gosto:
        </p>
        <div className="grid gap-px border border-line bg-line md:grid-cols-4">
          {[
            ["--dur-micro", "120ms", "resposta ao toque"],
            ["--dur-curta", "320ms", "mudança de estado"],
            ["--dur-media", "600ms", "transformação explicada"],
            ["--dur-longa", "1200ms", "sequência orquestrada"],
          ].map(([tok, ms, uso]) => (
            <div key={tok} className="bg-panel px-4 py-3">
              <p className="num text-corpo-sm text-ink">{ms}</p>
              <p className="kicker-xs mt-1">{tok}</p>
              <p className="footnote mt-1">{uso}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-px border border-line bg-line md:grid-cols-4">
          {[
            ["--ease-entra", "o que chega — arranca rápido, pousa devagar"],
            ["--ease-sai", "o que parte — sai depressa"],
            ["--ease-rasgo", "o acto físico — elástica contida, só o rasgo"],
            ["--ease-lin", "só movimento contínuo (ticker); nunca em transições"],
          ].map(([tok, uso]) => (
            <div key={tok} className="bg-panel px-4 py-3">
              <p className="kicker-xs">{tok}</p>
              <p className="footnote mt-1">{uso}</p>
            </div>
          ))}
        </div>
        <p className="footnote mt-4 max-w-xl">
          Um escalonamento entre irmãos — <span className="num">--stagger</span> (90ms)
          em cascatas, barras, sparks e odómetro. Nunca anima: números que a
          pessoa precisa de ler já; conteúdo acima da dobra ao carregar.
          Com prefers-reduced-motion o estado final é imediato — corta-se
          tudo, e um teste e2e percorre todas as rotas a verificar que
          nada anima. Ao vivo — o número desliza do valor anterior:
        </p>
        <div className="mt-4">
          <MotionDemo />
        </div>
        <ul className="mt-4 space-y-1">
          {[
            "O número nunca salta nem reparte de zero: TweenNum interpola do valor anterior; Odometer roda só os dígitos que mudam.",
            "Sem movimento decorativo: se não explica uma transformação, não se move.",
          ].map((r) => (
            <li key={r} className="footnote">
              <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Os dois papéis — porque é que o talão não muda de cor</h2>
        <div className="grid items-start gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="footnote max-w-xl">
              Dois artefactos físicos vivem dentro do instrumento: o recibo
              de vencimento em /salario — o euro que entra — e o talão de
              compras em /impostos — o euro que sai. Um talão de papel não
              muda de cor quando apagas a luz: por isso{" "}
              <code className="num">--talao-paper</code> é fixo nos dois
              temas, e no escuro o contraste até os favorece — lêem-se como
              objectos colados no painel. Têm typesetting próprio
              (escala <code className="num">talao-*</code>, impressora
              térmica) e o carimbo SIMULAÇÃO porque são objetos gerados,
              não documentos reais.
            </p>
            <ul className="mt-4 space-y-1">
              {[
                "Papel quente fixo (#f7f1e1) — não é um nível da escala de superfícies.",
                "Picotado em cima e em baixo, código de barras, fibra — a linguagem do objecto real.",
                "São os únicos artefactos que rodam (−0,4°) — o papel está pousado, não colado ao ecrã.",
              ].map((r) => (
                <li key={r} className="footnote">
                  <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <div className="talao-wrap w-56 justify-self-center">
            <div className="talao">
              <div className="talao-face px-5 pb-4 pt-5">
                <p className="talao-head text-center">Papel fixo</p>
                <p className="talao-sub talao-dim mt-1 text-center">
                  #f7f1e1 nos dois temas
                </p>
                <div className="talao-barras mt-4" aria-hidden />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">A barra do euro — assinatura</h2>
        <EuroBar
          total={25987}
          scrubAria={m.chart.scrubAria}
          segmentos={[
            { label: "Fica contigo", valor: 16419.69, cor: "var(--color-keep)" },
            { label: "IRS", valor: 2270.31, cor: "var(--color-accent)" },
            { label: "SS do trabalhador", valor: 2310, cor: "var(--color-accent-ink)" },
            { label: "TSU da empresa", valor: 4987.5, cor: "var(--color-ink2)" },
          ]}
        />
        <p className="footnote mt-3">
          Verde só para o que fica contigo; tudo o que sai vive na família
          vermilhão/tinta.
        </p>
      </section>

      <section id="campo-centimos" className="stack-sec">
        <h2 className="kicker mb-4">O campo de cêntimos — 1 ponto = 1 cêntimo</h2>
        <p className="footnote mb-4 max-w-xl">
          A unidade da V4: partes de um todo em dinheiro desenham-se em
          pontos contáveis. Em repouso é a moeda de 1 € desenhada a sério;
          ao revelar desfaz-se nos seus 100 cêntimos e cada ponto voa para
          o monte de quem o leva. O texto diz o valor real («63,2 c»), o
          desenho conta pontos inteiros (maior resto — somam sempre 100).
          Sem JS o servidor serve o estado pedido em SVG com os mesmos
          números; o equivalente textual está sempre presente.
        </p>
        <CampoCentimosDemo
          partes={EURO_CENTIMOS.partes}
          equivalente={EURO_EQ}
          textos={{
            pausa: (
              <>
                Um euro são <b>100 cêntimos</b>. Cada ponto é um.
              </>
            ),
            saiem: (
              <>
                Destes 100 cêntimos, <b>{fmtNum(EURO_SAEM)}</b> saem antes de
                chegar à tua conta.
              </>
            ),
            pronto: (
              <>
                De cada euro, <b>{fmtNum(EURO_CENTIMOS.partes[3].valor)} c</b>{" "}
                chegam-te à conta.
              </>
            ),
          }}
        />
        <ul className="mt-4 space-y-1">
          {[
            "Usa-se para partes de um todo em dinheiro — salário, impostos, o preço de um litro. Nunca para estrutura (isso é o isométrico) nem séries temporais.",
            "A parte que fica contigo é a última da lista — fica à direita e em verde; o que sai é vermelhão; neutro é cinzento.",
            "Sem JS ou com reduced-motion o estado final está servido — abaixo, os mesmos montes como o SSR os entrega.",
            "Sinais públicos no palco: data-pronto marca a entrega SSR→canvas («imed» acima da dobra, «suave» abaixo); data-assentou marca o fim da coreografia — é nele que os pais se penduram, nunca nas classes internas.",
          ].map((r) => (
            <li key={r} className="footnote">
              <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
              {r}
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <CampoCentimos
            partes={EURO_CENTIMOS.partes}
            layout="montes"
            equivalente={EURO_EQ}
          />
        </div>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">O catálogo de codificações — a forma é do dado</h2>
        <p className="footnote mb-4 max-w-xl">
          O catálogo fechado da V4 (PRODUTO.md §5): cada tipo de dado tem a
          sua forma — o tipo escolhe o desenho, nunca o contrário. Pontos
          medem quantidade («1 ponto = 1 cêntimo», acima); traços contam;
          o isométrico mostra estrutura. Todos com o valor final no HTML
          do servidor e um único equivalente textual.
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="border border-line bg-panel px-5 py-4 lg:col-span-2">
            <p className="kicker-xs mb-3">
              Haltere — antes ● — ○ agora, por categoria
            </p>
            <Haltere
              categorias={HALTERE.categorias}
              rotuloAntes={HALTERE.antes}
              rotuloAgora={HALTERE.agora}
              formato="pct"
            />
            <p className="footnote mt-3">
              <strong>quando usar:</strong> o mesmo indicador em dois
              momentos, por categoria — «há um ano → agora».{" "}
              <strong>quando não usar:</strong> uma série temporal (é a
              linha anotada) ou um valor sem par de comparação. Taxas
              oficiais do painel (BdP/Eurostat/IGCP); a cor é a do Delta —
              sobe/desce com leitura boa/má — e a variação fica escrita
              com ▲/▼, nunca só na cor.
            </p>
          </div>
          <div className="border border-line bg-panel px-5 py-4">
            <p className="kicker-xs mb-3">Barra de traços — contagem e limite</p>
            <BarraTracos
              grupos={TRACOS_ANO}
              unidadeTraco="1 pagamento"
              rotulo="O ano em pagamentos"
              valor="14"
              nota={`${fmtNum(TRACOS_ANO[0].n)} salários + ${fmtNum(TRACOS_ANO[1].n)} subsídios`}
            />
            <p className="footnote mt-3">
              <strong>quando usar:</strong> contagens que se leem uma a
              uma — os 14 pagamentos do ano, os meses do fundo de
              emergência, um limite legal. A unidade fica escrita no
              cartão («1 traço = x»).{" "}
              <strong>quando não usar:</strong> partes de um todo (é o
              campo de pontos) nem valores contínuos.
            </p>
          </div>
          <div className="border border-line bg-panel px-5 py-4">
            <p className="kicker-xs mb-3">Anel de pontos — o ciclo</p>
            <AnelPontos
              pontos={ANEL_ANO.pontos}
              centro={{
                valor: (
                  <Valor
                    numero={fmtNum(CAN.liquidoAno12, 0)}
                    unidade="€"
                  />
                ),
                rotulo: "nos 12 meses",
              }}
              equivalente={`O ano em 12 pontos: cada um é um recibo de ${fmtEUR0(CAN.liquidoMes)} líquidos — ${fmtEUR0(CAN.liquidoAno12)} no ano. Junho e dezembro trazem os subsídios de férias e de Natal. Agora: ${MESES_PT[ANEL_ANO.mesAgora - 1] ?? "mês em leitura"}.`}
            />
            <p className="footnote mt-3">
              <strong>quando usar:</strong> o tempo que fecha — os 12
              meses, os trimestres; o mês 12 encosta no mês 1. O número
              do ciclo vai ao centro e o «agora» ganha o anel de marca.{" "}
              <strong>quando não usar:</strong> progressão que não fecha
              (linha ou traços) ou parte-todo (campo de pontos). O «agora»
              é o mês da série oficial (HICP, {ANEL_ANO.periodoAgora}).
            </p>
          </div>
          <div className="border border-line bg-panel px-5 py-4 lg:col-span-2">
            <p className="kicker-xs mb-3">Isométrico — estrutura explodida</p>
            <IsometricoDemo />
            <p className="footnote mt-3">
              <strong>quando usar:</strong> «o que é» — a composição de um
              valor ou de um processo em camadas com chamadas.{" "}
              <strong>quando não usar:</strong> «quanto é» — as camadas
              nunca medem quantidade; medida é dos pontos e dos traços. A
              camada focada (rato ou teclado na lista) ganha o
              preenchimento ténue do seu tom.
            </p>
          </div>
          <div className="border border-line bg-panel px-5 py-4 lg:col-span-2">
            <p className="kicker-xs mb-2">E os outros três</p>
            <p className="footnote">
              <strong>linha anotada</strong> — séries temporais: o cartão{" "}
              <Link href="/dados" className="underline decoration-line2 underline-offset-2">
                Leitura
              </Link>{" "}
              das páginas. <strong>régua</strong> — o número que entra:{" "}
              <Link href="/salario" className="underline decoration-line2 underline-offset-2">
                /salario
              </Link>
              . <strong>percurso</strong> — caminho com marcos: entra com
              o motor da poupança.
            </p>
          </div>
        </div>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">O cartão e a página — a anatomia fixa</h2>
        <p className="footnote mb-4 max-w-xl">
          Duas peças de arquitectura, não de desenho.{" "}
          <code className="num">Cartao</code> é a casca que todo o
          cartão-instrumento partilha — o <code className="num">Leitura</code>{" "}
          já nasce sobre ela (mesmo DOM, mesma casca).{" "}
          <code className="num">Pagina</code> é o template de três níveis
          obrigatório nas rotas de conteúdo: 1 · a resposta, 2 · Explora,
          3 · Confirma — e a pergunta seguinte, para nenhuma página ser um
          beco. O orbe de estado chega em S1-08; o ponto de montagem já
          existe (a prop <code className="num">estado</code> + o selo
          textual, que fica sempre — a forma nunca é o único canal).
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="border border-line bg-panel px-5 py-4 lg:col-span-2">
            <p className="kicker-xs mb-3">Cartao — quatro partes, uma ideia</p>
            <Cartao
              breadcrumb="ESTILO / ANATOMIA · AO CÊNTIMO"
              icone="aprender"
              meta={["exercício 2026"]}
              estado="em-dia"
              estadoRotulo="em dia"
              controlos={
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                  {/* presets numa fila que passa a duas: cada um é um alvo a
                      sério e 18 px de caixa não chegavam aos 24×24 do 2.5.8.
                      O `py` cresce a área de toque, o `-my` devolve a linha. */}
                  <span className="num text-rotulo">presets:</span>
                  <a href="/salario" className="lq-link num -my-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center py-3 text-rotulo">
                    mínimo
                  </a>
                  <a href="/salario" className="lq-link num -my-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center py-3 text-rotulo">
                    1 500 €
                  </a>
                  <a href="/salario" className="lq-link num -my-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center py-3 text-rotulo">
                    2 000 €
                  </a>
                </div>
              }
              fonte={{
                rotulo: "Fonte",
                itens: [{ nome: "metodologia", url: "/metodologia" }],
              }}
              acoes={[
                { href: "/salario", rotulo: "ver →", ariaLabel: "Salário" },
                { href: "/api/index.json", rotulo: "JSON", externo: true },
              ]}
            >
              <p className="leitura-insight">
                O ano português paga-se em 14 vezes — junho e dezembro trazem
                os subsídios.
              </p>
              <p className="leitura-valor num">14</p>
              <p className="leitura-breadcrumb mt-2">
                12 salários + 2 subsídios
              </p>
            </Cartao>
            <p className="footnote mt-3">
              <strong>cabeçalho</strong> — emblema opcional (<code className="num">icone</code>) +
              breadcrumb mono + meta + selo de estado · <strong>corpo</strong> — UMA ideia ·{" "}
              <strong>controlos</strong> — hairline tracejada, a zona de
              medição · <strong>rodapé</strong> — fonte + «ver →» + «JSON».
              Passa o rato ou o foco: a sombra dura afunda e o foco realça o
              contorno em azul, mantendo o papel do tema nos dois modos.
            </p>
          </div>
          <div className="border border-line bg-panel px-5 py-4 lg:col-span-2">
            <p className="kicker-xs mb-3">
              Pagina — o exemplo completo, nos dois temas (troca o tema no topo)
            </p>
            <div className="border border-line">
              <Pagina
                pergunta="Para onde vai cada euro?"
                perguntaAs="h2"
                idBase="estilo-pagina"
                kicker="Exemplo — a história canónica"
                resposta={{
                  instrumento: (
                    <CampoCentimos
                      partes={EURO_CENTIMOS.partes}
                      layout="montes"
                      equivalente={EURO_EQ}
                    />
                  ),
                  frase: `De cada euro que a empresa gasta contigo, ${fmtNum(EURO_CENTIMOS.partes[3].valor)} cêntimos chegam-te à conta.`,
                }}
                explora={
                  <div className="border border-line bg-panel px-5 py-4">
                    <BarraTracos
                      grupos={TRACOS_ANO}
                      unidadeTraco="1 pagamento"
                      rotulo="O ano em pagamentos"
                      valor="14"
                      nota={`${fmtNum(TRACOS_ANO[0].n)} salários + ${fmtNum(TRACOS_ANO[1].n)} subsídios`}
                    />
                  </div>
                }
                confirma={
                  <>
                    <PaginaDetalhe rotulo="A conta do euro, linha a linha">
                      <div className="overflow-x-auto">
                        <table className="w-full text-corpo-sm">
                          <thead>
                            <tr className="border-b-2 border-ink text-left">
                              <th scope="col" className="py-2 pr-4 font-medium">
                                Linha
                              </th>
                              <th scope="col" className="py-2 font-medium text-right">
                                Por mês
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {[
                              ["A empresa paga (custo total)", CAN.custoEmpresaMes],
                              ["− TSU da empresa", CAN.tsuEntidadeMes],
                              ["− IRS retido", CAN.irsRetidoMes],
                              ["− Segurança Social", CAN.ssMes],
                              ["Chega à tua conta", CAN.liquidoMes],
                            ].map(([rotulo, v]) => (
                              <tr key={rotulo as string} className="border-b border-line">
                                <td className="py-2 pr-4 text-ink2">{rotulo}</td>
                                <td className="py-2 num text-right">{fmtEUR0(v as number)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </PaginaDetalhe>
                    <PaginaDetalhe rotulo="Fonte e dados">
                      <Source
                        nome="AO CÊNTIMO — cenário canónico"
                        url="/metodologia"
                        nota={`solteiro, sem dependentes, bruto de ${fmtEUR0(BRUTO_CANONICO)}/mês`}
                      />
                      <p className="footnote mt-2">
                        <a
                          href="/api/index.json"
                          className="underline decoration-line2 underline-offset-2 hover:text-ink hover:decoration-mark"
                        >
                          JSON
                        </a>{" "}
                        — o índice das séries públicas.
                      </p>
                    </PaginaDetalhe>
                  </>
                }
                seguinte={{
                  href: "/salario",
                  rotulo: "Quanto fica do teu salário?",
                }}
              />
            </div>
            <p className="footnote mt-3">
              <strong>1 · a resposta</strong> — a pergunta (h1) + UM
              instrumento + UMA frase ≤ ~25 palavras;{" "}
              <strong>2 · Explora</strong> — controlos e a visualização da
              página; <strong>3 · Confirma</strong> —{" "}
              <code className="num">PaginaDetalhe</code> fechados por
              omissão. Cada nível é{" "}
              <code className="num">section aria-labelledby</code>. Em dev,
              mais de um instrumento ou uma frase longa demais avisam na
              consola — nunca falham o build. Aqui a pergunta renderiza em
              h2 só porque esta página já tem o seu h1.
            </p>
          </div>
        </div>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Selo de evidência</h2>
        <div className="space-y-3">
          <Source
            nome="Eurostat"
            url="https://ec.europa.eu/eurostat"
            serieAte="2025-12"
            recolhidoEm="2026-09-16T02:39:10Z"
          />
          <Source nome="Lei n.º 73-A/2025" vigencia="2026" />
          <Source nome="IGCP — ficha técnica CA Série F" nota="divergência entre fontes, ambas mostradas" />
        </div>
        <div className="mt-6 border border-line bg-panel px-5 py-4">
          <p className="kicker-xs mb-3">OrbeEstado — a forma diz o estado</p>
          <p className="footnote mb-4 max-w-xl">
            O selo de frescura dos cartões: um objecto pequeno feito de
            pontos, não um quadrado colorido. Cheio e calmo quando a série
            está em dia; anel oco na borda quando está no limite;
            esburacado quando atrasada; só o anel quando não há SLA. A
            rotação de «a recolher» (reservado — a ingestão ainda não o
            expõe) pára fora do ecrã e desliga-se em reduced-motion. O
            estado existe sempre em texto ao lado — a forma nunca é o
            único canal.
          </p>
          <ul className="flex flex-wrap items-center gap-x-8 gap-y-3">
            {(
              [
                ["em-dia", "em dia"],
                ["no-limite", "em dia, no limite"],
                ["a-recolher", "a recolher"],
                ["atrasada", "atrasada"],
                ["sem-sla", "sem prazo"],
              ] as const
            ).map(([est, rotulo]) => (
              <li key={est} className="flex items-center gap-2">
                <OrbeEstado estado={est} />
                <span className="num text-rotulo text-ink2">{rotulo}</span>
              </li>
            ))}
          </ul>
          <p className="footnote mt-3">
            <strong>Quando usar</strong> — só como selo de frescura, sempre
            com o rótulo de texto ao lado.{" "}
            <strong>Quando não usar</strong> — nunca como decoração nem
            como semáforo de outra coisa que não a frescura dos dados.
          </p>
        </div>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Matéria — papel, rasgo, perfuração</h2>
        <p className="footnote mb-4 max-w-xl">
          A linguagem material do site é o talão: papel, linhas impressas,
          fibra, perfurações, rasgos, carimbos. O dinheiro viaja como fita
          de papel e o que sai é arrancado. Três regras: o rasgo nunca é
          regular (passo e amplitude variam, e há fibras); a perfuração é um
          buraco — vê-se o fundo, não um ponto pintado; cada pedaço cai com
          a sua sombra.
        </p>
        <PapelDefs />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="border border-line bg-panel px-5 py-4">
            <p className="kicker-xs">O rasgo — determinista por semente</p>
            <svg viewBox="0 0 300 60" className="mt-3 block w-full" aria-hidden>
              <path
                d={`${arestaRasgada(300, { semente: 2026, grosseria: 0.6 })} L300,60 L0,60 Z`}
                fill="var(--talao-paper)"
              />
              <path
                d={`${arestaRasgada(300, { semente: 2026, grosseria: 0.6 })} L300,60 L0,60 Z`}
                fill="url(#papel-tom-x)"
              />
              <path
                d={`${arestaRasgada(300, { semente: 2026, grosseria: 0.6 })} L300,60 L0,60 Z`}
                fill="url(#papel-fibra)"
              />
            </svg>
            <p className="footnote mt-3">
              A mesma semente dá o mesmo rasgo — o mesmo salário rasga igual
              entre renders. A 400 %:
            </p>
            <svg viewBox="60 -2 60 18" className="mt-2 block w-full border border-line" aria-hidden>
              <path
                d={`${arestaRasgada(300, { semente: 2026, grosseria: 0.6 })} L300,18 L0,18 Z`}
                fill="var(--talao-paper)"
              />
              <path
                d={`${arestaRasgada(300, { semente: 2026, grosseria: 0.6 })} L300,18 L0,18 Z`}
                fill="url(#papel-fibra)"
              />
            </svg>
          </div>
          <div className="border border-line bg-panel px-5 py-4">
            <p className="kicker-xs">A perfuração — um buraco, não um ponto</p>
            <div className="relative mt-3">
              {/* prova de que o furo é transparente: o quadrado mark por
                  trás aparece dentro dos buracos */}
              <div
                aria-hidden
                className="absolute inset-x-8 top-1/2 h-4 -translate-y-1/2 bg-mark"
              />
              <PecaPapel
                comp={280}
                alt={34}
                semente={73}
                grosseria={0.35}
                furoY={17}
                rasgoTopo={false}
                rasgoFundo={false}
                sombra={false}
                className="relative block w-full"
              />
            </div>
            <p className="footnote mt-3">
              Os furos são máscara: o torrado atravessa-os. Espaçamento
              regular de máquina — ao contrário do rasgo, feito à mão.
            </p>
          </div>
          <div className="border border-line bg-panel px-5 py-4 md:col-span-2">
            <p className="kicker-xs">A queda — cada pedaço com a sua sombra</p>
            <div className="mt-3 flex items-end gap-6 overflow-visible px-2 pb-6">
              {[3, 7, 11].map((a, i) => (
                <div key={a} style={{ transform: `rotate(${a - 7}deg)` }}>
                  <PecaPapel
                    comp={120}
                    alt={26 + i * 6}
                    semente={a * 31}
                    grosseria={0.5}
                    angulo={a - 7}
                    altura={0.2 + i * 0.35}
                    className="block w-full"
                  />
                </div>
              ))}
            </div>
            <p className="footnote">
              Direção e desfoque derivam do ângulo e da altura de queda —
              não há sombra uniforme. Filtros só em estático; o que anima
              usa transform e opacity.
            </p>
          </div>
        </div>
        <ul className="mt-4 space-y-1">
          {[
            "O rasgo sai de arestaRasgada(comprimento, {semente, grosseria}) — PRNG próprio, nunca Math.random.",
            "A superfície é camadas: base, tom, fibra, espessura — pattern+gradiente, nunca filtros na tinta.",
            "O furo é máscara (o fundo vê-se) + sombra interna mínima no bordo.",
            "A sombra é por peça: sombraPeca({ângulo, altura}).",
            "Filtros só em elementos estáticos; animações em transform/opacity apenas.",
          ].map((r) => (
            <li key={r} className="footnote">
              <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Componentes</h2>
        <p className="footnote mb-4 max-w-xl">
          Os instrumentos da linguagem V3 vivem nas páginas: o cartão{" "}
          <Link href="/dados" className="underline decoration-line2 underline-offset-2">
            «Leitura»
          </Link>{" "}
          — uma ideia por objecto, com breadcrumb, insight, série, referência
          e fonte — e a régua física de input em{" "}
          <Link href="/credito" className="underline decoration-line2 underline-offset-2">
            /credito
          </Link>{" "}
          e{" "}
          <Link href="/salario" className="underline decoration-line2 underline-offset-2">
            /salario
          </Link>
          .
        </p>
        <div className="grid gap-6 md:grid-cols-4">
          <Stat label="Exemplo" value="920 €" hint="salário mínimo 2026" />
          <Stat label="Variação" value={<Delta value={0.023} />} hint="preço a subir" />
          <Stat label="Variação" value={<Delta value={-0.015} />} hint="preço a descer" />
          <Stat label="Poupança" value={<Delta value={0.018} goodWhenUp />} hint="taxa a subir é bom" />
        </div>
        <Figure
          title="Figura numerada com fonte"
          source={
            <Source
              nome="Eurostat, IHPC mensal"
              url="https://ec.europa.eu/eurostat"
              serieAte="2026-08"
              recolhidoEm="2026-09-17"
            />
          }
        >
          <div className="border border-line bg-panel px-5 py-8 text-center text-muted">
            conteúdo da figura (gráfico, tabela, calculadora)
          </div>
        </Figure>
      </section>

      <section className="stack-sec">
        <h2 className="kicker mb-4">Gráficos — interrogar, um equivalente</h2>
        <p className="footnote mb-4 max-w-xl">
          Todo o gráfico e diagrama se interroga da mesma maneira:
          ponteiro, toque ou teclado — e responde num readout fixo
          (<code className="num">.chart-readout</code>) por cima, nunca
          num tooltip flutuante que tapa os dados. A régua{" "}
          <code className="num">.chart-scrub</code> dá o caminho de
          teclado: setas percorrem ponto a ponto, Home/End vão aos
          extremos, Escape limpa. O ponto activo ganha marca torrada e
          o resto recua; o readout é a única fonte — sem anúncios
          duplicados. Vê-lo a funcionar na barra do euro acima.
        </p>
        <ul className="space-y-1 max-w-2xl">
          {[
            "O elemento visual leva aria-hidden — seja <svg>, cascata ou barra proporcional.",
            "O equivalente textual é um irmão <table>: .sr-only quando é só para leitores de ecrã (LineChart, CampoCentimos), visível quando já faz parte do desenho (EuroBar).",
            <>
              Nunca <code className="num">role=&quot;img&quot;</code> com
              aria-label E equivalente ao mesmo tempo — o leitor de ecrã
              anuncia a mesma informação duas vezes.
            </>,
            "O próximo gráfico nasce assim.",
          ].map((r, i) => (
            <li key={i} className="footnote">
              <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
              {r}
            </li>
          ))}
        </ul>
      </section>

      {/* M-22: os casos proibidos mostrados — cada um foi um defeito real
          apanhado no varrimento, com a forma correcta ao lado */}
      <section className="stack-sec">
        <h2 className="kicker mb-4">Proibido — os defeitos que já aconteceram</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="border border-line px-4 py-3">
            <p className="kicker-xs mb-2">✗ borda serrilhada a fingir papel</p>
            <div
              aria-hidden
              className="h-10 w-full"
              style={{
                background: "var(--talao-paper)",
                clipPath:
                  "polygon(0 0,100% 0,100% 100%,97% 92%,94% 100%,91% 92%,88% 100%,85% 92%,82% 100%,79% 92%,76% 100%,73% 92%,70% 100%,67% 92%,64% 100%,61% 92%,58% 100%,55% 92%,52% 100%,49% 92%,46% 100%,43% 92%,40% 100%,37% 92%,34% 100%,31% 92%,28% 100%,25% 92%,22% 100%,19% 92%,16% 100%,13% 92%,10% 100%,7% 92%,4% 100%,1% 92%,0 100%)",
              }}
            />
            <p className="footnote mt-2">
              Zig-zag regular = decoração, não matéria. O papel rasga num
              trajecto determinista e irregular (materia.ts).
            </p>
          </div>
          <div className="border border-line px-4 py-3">
            <p className="kicker-xs mb-2">✓ rasgo determinista + sombra própria</p>
            <div className="h-10 w-full talao-face" aria-hidden />
            <p className="footnote mt-2">
              A peça de papel tem face, fibra, espessura e sombra que a
              acompanha — vê a fita em /salario a 400 %.
            </p>
          </div>
          <div className="border border-line px-4 py-3">
            <p className="kicker-xs mb-2">✗ nome de série pintado com a cor da rampa</p>
            <p className="footnote">
              <code className="num">&lt;text fill=&quot;var(--seq-2)&quot;&gt;Euribor 12M&lt;/text&gt;</code>
            </p>
            <p className="footnote mt-2">
              Cor de rampa em texto falha AA nos dois temas (1.8–3.6:1
              medido). A cor vai no traço/tick; o nome fica em tinta.
            </p>
          </div>
          <div className="border border-line px-4 py-3">
            <p className="kicker-xs mb-2">✓ tick com a cor da série, nome em tinta</p>
            <p aria-hidden className="num text-corpo-sm text-ink2 flex items-center gap-2">
              <span className="inline-block h-0.5 w-3" style={{ background: "var(--seq-2)" }} />
              Euribor 12M — 2,95 %
            </p>
            <p className="footnote mt-2">
              A legibilidade nunca depende da rampa — a cor é redundância,
              não o único canal.
            </p>
          </div>
          <div className="border border-line px-4 py-3">
            <p className="kicker-xs mb-2">✗ duração inventada fora da gramática</p>
            <p className="footnote">
              <code className="num">animation: x 420ms ease</code> — 420ms não
              significa nada na gramática. Toda a duração é um dos quatro
              tokens; toda a curva é um dos quatro easings.
            </p>
          </div>
          <div className="border border-line px-4 py-3">
            <p className="kicker-xs mb-2">✓ duração = significado</p>
            <p className="footnote">
              <code className="num">--dur-media var(--ease-lin)</code> — a
              chaveta que mede a base tributável: transformação explicada,
              linear porque é medição.
            </p>
          </div>
        </div>
        <ul className="mt-4 space-y-1">
          {[
            "Sem «Fig. N» onde nada remete para a figura — a legenda identifica, o número decorava.",
            "Sem aliases --color-seq-* em SVG inline: @theme inline só emite a var quando há utilidade — em fill/stroke usa-se --seq-* directo.",
            "Sem tinta de tema sobre papel fixo — o papel tem a sua tinta (--talao-ink, papel-sai-tinta, papel-fica-tinta).",
            "Sem número herói vazio à espera de JS — o SSR traz o valor final.",
          ].map((r) => (
            <li key={r} className="footnote">
              <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 bg-mark align-middle" />
              {r}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
