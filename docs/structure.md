# Как найти код Aura Hotels в VS Code

Откройте корень репозитория с `package.json`, `server.js` и `bro.config.js`. На Mac нажмите ⌘P и введите часть пути, например `booking/BookingForm`. Для поиска по всему коду используйте ⇧⌘F. Раскройте стрелку у компонента в проводнике, чтобы увидеть его тест. Сгенерированные файлы сборки, отчёты и зависимости скрыты в [настройках проекта](../.vscode/settings.json).

## Где менять сайт

| Задача | Экран и запросы | Сервер |
| --- | --- | --- |
| Видео, континенты и идеи поездок | [home](../src/features/home) с папками hero, continents, trips | Карточки отелей загружает [catalog/api.ts](../src/features/catalog/api.ts) |
| Поиск, цены и пагинация | [catalog](../src/features/catalog) и [filters](../src/features/catalog/filters) | [Поиск и курсор](../stubs/api/catalog/catalogue-search.js), [индекс](../stubs/api/catalog/catalogue-index.js) |
| Страница отеля и галерея | [hotel](../src/features/hotel), [фото по ID](../src/assets/hotels) | [Данные каталога](../stubs/api/catalog/catalogue-source.js) |
| Наличие, бронирование и отмена | [booking](../src/features/booking) | [Маршруты](../stubs/api/booking/routes.js), [остатки номеров](../stubs/api/booking/stays.js) |
| Регистрация, кабинет и бонусы | [auth](../src/features/auth), [profile](../src/features/profile) | [Аккаунты, баланс и уровни](../stubs/api/profile) |
| Избранное | [favorites](../src/features/favorites) | [Сохранение](../stubs/api/favorites/routes.js) |
| Поддержка и частые вопросы | [support](../src/features/support) | [Чат](../stubs/api/support/support.js) |
| Отзывы и сводка | [reviews](../src/features/reviews) | [Отзывы](../stubs/api/reviews) |
| Подбор отелей с ИИ | [aiagent](../src/features/aiagent) | [Обработчик агента](../src/features/aiagent/server.cjs), [клиент GigaChat](../stubs/api/ai) |
| Отели и управление номерами | [admin](../src/features/admin) | [Администрирование](../stubs/api/admin) |

## Как проследить бронь

1. В [BookingForm.tsx](../src/features/booking/BookingForm.tsx) найдите `useBookMutation`. В браузере откройте Network и выберите запрос POST к `/accounts/bookings`.
2. В [booking/api.ts](../src/features/booking/api.ts) найдите `book`. Здесь видны тело запроса и теги RTK Query, по которым обновляются список, доступность и баланс. Общий адрес и сессия задаются в [baseApi.ts](../src/app/api/baseApi.ts).
3. [server.js](../server.js) подключает [маршрутизатор](../stubs/api/index.js). [accounts.js](../stubs/api/profile/accounts.js) проверяет сессию для путей `/accounts`. В [booking/routes.js](../stubs/api/booking/routes.js) поставьте точку останова на `stays.lockHotel`. Проверьте даты, остаток, стоимость и запись в транзакции. Для локальной отладки запускайте `npm run api` в JavaScript Debug Terminal с тестовым хранилищем.
4. На странице отеля результат показывает [Confirmation.tsx](../src/features/booking/Confirmation.tsx). В профиле за список и отмену отвечает [BookingList.tsx](../src/features/booking/BookingList.tsx).

## Правила для новых изменений

- Компоненты, API и тесты одной функции храните в `src/features/<имя>`. Для её запросов используйте `api.injectEndpoints`. Так у сайта остаётся единый кэш с общими тегами. Пример есть в [Избранном](../src/features/favorites/api.ts).
- Общие элементы нескольких экранов хранятся в [shared](../src/shared). Точки входа BroJS находятся в [entries](../src/app/entries), маршруты в [Dashboard.tsx](../src/app/Dashboard.tsx), чтение конфигурации в [config](../src/app/config).
- Серверный код и его модульные тесты размещайте в `stubs/api/<имя>`. [Сценарии с реальными запросами](../tests/aura-api.test.mjs) проверяют сразу несколько модулей. Для новых серверных ресурсов проверьте [Docker](../.dockerignore) и [архив API](../scripts/package-api.sh).
- [Дополнительные расширения каталога](architecture-and-tests.md) обнаруживаются по файлам `catalog.tsx` и `server.cjs`. Удаление такого расширения проверяйте повторной сборкой. Для обычной страницы также нужно убрать её маршрут и явные импорты.

## Быстрые проверки

| Команда | Что проверяет |
| --- | --- |
| `npm run test:front -- --runTestsByPath src/features/booking/BookingList.test.tsx` | Подтверждение отмены и обновление списка |
| `npm run test:api` | Сервер, доступ к данным, бронирование, поиск и дополнительные модули |
| `npm run coverage` | Тесты интерфейса и отчёт в `coverage/index.html` |
| `npm run typecheck && npm run eslint` | Типы и правила кода |
| `npm run check:stand` | Публичный стенд и настроенный адрес API |
