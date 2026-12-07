<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Release-letter storage writes use unique object paths and checked row updates with best-effort compensation; template activation is explicitly nontransactional to avoid destroying earlier outputs or falsely reporting success.

- Keep visual refinements in shared semantic tokens and public/portal UI primitives so legacy modules remain consistent without changing workflow authorization.

- Keep source-only release-letter RPC contracts as a narrow application type extension when generated Cloud types lag; preserve runtime error handling and never edit generated clients or imply a migration was applied.
