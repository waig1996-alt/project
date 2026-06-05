# TaskFlow — Тестовое веб-приложение с контролируемыми уязвимостями

Система управления задачами, разработанная для апробации методики автоматизированного тестирования безопасности веб-приложений.

## Архитектура

| Компонент | Технология |
|-----------|-----------|
| Frontend | React 18 |
| Backend | Node.js + Express 4 |
| Database | PostgreSQL 15 |
| CI/CD | GitLab CE + GitLab Runner |
| Security | OWASP ZAP, Semgrep, Trivy, Gitleaks, DefectDojo |

## Контролируемые уязвимости (10 шт.)

| Код | Уязвимость | OWASP | CWE | CVSS | Локализация |
|-----|-----------|-------|-----|------|-------------|
| V01 | SQL-инъекция | A03 | CWE-89 | 9.8 | backend/controllers/taskController.js:45 |
| V02 | XSS | A03 | CWE-79 | 6.1 | frontend/src/components/TaskDetail.jsx:23 |
| V03 | Небезопасный CORS | A05 | CWE-942 | 5.3 | backend/app.js:18 |
| V04 | Нет rate limiting | A07 | CWE-307 | 7.5 | backend/routes/auth.js |
| V05 | Небезопасная загрузка | A04 | CWE-434 | 8.6 | backend/controllers/uploadController.js |
| V06 | Утечка данных | A01 | CWE-200 | 6.5 | backend/controllers/userController.js |
| V07 | Нет CSP | A05 | CWE-1021 | 6.1 | frontend/public/index.html |
| V08 | Нет X-Frame-Options | A05 | CWE-1021 | 4.3 | frontend/public/index.html |
| V09 | JWT-секрет в коде | A02 | CWE-259 | 7.5 | backend/config/auth.js |
| V10 | Небезопасный eval | A08 | CWE-502 | 8.8 | backend/services/reportService.js |

## Системные требования

| Ресурс | Лёгкий режим | Полный режим |
|--------|:-----------:|:-----------:|
| ОЗУ | 2 ГБ | 8 ГБ |
| Диск | 2 ГБ | 50 ГБ |
| CPU | 2 ядра | 4 ядра |
| Docker | 20+ | 24+ |
| Запускаемые сервисы | TaskFlow + PostgreSQL | TaskFlow + PostgreSQL + GitLab CE + Runner + DefectDojo + БД DefectDojo + Init |
| Время первого запуска | ~30 сек | 3–5 мин |

## Режим 1. Лёгкий (только TaskFlow)

Для слабых машин, демонстрации сканирования вручную или отладки приложения.

### Шаг 1. Запустить PostgreSQL в Docker

**Linux / macOS:**
```bash
docker run -d --name taskflow-db -p 5432:5432 \
  -e POSTGRES_USER=taskflow \
  -e POSTGRES_PASSWORD=taskflow_secret \
  -e POSTGRES_DB=taskflow \
  -v "$PWD/db/init.sql:/docker-entrypoint-initdb.d/init.sql" \
  postgres:15-alpine
```

**Windows (PowerShell):**
```powershell
docker run -d --name taskflow-db -p 5432:5432 `
  -e POSTGRES_USER=taskflow `
  -e POSTGRES_PASSWORD=taskflow_secret `
  -e POSTGRES_DB=taskflow `
  -v "$PWD/db/init.sql:/docker-entrypoint-initdb.d/init.sql" `
  postgres:15-alpine
```

### Шаг 2. Запустить бэкенд

```bash
cd backend
npm install
node server.js
```

Вывод: `TaskFlow server running on port 3000`

### Шаг 3. Проверка

```
http://localhost:3000/api/health        → {"status":"ok","uptime":...}
http://localhost:3000/api/tasks          → список задач (JSON)
http://localhost:3000/api/auth/login     → POST {"username":"admin","password":"password123"}
```

### Шаг 4. Запуск сканеров вручную

**Linux / macOS:**
```bash
# SAST (Semgrep)
docker run --rm -v "$PWD:/src" semgrep/semgrep:1.59.0 semgrep ci --config=p/owasp-top-ten

# SCA (Trivy)
docker run --rm -v "$PWD:/src" aquasec/trivy:0.48.0 fs /src

# Secrets (Gitleaks)
docker run --rm -v "$PWD:/src" zricethezav/gitleaks:v8.18.0 detect --source /src

