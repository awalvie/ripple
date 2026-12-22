{
  description = "Ripple: a simple, private period tracker";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs =
    { self, nixpkgs, ... }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (s: f nixpkgs.legacyPackages.${s});
    in
    {
      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = [
            pkgs.go
            pkgs.nodejs_24
            pkgs.just
          ]
          # The browser tests need Chromium. Linux only.
          ++ pkgs.lib.optionals pkgs.stdenv.hostPlatform.isLinux [ pkgs.chromium ];
          # Keep Go and npm state in the project, not in $HOME.
          shellHook = ''
            export GOPATH="$PWD/.cache/go" GOCACHE="$PWD/.cache/go-build"
            export GOMODCACHE="$PWD/.cache/go/mod" GOTOOLCHAIN=local GOFLAGS=-modcacherw
            export GOTELEMETRY=off
            export npm_config_cache="$PWD/.cache/npm" npm_config_update_notifier=false
          ''
          + pkgs.lib.optionalString pkgs.stdenv.hostPlatform.isLinux ''
            export CHROMIUM_PATH="${pkgs.chromium}/bin/chromium"
          '';
        };
      });

      # The server with the web app inside. `nix run` starts it.
      packages = forAllSystems (
        pkgs:
        let
          web = pkgs.buildNpmPackage {
            pname = "ripple-web";
            version = "0.1.0";
            nodejs = pkgs.nodejs_24;
            src = pkgs.lib.cleanSourceWith {
              src = ./web;
              filter =
                path: _:
                !builtins.elem (baseNameOf path) [
                  "node_modules"
                  "dist"
                ];
            };
            npmDepsHash = "sha256-Djt3Mu05jEM+stYERuQTgikOy4niUo6NPJtdeOQncV8=";
            installPhase = "cp -r dist $out";
          };
          ripple = pkgs.buildGoModule {
            pname = "ripple";
            version = "0.1.0";
            src = pkgs.lib.fileset.toSource {
              root = ./.;
              fileset = pkgs.lib.fileset.unions [
                ./go.mod
                ./cmd
                ./web/embed.go
              ];
            };
            vendorHash = null;
            subPackages = [ "cmd/ripple" ];
            preBuild = "cp -r ${web} web/dist";
            meta.mainProgram = "ripple";
          };
        in
        {
          inherit ripple;
          default = ripple;
        }
      );

      # `nix fmt` formats the whole tree.
      formatter = forAllSystems (pkgs: pkgs.nixfmt-tree);

      # `nix flake check` fails if a file is not formatted. It runs the same formatter as `nix fmt`.
      checks = forAllSystems (pkgs: {
        format =
          pkgs.runCommand "check-format"
            { nativeBuildInputs = [ self.formatter.${pkgs.stdenv.hostPlatform.system} ]; }
            ''
              cp -r ${self} src && chmod -R +w src && cd src
              HOME=$TMPDIR treefmt --ci --tree-root .
              touch $out
            '';
      });
    };
}
