# <project>

<What it is, in one sentence.>

## Develop

```
nix develop      # dev shell
nix fmt          # format
nix flake check  # run checks
```

## Use this template

1. Replace `<project>` in `README.md`, `CLAUDE.md` and `flake.nix`, and the one-line summary in `README.md` and `CLAUDE.md`.
2. Delete the template note at the top of `CLAUDE.md`.
3. Run `/agents:setup-skills` and choose the issue tracker.
4. Add tools to `packages` in `flake.nix`.
5. Run `nix flake update` to get a new `flake.lock`.
6. Fill in `Conventions` and `Gotchas` in `CLAUDE.md`.
7. If the repo is public, choose a license.
