import { execFileSync } from "node:child_process";

try {
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "ignore" });
  console.log("[hooks] enabled .githooks");
} catch {
  console.warn("[hooks] skipped: not running inside a Git worktree");
}
