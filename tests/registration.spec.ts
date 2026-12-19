import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';

function registration(page: Page) {
  const email = page.getByRole('textbox', { name: 'Email address field' });
  const password = page.getByRole('textbox', { name: 'Field for the password', exact: true });
  const repeat = page.getByRole('textbox', { name: 'Field to confirm the password' });
  const question = page.getByRole('combobox', { name: /security question/ });
  const answer = page.getByRole('textbox', { name: /answer to the security question/ });
  const submit = page.getByRole('button', { name: 'Button to complete the registration' });
  const address = 'pr7-' + randomUUID() + '@example.test';
  const secret = randomUUID().slice(0, 12);

  async function chooseQuestion() {
    await question.click();
    await page.getByRole('option', { name: 'Name of your favorite pet?' }).click();
    await expect(question).toContainText('favorite pet');
  }

  async function fill(value = secret, withQuestion = true) {
    await email.fill(address);
    await password.fill(value);
    await repeat.fill(value);
    if (withQuestion) await chooseQuestion();
    await answer.fill('Pixel');
    await answer.blur();
  }

  async function create(value = secret) {
    await fill(value);
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page).toHaveURL('/#/login');
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
  }

  return { email, password, repeat, answer, submit, address, secret, chooseQuestion, fill, create };
}

async function openRegistration(page: Page, navigate: () => Promise<unknown>) {
  // The form can appear before its question list has loaded.
  const questions = page.waitForResponse('**/api/SecurityQuestions/');
  await navigate();
  const response = await questions;
  expect(response.ok()).toBeTruthy();
  await response.finished();
}

test.beforeEach(async ({ page }) => {
  await openRegistration(page, () => page.goto('/#/register'));
  await page.getByRole('button', { name: 'Close Welcome Banner' }).click();
  await page.getByRole('button', { name: 'dismiss cookie message' }).click();
  await expect(page.getByRole('heading', { name: 'User Registration' })).toBeVisible();
});

test('JS-TC-01 Регистрация и вход в созданную учётную запись', async ({ page }) => {
  const form = registration(page);
  await form.create();
  await page.getByRole('textbox', { name: /login email/ }).fill(form.address);
  await page.getByRole('textbox', { name: /login password/ }).fill(form.secret);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page).toHaveURL('/#/search');
  await page.getByRole('button', { name: 'Show/hide account menu' }).click();
  await expect(page.getByRole('menuitem', { name: 'Go to user profile' })).toContainText(form.address);
});

test('JS-TC-02 Повторная регистрация с занятым адресом', async ({ page }) => {
  const form = registration(page);
  await form.create();
  await openRegistration(page, () => page.getByRole('link', { name: 'Not yet a customer?' }).click());
  await form.fill();
  await form.submit.click();
  await expect(page.getByRole('alert')).toHaveText('Email must be unique');
  await expect(form.email).toHaveValue(form.address);
  await expect(page).toHaveURL('/#/register');
});

test('JS-TC-03 Исправление адреса без @', async ({ page }) => {
  const form = registration(page);
  await form.fill();
  await form.email.fill('invalid');
  await form.email.blur();
  const warning = page.getByText('Email address is not valid.', { exact: true });
  await expect(warning).toBeVisible();
  await expect(form.submit).toBeDisabled();
  await form.email.fill(form.address);
  await expect(warning).toBeHidden();
  await expect(form.submit).toBeEnabled();
});

for (const [id, field, message] of [
  ['04', 'email', 'Please provide an email address.'],
  ['05', 'password', 'Please provide a password.'],
  ['06', 'repeat', 'Please repeat your password.'],
  ['07', 'answer', 'Please provide an answer to your security question.'],
] as const) {
  test('JS-TC-' + id + ' Обязательное поле ' + field, async ({ page }) => {
    const form = registration(page);
    await form.fill();
    await expect(form.submit).toBeEnabled();
    await form[field].clear();
    await form[field].blur();
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    await expect(form.submit).toBeDisabled();
  });
}

test('JS-TC-08 Контрольный вопрос обязателен', async ({ page }) => {
  const form = registration(page);
  await form.fill(undefined, false);
  await expect(form.submit).toBeDisabled();
  await form.chooseQuestion();
  await expect(form.submit).toBeEnabled();
});

test('JS-TC-09 Исправление несовпадающего подтверждения', async ({ page }) => {
  const form = registration(page);
  await form.fill();
  await form.repeat.fill(form.secret + 'X');
  await form.repeat.blur();
  const warning = page.getByText('Passwords do not match', { exact: true });
  await expect(warning).toBeVisible();
  await expect(form.submit).toBeDisabled();
  await form.repeat.fill(form.secret);
  await expect(warning).toBeHidden();
  await expect(form.submit).toBeEnabled();
});

test('JS-TC-10 Четыре символа короче минимума', async ({ page }) => {
  const form = registration(page);
  await form.fill(form.secret.slice(0, 4));
  await expect(form.password).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Password must be 5-40 characters long.', { exact: true })).toBeVisible();
  await expect(form.submit).toBeDisabled();
});

for (const [id, length] of [['11', 5], ['12', 40]] as const) {
  test('JS-TC-' + id + ' Регистрация с длиной пароля ' + length, async ({ page }) => {
    const form = registration(page);
    await form.create(form.secret.repeat(4).slice(0, length));
  });
}

test('JS-TC-13 Попытка ввода 41-го символа', async ({ page }) => {
  const form = registration(page);
  const value = form.secret.repeat(4).slice(0, 40);
  await form.fill(value);
  await form.password.press('End');
  await form.password.pressSequentially('X');
  await expect(form.password).toHaveValue(value);
  await expect(form.submit).toBeEnabled();
});
