# AGENTS.md — Thrift Store @ IISERK

## 1. Project Overview

Thrift Store @ IISERK is a campus marketplace for IISER Kolkata students.

The application uses:

- React 19 with Create React App (`react-scripts` 5).
- React Router 7 for client-side routing.
- Supabase Auth, PostgreSQL, and Storage.
- Capacitor for the Android application and native authentication deep links.
- Vercel for web deployment.

The Supabase client is initialized in `src/lib/supabase.js`. Authentication state is managed through `src/context/AuthContext.jsx`, with route protection in `src/components/common/ProtectedRoute.jsx`.

Product and profile operations are primarily performed directly from the browser through Supabase services.

Before changing architecture, inspect the existing implementation. Do not assume that the repository fully represents the live Supabase or Vercel configuration.

## 2. Core Working Rules

- Understand the relevant code before editing it.
- Prefer small, focused changes over unnecessary rewrites.
- Preserve existing functionality and established UI conventions.
- Explain significant changes and their rationale.
- Do not introduce new dependencies without explaining why they are needed and obtaining approval.
- Do not claim that a task, test, build, deployment, or backend operation succeeded unless it was actually performed and its result observed.
- Distinguish verified findings from assumptions and unresolved questions.
- Never silently suppress errors to make an operation appear successful.
- Never discard, overwrite, or revert unrelated user changes.
- Ask for clarification when requirements are ambiguous or a change could affect user data or security.

## 3. Git and Existing Changes

Before editing files:

1. Inspect `git status`.
2. Review the current branch and relevant diffs.
3. Identify uncommitted user changes.
4. Avoid modifying unrelated files.

Use a separate development branch (ai-development, which has been already created) for new work whenever practical. Do not commit, push, merge, rebase, reset, or rewrite Git history without the user's approval.

Never use destructive Git commands to obtain a clean working tree.

## 4. Security and Secrets

Security takes priority over implementation speed.

- Never print, expose, copy into documentation, or commit secret values.
- Never place Supabase secret keys or legacy `service_role` keys in frontend code.
- Do not read or display the contents of environment files merely to inspect configuration.
- Use environment-variable names in documentation, not their values.
- Keep local secrets out of Git and use appropriately scoped environment variables in deployment platforms.
- Do not assume that frontend validation provides authorization.
- Do not assume that a hidden button or protected React route secures backend data.
- Treat Supabase Row Level Security (RLS), Storage policies, and server-side authorization as essential security boundaries.
- Avoid logging passwords, tokens, private user information, or raw backend responses containing sensitive data.
- Do not weaken security policies to make a feature work.

## 5. Supabase and Backend Rules

Relevant resources identified in the repository:

- `products` table.
- `categories` table.
- `profiles` table.
- `product-images` Storage bucket.
- `category-icons` Storage bucket.
- `delete-account` Edge Function, whose implementation was not present in the audited repository.

These resources and their actual production policies have not been independently verified.

Describe the tables, buckets, and Edge Function as resources referenced by the repository—not as verified live resources. Calling getPublicUrl() does not prove that a bucket is public or that its access policies are correct.

### Database changes

- Draft SQL migrations as reviewable files whenever possible.
- Explain schema changes, data effects, security implications, and rollback limitations.
- Do not apply migrations to a live database without explicit approval.
- Never drop tables, columns, policies, or functions; truncate tables; or delete production records without explicit approval.
- Do not run unreviewed SQL against production.
- Do not assume that a rollback can recover deleted or transformed data.
- Keep schema, migrations, RLS policies, Storage policies, and Edge Function source under version control where practical.

### Authorization and Row Level Security

For any operation involving user data:

- Verify authorization at the database or server boundary.
- Treat client-supplied user IDs and ownership filters as untrusted input.
- Test access as an unauthenticated visitor, an authenticated owner, and an authenticated non-owner where relevant.
- Ensure users cannot edit or delete other users' listings or profiles.
- Verify Storage policies enforce the intended ownership rules.
- Review which profile fields are publicly accessible, especially email addresses and phone numbers.
- Do not change production RLS or Storage policies without explicit approval.

### Product and image lifecycle

Product creation, editing, and deletion can affect both PostgreSQL rows and Storage objects.

When changing these workflows:

- Handle partial upload failures.
- Handle database failures after successful uploads.
- Handle Storage cleanup failures after database operations.
- Preserve the original error when cleanup also fails.
- Avoid reporting success when a database mutation has failed.
- Make retryable cleanup operations safe and idempotent where possible.
- Test failure cases, not only successful operations.
- Consider server-side orchestration when consistency across database and Storage operations is required.

Do not perform real production uploads, deletions, or account deletions during automated tests.

## 6. Authentication and Account Management

Authentication-related changes require careful review.

