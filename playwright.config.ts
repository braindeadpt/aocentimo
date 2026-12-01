import { defineConfig } from "@playwright/test";

// em sessões paralelas cada worktree define PORTA — o servidor estático e
// a baseURL seguem-na; sem PORTA assume-se a 3100 da sessão única
const porta = process.env.PORTA ?? "3100";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  // RETRIES SÓ NO CI (2026-12-01, medido no main): duas falhas fantasma em
  // bairro-cartas.spec.ts, ambas artefactos de timing sob 8 workers, não
  // defeitos de produto —
  //
  //  · «a figura fica dentro da janela»: a câmara POUSA certa (o estado
  //    data-camara garante-o) mas a figura ACENA — o braço sobe a -150°
  //    entre os 0,9 s e os 2,05 s depois do clique, por desenho do
  //    produto — e a bbox medida com tolerância de 2 px é uma lotaria que
  //    depende do instante em que o poll a mede. Nenhuma espera aperta
  //    isto: a vizinhança está viva e as animações não são do teste.
  //  · Escape com count 1 durante 5 s: o ouvinte de teclado liga-se num
  //    useEffect do painel; sob carga o teste carrega Escape NA JANELA de
  //    milissegundos entre o nó aparecer no DOM e o efeito correr, e a
  //    tecla perde-se. Um utilizador real não carrega Escape 16 ms depois
  //    de o painel abrir.
  //
  // Os retries NÃO escondem regressos: o defeito que estes testes guardam
  // (P1-4 — a câmara pousar a figura fora do ecrã por erro de CONTAS) é
  // determinístico e falha as três tentativas por igual. E o Playwright
  // reporta «flaky» à parte — um teste que precise do retry fica visível
  // no relatório, não varrido para debaixo do tapete. Localmente fica a
  // zero: quem desenvolve quer ver o comportamento real à primeira.
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: `http://localhost:${porta}`,
  },
  webServer: {
    // o site é export estático (output: "export") — testa-se o out/
    // tal como o GitHub Pages o serve, não `next start`
    // (o _serve-static lê PORTA do ambiente herdado)
    command: "npm run build && node scripts/_serve-static.mjs",
    url: `http://localhost:${porta}`,
    // com PORTA definida nunca se reutiliza o servidor de outra sessão —
    // porta ocupada tem de falhar alto, não testar o build errado
    reuseExistingServer: !process.env.CI && !process.env.PORTA,
    timeout: 180_000,
  },
});
