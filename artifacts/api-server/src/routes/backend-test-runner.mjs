// Each test bundle runs in its own Node process, as before, but a hung
// suite cannot hide the results of later suites. Never force a passing exit.
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const backendSuites = [
  "dist/merch.test.cjs",
  "dist/move-submissions.test.cjs",
  "dist/contest-results.test.cjs",
  "dist/creator-cards.test.cjs",
];

export function runBackendSuites(suites = backendSuites, timeoutMs = 180_000) {
  let failed = false;
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  for (const file of suites) {
    console.log("[backend-suite] START " + file);
    // Direct execution of node:test bundles retains their TAP assertions and
    // exit codes, without an extra test-runner child to outlive the timeout.
    const result = spawnSync(process.execPath, [file], {
      env, stdio: "inherit", timeout: timeoutMs, killSignal: "SIGKILL",
    });
    if (result.error || result.status !== 0 || result.signal) {
      failed = true;
      console.error("[backend-suite] FAIL " + file + ": " +
        (result.error?.code ?? result.signal ?? result.status));
    } else {
      console.log("[backend-suite] PASS " + file);
    }
  }
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = runBackendSuites();
}