Inspect the existing flows before modifying:

- Signup and login.
- Password reset and password change.
- Email verification and redirect handling.
- Capacitor Android deep links.
- Protected routes.
- Profile updates and account deletion.

Do not treat frontend email-domain checks as sufficient enforcement of account eligibility.

Do not modify live authentication settings, redirect allowlists, account policies, or Edge Functions without explicit approval.

Avoid logging sensitive authentication responses. Preserve useful error messages without exposing secrets or unnecessary backend details.

## 7. Frontend Development

Follow the existing React and CSS patterns unless there is a clear reason to change them.

- Reuse existing components and services where appropriate.
- Keep database operations in the established service layer when practical.
- Handle loading, empty, error, and success states distinctly.
- Validate form input without corrupting user-entered values.
- Ensure submitting states are reset on validation failures and exceptions.
- Preserve mobile and Android compatibility.
- Test authentication redirects and deep links when modifying authentication flows.
- Keep image-carousel indices within valid bounds.
- Do not convert backend failures into apparently successful operations or empty results without an explicit, user-visible error state.

Avoid broad refactors when a targeted fix is sufficient.

## 8. Testing and Build Verification

The initial audit found that the existing test command fails before executing tests because the CRA/Jest setup cannot resolve `react-router/dom` with the current React Router 7 dependency stack.

The existing `App.test.js` contains an obsolete Create React App example assertion and does not meaningfully test the marketplace.

Do not assume the test suite is functional.

Before selecting verification commands:

1. Inspect `package.json` and the current test configuration.
2. Identify which commands are actually defined.
3. Report known tooling incompatibilities.
4. Use only checks that are available and appropriate for the change.

When practical, verify:

- The production build.
- Relevant unit or integration tests.
- Authentication and authorization behavior.
- Product creation, editing, and deletion.
- Image upload and cleanup failure paths.
- Form validation and error handling.
- Relevant Android or deep-link behavior.

Include the observed failing command, the absence of a dedicated lint script, and the fact that npm run build exists but was not run during the read-only audit because it generates build artifacts.

Do not upgrade React, React Router, Create React App, or other major dependencies as an incidental fix. Propose a migration plan and obtain approval before significant tooling changes.

## 9. Deployment and Production Operations

Use development branches and Vercel preview deployments where available.
`vercel.json` confirms only the SPA rewrite configuration. Project linkage, preview deployments, environment scopes, domains, and production settings have not been verified.

- Do not deploy to production without explicit approval.
- Do not change production environment variables, deployment settings, aliases, or domain configuration without explicit approval.
- Do not expose production credentials in preview deployments.
- Prefer separate development or preview Supabase credentials.
- Require review of code, tests, security-sensitive changes, and database migrations before release.
- Document the release commit, migration requirements, verification results, and rollback limitations for significant releases.

A successful local build does not prove that a production deployment is safe.

## 10. Approval Gates

The agent may inspect code, explain findings, propose plans, and prepare ordinary code changes on a development branch.

Obtain explicit user approval before:

- Rotating, revoking, or changing credentials.
- Removing secrets from Git history.
- Installing or upgrading dependencies.
- Applying database migrations or executing production SQL.
- Changing RLS policies, Storage policies, or authentication settings.
- Deleting user accounts, product records, or Storage objects.
- Changing or deploying Edge Functions to production.
- Merging into the production branch or deploying to production.
- Performing destructive Git operations.
- Running operations that may expose or irreversibly alter user data.
- Do not use Supabase CLI/dashboard/API, Vercel CLI/dashboard/API, or GitHub administrative settings/logs against production without explicit user approval.
- This should explicitly include policy inspection/changes, database links/pushes, function deployment, environment changes, and production log access.

Before requesting approval, explain the intended action, affected resources, expected impact, risks, verification plan, and recovery limitations.

Approval for one operation does not authorize unrelated operations.

## 11. Documentation and Reporting

For each substantial task, report:

1. The problem being addressed.
2. The files and resources changed.
3. The implementation and reasoning.
4. The tests and checks actually performed.
5. Any failures, limitations, or remaining risks.
6. Any required manual steps.
7. Whether user approval is needed for the next action.

Keep documentation accurate and aligned with the actual codebase. Do not invent environment variables, scripts, migrations, backend policies, or deployment behavior.

## 12. Default Workflow

For each task:

1. Inspect the repository state and relevant implementation.
2. Identify risks and define the smallest suitable change.
3. Explain the proposed approach for high-impact changes.
4. Implement only the authorized scope.
5. Run appropriate verification.
6. Review the diff for unintended changes and security issues.
7. Summarize results and remaining work.
8. Wait for approval before gated operations.

When a task exceeds the authorized scope, stop and ask before proceeding.
