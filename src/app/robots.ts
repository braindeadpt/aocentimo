import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/**
 * A postura da casa sobre bots de IA, fixada a 2026-11-28:
 *
 * - **Pesquisa e resposta em tempo real: bem-vindas.** Um agente que
 *   consulta o site para responder a um utilizador cita números com
 *   fonte e data — é exactamente para isso que o site existe. Os grupos
 *   explícitos de `allow` são redundantes com o `*` mas documentam a
 *   intenção (e há scanners que os procuram).
 * - **Recolha para treino de modelos: não autorizada.** A copy
 *   editorial é do dono; os dados são das fontes oficiais, não nossos
 *   para dar. Cada crawler de treino conhecido leva `Disallow: /` —
 *   o grupo mais específico ganha ao `*` no robots.txt.
 *
 * A mesma postura vai declarada no grupo `*` em `Content-Signal`, a
 * proposta de directiva da Cloudflare para uso de conteúdo por IA:
 * `search=yes` (indexação para pesquisa), `ai-input=yes` (o conteúdo
 * pode entrar no contexto de um modelo para responder a alguém),
 * `ai-train=no` (não pode treinar modelos). Os crawlers de treino da
 * lista abaixo nem chegam a precisar dela — levam `Disallow` total —
 * mas a directiva cobre os que cá não estão nomeados.
 *
 * **Excepção Google-Extended (2026-11-30, decisão do dono):** a Google
 * não separa treino de grounding — o mesmo token `Google-Extended`
 * controla os dois, e bloqueá-lo tirava o site das citações da app
 * Gemini, não só do treino. Como a citação com fonte é exactamente o
 * que o site quer, o token sai da lista de bloqueio: aceita-se o treino
 * pela Google como custo de ser citado na Gemini. Não afecta Search nem
 * AI Overviews (controlo separado na Search Console). Se a Google um
 * dia separar os dois usos, a excepção revê-se.
 *
 * Para mudar a postura basta editar as duas listas — o teste em
 * `e2e/seo.spec.ts` fixa um exemplar de cada lado para a mudança não
 * passar em silêncio.
 */

/** Pesquisa e retrieval em nome de um utilizador. */
const BOTS_PESQUISA = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "Claude-User",
  "Claude-SearchBot",
  "MistralAI-User",
];

/** Recolha para treino — bloqueada. */
const BOTS_TREINO = [
  "GPTBot",
  "ClaudeBot",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "CCBot",
  "cohere-ai",
  "Bytespider",
  "Amazonbot",
  "omgili",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        other: {
          "Content-Signal": "search=yes, ai-input=yes, ai-train=no",
        },
      },
      ...BOTS_TREINO.map((bot) => ({ userAgent: bot, disallow: "/" })),
      ...BOTS_PESQUISA.map((bot) => ({ userAgent: bot, allow: "/" })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
