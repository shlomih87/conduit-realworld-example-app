# Conduit (RealWorld app)

npm workspaces: `backend/` (Express 5, Sequelize 6, PostgreSQL, CommonJS) and
`frontend/` (React 19, Vite, React Router 7, ESM). Plain JS/JSX.
Node ^20.19 or >=22.12 (the README's 18.11 is too old).

## Commands (run from the repo root)
- `npm install`
- `npm run dev`: API on :3001, Vite on :3000 (proxies `/api` to a hardcoded :3001)
- `npm test -- --run`: unit tests (plain `npm test` watches). Add a path for one file
- `npm run test:integration`: API tests against PostgreSQL. Append part of a file
  name to run one file
- `npm run build -w frontend`
- `npm start`: builds, then runs the API. It serves `frontend/dist` only when
  `NODE_ENV=production`
- `npm run sqlz -- <cmd>`: sequelize-cli, run inside `backend/`
- No linter, formatter config or type checker. Match the surrounding style
  (2 spaces, double quotes, semicolons, trailing commas)

## Environment
`.env` lives in `backend/`, not the root. Never print its values.
`PORT`, `JWT_KEY`, `NODE_ENV`, and
`{DEV,TEST,PROD}_DB_{USERNAME,PASSWORD,NAME,HOSTNAME,DIALECT,LOGGING}`.
Leave `*_DB_LOGGING` unset or empty: any non-empty string, including "false",
throws "options.logging is not a function". (`.env.example` misspells it
`LOGGGIN`.)

## Database
- `backend/index.js` awaits `database/prepareDatabase.js` on every start, before
  listening, and exits with code 1 if it fails. It adds missing tables, columns
  and indexes (`sync({ alter: { drop: false } })`) but never removes a column or
  changes an existing one: do those by hand.
- **Adding to a file in `backend/models/` alters the database.** `npm run dev`
  watches files, so saving is enough. Ask before editing a model.
- `backend/migrations/` is incomplete (no foreign keys or join tables). Don't
  rely on `db:migrate`.
- Fresh setup: `npm run sqlz -- db:create`, start the backend once, then
  `npm run sqlz -- db:seed:all`.
- Seeders are not idempotent, and seeded users cannot log in (plaintext
  passwords). Register a user through the app instead.

## Backend
`routes/` -> `controllers/` -> Sequelize models. There is no service or
repository layer: keep this shape rather than adding layers.
- Auth: header `Authorization: Token <jwt>`. `verifyToken` lets requests
  without a header through, so each protected controller must check
  `req.loggedUser` and throw `UnauthorizedError`.
- Errors: throw classes from `helper/customErrors.js` and pass to
  `next(error)`. Response shape is `{ errors: { body: [message] } }`.
- Serialization: models hide fields in `toJSON()`. Computed fields (`tagList`,
  `favorited`, `favoritesCount`, `following`, `followersCount`) are attached to
  `dataValues` with `helper/helpers.js`. Exclude `email` when including another
  user.
- Association names: `article.addUser/hasUser` mean favorites;
  `user.getFavorites`, `addFollower`, `getFollowing`.
- `?offset=` is a zero-based page number, not a row offset (differs from the
  RealWorld spec). Default `limit` is 3.
- The API follows the RealWorld spec otherwise; treat routes and response
  shapes as public.

## Frontend
`routes/` (pages) and `components/<Name>/{Name.jsx,index.js}` call one-function
axios modules in `services/`. State is React context (`AuthContext`,
`FeedContext`) plus local state. Routes are declared in `main.jsx`.
- `HashRouter`: URLs are `/#/...`.
- Auth `{ headers, isAuth, loggedUser }` is stored in
  `localStorage.loggedUser`; pass `headers` to services.
- `helpers/errorHandler.js` throws the server message as a **string**, which
  forms render directly. Network errors and other statuses are only logged and
  the service resolves `undefined`; don't rely on a rejection.
- Router `location.state` is used as a data cache (`Article`, `AuthorInfo`,
  editor): pages skip fetching when it is present, so links must pass the shape
  the target expects.
- Page size 3 is hardcoded in `services/getArticles.js` and
  `ArticlesPagination.jsx`; change both.
- `styles.css` is a trimmed theme with only the classes in use: a new Bootstrap
  class needs its CSS added.

## Testing
Vitest with globals. Never point tests at the dev database.
- Unit tests: root `vitest.config.js` (not `frontend/vite.config.js`), beside the
  source as `*.test.js`. They cover `slugify`, `dateFormatter` and
  `errorHandler`. Testing Library is installed but unused: no component tests.
- Integration tests: `vitest.integration.config.js`,
  `backend/tests/integration/*.test.js`. They need PostgreSQL and `TEST_DB_*` in
  `backend/.env`. The database is created if missing, rebuilt on each run and
  emptied before each test; its name must end in `_test`.
- `support/api.js` `startApi()` serves `backend/app.js` on a free port and returns
  `{ request, close }`. Load backend code with `require`, not `import`, so tests
  and app share one Sequelize instance.
- No CI.
