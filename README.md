Production Register

A multi-user entry site for Cutting Production: each person signs in with a
code and a password and records their own rows; the admin sees everyone.

- index.html  the whole page: gate (sign in / create an account) and the app
- app.js      the page logic; talks to the API
- app.css     the pieces dash.css does not carry, built from its tokens
- dash.css    the Production Cutting dashboard stylesheet, unchanged
- i18n.js     English / Arabic / Turkish, keys are the English strings

API: https://production-register-api.mahmoudelsayed517.workers.dev
Data: Neon Postgres (database "register"), reached over its HTTP SQL endpoint
from the Worker. Tables pr_users, pr_sessions, pr_entries.
