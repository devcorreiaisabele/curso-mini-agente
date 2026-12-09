import { expect, test, type Page } from "@playwright/test";

/**
 * Testa a tela BuscaReceitas (buscarreceita.tsx) rodando no Expo Web.
 *
 * Antes de rodar:
 *   1. npx expo start --web        (app em http://localhost:8081)
 *   2. npx playwright test buscarreceita.spec.ts
 *
 * Variáveis opcionais:
 *   BASE_URL     -> padrão http://localhost:8081
 *   ROTA_BUSCA   -> padrão /BuscaReceitas  (nome do arquivo na pasta app/)
 *   API_PATTERN  -> regex da URL que getReceitas() chama (padrão: receita)
 */

const BASE_URL = process.env.BASE_URL ?? "http://localhost:8081";
const ROTA_BUSCA = process.env.ROTA_BUSCA ?? "/BuscaReceitas";
const API_PATTERN = new RegExp(process.env.API_PATTERN ?? "receita", "i");

const RECEITAS = [
  {
    idReceita: 1,
    titulo: "Feijoada Vegana",
    observacoes: "Ótima para o almoço",
    ingredientes: "feijão preto, couve, laranja",
    tags: "Vegano,Rico em Ferro",
    tempoPreparo: 45,
    calorias: 320,
    imagemUrl: null,
  },
  {
    idReceita: 2,
    titulo: "Omelete de Espinafre",
    observacoes: "Ideal para o café da manhã",
    ingredientes: "ovos, espinafre",
    tags: "Rico em Proteína,Café da Manhã",
    tempoPreparo: 10,
    calorias: 210,
    imagemUrl: null,
  },
  {
    idReceita: 3,
    titulo: "Sopa de Abóbora",
    observacoes: "Leve, perfeita para o jantar",
    ingredientes: "abóbora, gengibre",
    tags: "Vegano",
    tempoPreparo: 30,
    calorias: 150,
    imagemUrl: null,
  },
];

async function abrirBusca(page: Page, receitas: unknown = RECEITAS) {
  // Intercepta só fetch/XHR (assim não pega os bundles JS que tenham "receita" no nome)
  await page.route(API_PATTERN, async (route) => {
    const tipo = route.request().resourceType();
    if (tipo === "fetch" || tipo === "xhr") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify(receitas),
      });
    } else {
      await route.continue();
    }
  });

  await page.goto(BASE_URL + ROTA_BUSCA);
  await expect(page.getByText("Carregando receitas...")).toBeHidden({
    timeout: 15_000,
  });
}

const campoBusca = (page: Page) =>
  page.getByPlaceholder("Buscar receitas saudáveis...");

