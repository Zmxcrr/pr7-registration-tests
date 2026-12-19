# ПР7. Регистрация в OWASP Juice Shop

Индивидуальный вариант. Участник: M3404 Муллаянов Т.Р.

[Риски и тест-кейсы](test-cases.md)

## Что проверяем

13 автотестов охватывают регистрацию, вход, валидацию полей и повторную регистрацию.

Автоматизированы повторяемые проверки формы. Вручную проверяются счётчик символов пароля и расположение подсказок на узком экране.

Тестирование ограничено регистрацией и входом в локальном Juice Shop (Chromium, en-US).

## Запуск

Требуются Node.js 24, npm и Docker Compose, команды для установки зависимостей и запуска

```powershell
npm ci
npx playwright install chromium --only-shell
docker compose -p pr7-juice-shop up -d
```

После открытия магазина (`http://localhost:3000`) сделать два последовательных прогона без перезапуска контейнера и очистки данных.

```powershell
$env:PLAYWRIGHT_HTML_OUTPUT_DIR = 'playwright-report/run-1'
npm test
$env:PLAYWRIGHT_HTML_OUTPUT_DIR = 'playwright-report/run-2'
npm test
Remove-Item Env:PLAYWRIGHT_HTML_OUTPUT_DIR
```

Тесты изолированы, данные генерируются автоматически, обязательных переменных окружения нет, отчёты сохраняются в `playwright-report/run-{1,2}/index.html`.

## Результаты

Windows x64 · Juice Shop 20.5.0 · Docker 27.1.1 · Node.js 24.24.0 · Playwright 1.66.1 · Chromium 161

| Отчёт | Команда | Пройдено | Упало | Пропущено | Время |
|---|---|---:|---:|---:|---:|
| [Прогон 1](reports/b7d4002/run-1/index.html) | `npm test` | 13 | 0 | 0 | 17,46 с |
| [Прогон 2](reports/b7d4002/run-2/index.html) | `npm test` | 13 | 0 | 0 | 17,53 с |
