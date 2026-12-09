import { expect, test, type Page } from "@playwright/test";

/**
 * Teste com o app de verdade: login -> tela de busca -> buscar.
 * Baseado no que o codegen gravou.
 *
 * Rodar (com o app ligado em outro terminal):
 *   npx playwright test tests/busca-real.spec.ts --project=chromium --reporter=list
 *
 * ATENÇÃO: não suba este arquivo para o GitHub com a senha escrita aqui.
 */

const BASE_URL = "http://localhost:8081";
const EMAIL = "Cicrana@gmail.com"; // troque aqui se precisar
const SENHA = "123456"; // troque aqui se precisar

async function loginEIrParaBusca(page: Page) {
  await page.goto(BASE_URL + "/login");

  await page.getByRole("textbox", { name: "E-mail" }).fill(EMAIL);
  await page.getByRole("textbox", { name: "Senha" }).fill(SENHA);
  await page.getByText("Entrar", { exact: true }).last().click();

  // espera sair da tela de login
  await page.waitForURL((url) => !url.pathname.includes("login"), {
    timeout: 20_000,
  });

  // vai direto para a tela de busca (equivale a clicar em Receitas > lupa)
  await page.goto(BASE_URL + "/BuscaReceitas");

  await expect(campoBusca(page)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Carregando receitas...")).toBeHidden({
    timeout: 15_000,
  });
}

const campoBusca = (page: Page) =>
  page.getByRole("textbox", { name: "Buscar receitas saudáveis..." });

test.describe("Busca de receitas (app real)", () => {
  test.beforeEach(async ({ page }) => {
    await loginEIrParaBusca(page);
  });

  test("abre a busca logado e mostra sugestões", async ({ page }) => {
    await expect(page.getByText("Buscas Recentes")).toBeVisible();
    await expect(page.getByText("Sugeridos para Você")).toBeVisible();
  });

  test("digitar mostra o título de resultados", async ({ page }) => {
    await campoBusca(page).fill("vegano");

    await expect(page.getByText('Resultados para "vegano"')).toBeVisible();
    await expect(page.getByText("Buscas Recentes")).toBeHidden();
  });

  test("clicar numa busca recente preenche o campo", async ({ page }) => {
    // .first() = o chip (vem antes dos cards)
    await page.getByText("Vegano").first().click();

    await expect(campoBusca(page)).toHaveValue("Vegano");
    await expect(page.getByText('Resultados para "Vegano"')).toBeVisible();
  });

  test("busca sem resultado mostra a mensagem", async ({ page }) => {
    await campoBusca(page).fill("xyzxyzxyz");

    await expect(page.getByText("Nenhuma receita encontrada")).toBeVisible();
  });

  test("limpar o campo volta para as sugestões", async ({ page }) => {
    await campoBusca(page).fill("xyzxyzxyz");
    await expect(page.getByText("Nenhuma receita encontrada")).toBeVisible();

    await campoBusca(page).fill("");

    await expect(page.getByText("Sugeridos para Você")).toBeVisible();
    await expect(page.getByText("Nenhuma receita encontrada")).toBeHidden();
  });
});