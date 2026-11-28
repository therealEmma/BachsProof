import { describe, expect, it } from "vitest";
import type { BachsProofCliRun } from "./types.js";
import { exitCodeForResults, scenarioLabel } from "./runner.js";

describe("CLI scenario names", () => {
    it("uses plain-language names for the supported scenarios", () => {
      expect(scenarioLabel("sequential-duplicate-webhook")).toBe("Sequential duplicate webhook");
      expect(scenarioLabel("incomplete-checkout")).toBe("Checkout completed without payment");
      expect(scenarioLabel("failed-payment")).toBe("Failed payment");
    });

    it("returns unsuccessful exit codes for financial FAIL and UNVERIFIED outcomes", () => {
      const run = (outcome: "PASS" | "FAIL" | "UNVERIFIED"): BachsProofCliRun => ({
        name: "Fixture",
        scenario: "sequential-duplicate-webhook",
        result: {
          passed: outcome === "PASS",
          report: { overallOutcome: outcome } as BachsProofCliRun["result"]["report"]
        }
      });

      expect(exitCodeForResults([run("PASS")])).toBe(0);
      expect(exitCodeForResults([run("FAIL")])).toBe(1);
      expect(exitCodeForResults([run("UNVERIFIED")])).toBe(1);
    });
});
