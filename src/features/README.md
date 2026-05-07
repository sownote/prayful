# Features

Keep feature logic grouped by domain:

- `auth/` for sign-in and account setup
- `dashboard/` for overview widgets and summaries
- `prayer/` for prayer-specific workflows

Each feature should own only its domain responsibilities (SRP), and shared UI should live in `src/components`.
