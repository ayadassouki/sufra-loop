Work in Plan Mode. First understand my app and explain the plan in plain English.
Wait for my approval before editing files, installing packages, or deploying.

My app:
[What it does, who uses it, and the first feature I want to build]

My current setup:
[Existing repo and stack, or "starting from scratch"]

DEFINE
- Describe the first feature, the user roles, and the data it needs.
- Make a permissions table. Show what a signed-out visitor, a signed-in user,
  and any admin can read, create, edit, or delete.

DESIGN
- If a repo exists, inspect its structure and explain its current stack.
  If it is new, propose a simple stack and explain each service's job.
- Trace one request from the browser to the database. Show where identity is
  verified and where ownership or role is checked.
- Use a managed auth provider if accounts are needed. Derive the acting user's
  identity from a verified session or token. Deny private access by default.
- Explain where secrets live, what inputs are checked on the server, and
  which actions need rate limits. If using Supabase, show the exposed tables,
  grants, and RLS policies we need. Use placeholders for all secret values.

DEVELOP
- Break the work into small pull requests. Start with one complete feature.
- For each change, list the files, the reason for the change, and the checks.
- For private data, include tests for the owner, another signed-in user,
  and a signed-out visitor. Use fake data in local or staging environments.
- Give me the exact test names and commands. After implementation, report
  what ran, what passed, what failed, and what is still unverified.

DEPLOY
- Describe how to test on staging with separate credentials and fake data.
- Give me a short launch checklist covering HTTPS, secrets, error monitoring,
  rollback, and backup restore if we store important user data.

Return the proposed architecture, permissions table, and first pull request
plan. Then wait for approval.