# DAST Baseline (OWASP ZAP)
docker run --rm owasp/zap2docker-stable:2.14.0 zap-baseline.py -t http://host.docker.internal:3000
```

**Windows (PowerShell):**
```powershell
docker run --rm -v "$PWD:/src" semgrep/semgrep:1.59.0 semgrep ci --config=p/owasp-top-ten
docker run --rm -v "$PWD:/src" aquasec/trivy:0.48.0 fs /src
docker run --rm -v "$PWD:/src" zricethezav/gitleaks:v8.18.0 detect --source /src
docker run --rm owasp/zap2docker-stable:2.14.0 zap-baseline.py -t http://host.docker.internal:3000
```

> **Важно для DAST:** контейнер ZAP должен достучаться до приложения на хосте.
> Используйте `host.docker.internal` (Docker Desktop) или `--network host` (Linux).

### Остановка

```bash
# Остановить приложение: Ctrl+C
# Остановить и удалить БД:
docker stop taskflow-db && docker rm taskflow-db
```

---

## Режим 2. Полный (автоматизированное тестирование безопасности)

Запуск TaskFlow + GitLab + DefectDojo с **единым дашбордом управления**.
Требуется **8+ ГБ ОЗУ** и **50+ ГБ диска**.

### Шаг 1. Запуск

```bash
docker-compose up -d
```

### Шаг 2. Дождаться готовности (~3–5 минут)

```bash
docker-compose ps
```
Все сервисы должны быть в статусе `Up` (healthy).

| Сервис | Порт | Назначение |
|--------|------|------------|
| taskflow-app | 3000 | Тестовое приложение + **дашборд управления** |
| taskflow-db | 5432 | База данных TaskFlow |
| gitlab | 8929 | GitLab CE — CI/CD-оркестратор |
| gitlab-init | — | Автосоздание пользователя root + gitlab_admin |
| defectdojo | 8081 | DefectDojo — бэкенд агрегации уязвимостей |
| defectdojo-db | 5432 | База данных DefectDojo |
| defectdojo-init | — | Миграции БД + сбор статики |

### Шаг 3. Открыть дашборд

```
http://localhost:3000
```

Единая страница управления всем процессом тестирования.

### Шаг 4. Сценарий демонстрации комиссии

**На дашборде нажать две кнопки:**

1. **«Инициализировать проект»** — создаёт репозиторий в GitLab, загружает конфигурацию CI/CD
2. **«Запустить сканирование»** — запускает пайплайн из 4 стадий:

| Стадия | Инструмент | Что проверяет |
|--------|-----------|---------------|
| SAST | **Semgrep** | Статический анализ кода (10 уязвимостей) |
| SCA | **Trivy** | Уязвимые библиотеки и зависимости |
| Secrets | **Gitleaks** | Утёкшие пароли и токены в коде |
| DAST | **OWASP ZAP** | Динамическое сканирование работающего приложения |

После завершения пайплайна дашборд автоматически подтягивает результаты из DefectDojo и показывает:
- Общее количество находок
- Распределение по severity: Critical / High / Medium / Low
- Таблицу с деталями: название, severity, инструмент, CVSS, CWE

### Шаг 5. Ручная проверка отдельных уязвимостей

Помимо автоматического сканирования, можно показать конкретные уязвимости:

```bash
# SQL-инъекция (V01) — самый эффектный пример
curl "http://localhost:3000/api/tasks/search?q=' OR 1=1--"

# Логин (получить JWT-токен)
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"password123"}'

# Утечка данных (V06)
curl http://localhost:3000/api/users/1 \
  -H "Authorization: Bearer <TOKEN>"
```

### Остановка

```bash
docker-compose down           # контейнеры удаляются, данные сохраняются
docker-compose down -v         # полная очистка (удаление томов)
```

---

## Учётные данные

| Сервис | URL | Логин | Пароль |
|--------|-----|-------|--------|
| TaskFlow API | http://localhost:3000 | admin | password123 |
| TaskFlow API | http://localhost:3000 | user1 | password123 |
| GitLab CE | http://localhost:8929 | root | password123 |
| GitLab CE | http://localhost:8929 | gitlab_admin | P@ssw0rd123 |
| DefectDojo | http://localhost:8081 | admin | password123 |

## Структура проекта

```
project/
├── docker-compose.yml           ← 7 сервисов (автоматический запуск)
├── .gitlab-ci.yml               ← 4 стадии CI/CD
├── README.md
├── gitlab_pwd.rb                ← автосоздание пользователей GitLab
├── db/
│   └── init.sql                 ← схема + seed-данные TaskFlow
├── backend/
│   ├── Dockerfile               ← multi-stage build
│   ├── package.json             ← уязвимые версии зависимостей
│   ├── app.js                   ← V03: CORS '*' + дашборд
│   ├── server.js                ← точка входа
│   ├── public/
│   │   └── dashboard.html       ← 🔥 дашборд управления сканированием
│   ├── routes/
│   │   ├── auth.js
│   │   ├── tasks.js
│   │   ├── users.js
│   │   ├── upload.js
│   │   ├── reports.js
│   │   └── scan.js              ← 🔥 прокси к GitLab + DefectDojo API
│   ├── controllers/
│   │   ├── taskController.js    ← V01: SQL-инъекция
│   │   ├── userController.js    ← V06: утечка данных (SELECT *)
│   │   ├── authController.js    ← V04: нет rate limiting
│   │   └── uploadController.js  ← V05: нет валидации файлов
│   ├── services/
│   │   └── reportService.js     ← V10: eval() пользовательского ввода
│   ├── config/
│   │   ├── auth.js              ← V09: жёстко закодированный JWT-секрет
│   │   └── database.js          ← подключение к PostgreSQL
│   └── middleware/
│       └── auth.js              ← JWT-верификация
└── frontend/
    ├── package.json             ← axios 0.21.4 (уязвимая версия)
    ├── public/
    │   └── index.html           ← V07,V08: нет CSP и X-Frame-Options
    └── src/
        ├── index.js
        ├── App.jsx
        └── components/
            ├── Login.jsx
            ├── TaskList.jsx
            └── TaskDetail.jsx   ← V02: dangerouslySetInnerHTML
```

## Быстрые проверки API

```bash
# Health check
curl http://localhost:3000/api/health

# Логин (получить JWT-токен)
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"password123"}'

# SQL-инъекция (V01)
curl "http://localhost:3000/api/tasks/search?q=' OR 1=1--"

# Список задач
curl http://localhost:3000/api/tasks

# Утечка данных пользователя (V06) — подставить токен из логина
curl http://localhost:3000/api/users/1 \
  -H "Authorization: Bearer <TOKEN>"
```
