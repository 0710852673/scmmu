# Safely sync the SCCMU feature branch

## Verified repository state

- The Lovable working tree is clean. Its current commit is `4ad3132f38b65156f395b70cd68398b2722315f4`; local `main` and Lovable's `origin/main` point to that same commit.
- The configured local `origin` is Lovable-managed Git storage, not a direct GitHub remote. The agent cannot inspect or change the project's Git connection settings from here.
- A direct read-only GitHub check confirmed that `0710852673/scmmu` has:
  - `main` at `4ad3132f38b65156f395b70cd68398b2722315f4`.
  - `feat/sccmu-2-assistant-reports-reliability-20261202` at exactly `b78600a19ff7f8d45d971f04eefb9bc40211a1d7`.
- GitHub's comparison reports the feature branch is **88 commits ahead and 0 commits behind** the current Lovable commit. Their merge base is `4ad3132f38b65156f395b70cd68398b2722315f4`, so the feature branch contains the current project history and can advance without discarding existing main-branch work.
- The feature branch is not present in the Lovable-managed local remote. A local fetch/checkout through that remote cannot import it, so no improvised remote replacement or history operation will be used.
- The incoming source diff contains migration files, but importing source does not apply them. The listed changed files do not include attendance/fingerprint or Google Drive paths.

## Supported sync path

1. In the existing Lovable project, open **Project settings → Git** and switch the synced branch from `main` to `feat/sccmu-2-assistant-reports-reliability-20261202`. This is the supported branch-import mechanism; the agent cannot perform that settings change.
2. Keep the existing GitHub connection intact. Do not disconnect/reconnect, merge PR #13, create another repository, force-push, or replace the project from an archive.
3. Let Lovable's Git sync pull the selected branch. If it reports divergence, replacement, or another sync error instead of a clean advancement, stop and report it rather than attempting history repairs.
4. After the platform sync completes, verify read-only that:
   - The project HEAD is exactly `b78600a19ff7f8d45d971f04eefb9bc40211a1d7`.
   - The working tree is clean and the selected branch is the requested feature branch.
   - GitHub `main` remains at `4ad3132f38b65156f395b70cd68398b2722315f4`, preserving the prior state.
   - The synced file set matches the reviewed branch diff without unrelated local edits.

## Explicit boundaries

- No source edits before or as part of the branch switch.
- No SQL, migrations, production data/settings changes, account or role changes, publishing, or deployment.
- Do not apply the migration files included in the branch; report them as source-only changes pending separate authorization and review.
- Leave attendance/fingerprint and Google Drive untouched.
- If the synced-branch picker or branch is unavailable in Project settings → Git, that UI action is the only blocker; do not claim the import completed or substitute a manual Git rewrite.
