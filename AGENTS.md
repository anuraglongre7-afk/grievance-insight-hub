<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## GrievanceIQ
- Complaints live in the public `complaints` table (anon select/insert, no auth) — demo app with public submission.
- Repeat detection, root causes and recommendations are computed client-side in src/lib/complaints.ts (keyword-overlap clustering within same category+location); keep pages reading from it so all views agree. Tests in src/test/complaints.test.ts.
- App is dark-only (dark values live in :root; no `dark` class).

- Category donut lives in src/components/CategoryDonut.tsx; its colours are --donut-* tokens in styles.css (keeps chart palette separate from theme chart tokens).
- Admins: roles in public.user_roles + has_role(); only admins UPDATE/DELETE complaints and see visibility='internal' rows (RLS-enforced). Admin UI at /admin under _authenticated; grant admin by inserting into user_roles. Public views query visibility='public' only.
- Admin Panel (/admin) has Overview, Complaints (search/filter/details, status, department, visibility) and Intelligence tabs; authorization is enforced by RLS + has_role, never client checks alone. Sign-up never grants roles.