test.describe("Busca de receitas", () => {
  test("mostra sugeridos, buscas recentes e todas as receitas ao abrir", async ({
    page,
  }) => {
    await abrirBusca(page);

    await expect(page.getByText("Buscas Recentes")).toBeVisible();
    await expect(page.getByText("Sugeridos para Você")).toBeVisible();
    await expect(page.getByText("Rápido e Fácil")).toBeVisible();

    for (const r of RECEITAS) {
      await expect(page.getByText(r.titulo)).toBeVisible();
    }
  });

  test("filtra pelo título", async ({ page }) => {
    await abrirBusca(page);
    await campoBusca(page).fill("omelete");

    await expect(page.getByText('Resultados para "omelete"')).toBeVisible();
    await expect(page.getByText("Omelete de Espinafre")).toBeVisible();
    await expect(page.getByText("Feijoada Vegana")).toBeHidden();
    await expect(page.getByText("Sopa de Abóbora")).toBeHidden();
    // esconde "Buscas Recentes" enquanto há texto
    await expect(page.getByText("Buscas Recentes")).toBeHidden();
  });

  test("ignora acentos e maiúsculas", async ({ page }) => {
    await abrirBusca(page);
    await campoBusca(page).fill("ABOBORA");

    await expect(page.getByText("Sopa de Abóbora")).toBeVisible();
    await expect(page.getByText("Feijoada Vegana")).toBeHidden();
  });

  test("tolera pequenos erros de digitação", async ({ page }) => {
    await abrirBusca(page);
    await campoBusca(page).fill("feijoda"); // faltou o "a"

    await expect(page.getByText("Feijoada Vegana")).toBeVisible();
  });

  test("busca por refeição: jantar", async ({ page }) => {
    await abrirBusca(page);
    await campoBusca(page).fill("jantar");

    await expect(page.getByText("Sopa de Abóbora")).toBeVisible();
    await expect(page.getByText("Feijoada Vegana")).toBeHidden();
    await expect(page.getByText("Omelete de Espinafre")).toBeHidden();
  });

  test("busca por refeição: almoço", async ({ page }) => {
    await abrirBusca(page);
    await campoBusca(page).fill("almoço");

    await expect(page.getByText("Feijoada Vegana")).toBeVisible();
    await expect(page.getByText("Sopa de Abóbora")).toBeHidden();
  });

  test("busca por refeição: café da manhã", async ({ page }) => {
    await abrirBusca(page);
    await campoBusca(page).fill("café da manhã");

    await expect(page.getByText("Omelete de Espinafre")).toBeVisible();
    await expect(page.getByText("Feijoada Vegana")).toBeHidden();
  });

  test("clicar numa busca recente preenche o campo e filtra", async ({
    page,
  }) => {
    await abrirBusca(page);

    // .first() = o chip (vem antes dos cards, que também têm a tag "Vegano")
    await page.getByText("Vegano").first().click();

    await expect(campoBusca(page)).toHaveValue("Vegano");
    await expect(page.getByText('Resultados para "Vegano"')).toBeVisible();
    await expect(page.getByText("Feijoada Vegana")).toBeVisible();
    await expect(page.getByText("Sopa de Abóbora")).toBeVisible();
    await expect(page.getByText("Omelete de Espinafre")).toBeHidden();
  });

  test("mostra mensagem quando nada é encontrado", async ({ page }) => {
    await abrirBusca(page);
    await campoBusca(page).fill("xyzxyzxyz");

    await expect(page.getByText("Nenhuma receita encontrada")).toBeVisible();
  });

  test("limpar o campo volta para as sugestões", async ({ page }) => {
    await abrirBusca(page);
    await campoBusca(page).fill("omelete");
    await expect(page.getByText("Feijoada Vegana")).toBeHidden();

    await campoBusca(page).fill("");

    await expect(page.getByText("Sugeridos para Você")).toBeVisible();
    await expect(page.getByText("Feijoada Vegana")).toBeVisible();
    await expect(page.getByText("Sopa de Abóbora")).toBeVisible();
  });

  test("mostra tempo de preparo e calorias no card", async ({ page }) => {
    await abrirBusca(page);

    await expect(page.getByText("45 min")).toBeVisible();
    await expect(page.getByText("320 kcal")).toBeVisible();
  });

  test("clicar no card abre o detalhe com o id", async ({ page }) => {
    await abrirBusca(page);
    await page.getByText("Omelete de Espinafre").click();

    await page.waitForURL(/DetalheReceita/);
    expect(page.url()).toContain("id=2");
  });

  test("API vazia mostra 'Nenhuma receita encontrada'", async ({ page }) => {
    await abrirBusca(page, []);

    await expect(page.getByText("Nenhuma receita encontrada")).toBeVisible();
  });

  test("falha na API não quebra a tela", async ({ page }) => {
    await page.route(API_PATTERN, (route) => {
      const tipo = route.request().resourceType();
      return tipo === "fetch" || tipo === "xhr"
        ? route.fulfill({ status: 500, body: "erro" })
        : route.continue();
    });

    await page.goto(BASE_URL + ROTA_BUSCA);

    await expect(page.getByText("Carregando receitas...")).toBeHidden({
      timeout: 15_000,
    });
    await expect(campoBusca(page)).toBeVisible();
    await expect(page.getByText("Nenhuma receita encontrada")).toBeVisible();
  });
});