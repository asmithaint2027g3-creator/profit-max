# Profit Pool Discovery — DAG Orchestration Design

## 1. Backward Compatibility

`ProfitPoolWorkflowOrchestrator.js` will preserve:
- `run({ websiteUrl, tenantId, marketEvidence })` — existing 3-agent sequential execution (`A1 -> A2 -> A7`) for full backward compatibility.
- `runDag(input, context)` — new dependency-aware 8-agent DAG execution mode.

---

## 2. DAG Dependency Graph

```mermaid
flowchart TD
    Start(["Input: websiteUrl, geography, objectives, optional docs/marketEvidence, tenantId"]) --> A1["A1: Company Profile Extraction (Root)"]

    A1 -->|"companyProfile"| A3["A3: Market Research & Intelligence"]
    A1 -->|"companyProfile"| A5["A5: Competitive Intelligence"]
    A1 -->|"companyProfile + tenantId"| A6["A6: Demand Signal Analysis"]

    A3 -->|"marketResearchReport (optional if unavailable)"| A4["A4: TAM/SAM/SOM Estimation"]
    A1 -->|"companyProfile"| A4

    A1 -->|"companyProfile"| A2["A2: Market Opportunity Analysis"]
    A3 -.->|"optional research evidence"| A2
    A5 -.->|"optional competitive gaps"| A2
    A6 -.->|"optional demand signals"| A2

    A1 -->|"companyProfile"| A7["A7: ICP Definition"]
    A2 -->|"marketOpportunityReport"| A7
    A6 -.->|"optional customer/demand context"| A7

    A2 -->|"marketOpportunityReport"| A8["A8: Profit Pool Prioritisation (Join)"]
    A4 -.->|"marketSizingReport (optional)"| A8
    A5 -.->|"competitiveReport (optional)"| A8
    A6 -.->|"demandReport (optional)"| A8
    A7 -->|"idealCustomerProfile"| A8

    A8 --> End(["Consolidated ProfitPoolDiscoveryReport"])
```

---

## 3. Execution Stages & Parallelism

1. **Wave 1 (Root):** `A1` executes first. If `A1` fails, downstream agents (`A2`–`A8`) are marked `SKIPPED` and partial failure is returned.
2. **Wave 2 (Parallel Research Branch):** `A3`, `A5`, and `A6` run concurrently via `Promise.allSettled` using `A1`'s `companyProfile` and authenticated `tenantId`.
   - If search provider is unconfigured, `A3` and `A5` complete with explicit `UNAVAILABLE` data-source disclosures rather than failing the entire workflow.
   - If CRM/ads integrations are disconnected, `A6` completes with explicit `DISCONNECTED` source disclosures.
3. **Wave 3 (Parallel Sizing & Opportunity Branch):**
   - `A4` runs once `A1` and `A3` settle. If verified sizing inputs are absent, `A4` returns `null` TAM/SAM/SOM values and `SKIPPED_NO_VERIFIED_INPUTS` / `UNAVAILABLE` sizing status without fabricating numbers.
   - `A2` runs once `A1` and Wave 2 (`A3`, `A5`, `A6`) settle, receiving `companyProfile` plus any verified evidence from `A3`/`A5`/`A6`.
4. **Wave 4 (ICP Definition):** `A7` runs once `A1` and `A2` succeed (preserving `IcpDefinitionAgent` contract), optionally enriched by `A6`/CRM customer entities.
5. **Wave 5 (Join & Final Prioritisation):** `A8` joins `A2`, `A4`, `A5`, `A6`, and `A7`, deduplicates opportunities, scores deterministically, ranks pools, and generates the final consolidated report.

---

## 4. State Machine & Failure Propagation

- **Valid States:** `PENDING`, `RUNNING`, `COMPLETED`, `FAILED`, `SKIPPED`, `SKIPPED_NO_VERIFIED_INPUTS`, `UNAVAILABLE`.
- **Completion Invariant:** An agent is never marked `COMPLETED` if any of its required internal activities failed.
- **Bounded Retries:** Transient LLM or network errors retry up to configured `maxRetries` (default `1`–`2`) with exponential backoff; validation/SSRF/auth errors fail immediately without retry.
