# JodGym Backend Workspace Rules

## Release, Git Worktree & Version Branch Workflow
- **Start Version**: `1.0.0` (Semantic Versioning: `1.0.x` patch fixes, `1.x.0` new features, `x.0.0` breaking API/schema changes).
- **Worktree Development**: Always develop changes in a dedicated Git worktree under `../worktrees/JodGym_BE-v<X.Y.Z>` on branch `release/v<X.Y.Z>`.
- **Rollback-Ready Branches & Tags**:
  1. Bump `"version"` in `package.json` and `/health` response in `src/app.ts`.
  2. Verify `bun run typecheck` and `bun test` pass inside the worktree.
  3. Commit on `release/v<X.Y.Z>`, merge into `main`, create tag `v<X.Y.Z>`, and push `main`, `release/v<X.Y.Z>`, and tag `v<X.Y.Z>` to `origin` so rolling back to any version branch is always 1 command away.
