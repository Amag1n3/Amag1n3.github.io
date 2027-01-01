/* Single source of truth for tenantmove benchmark numbers.
 * Source: tenantmove README.md at 1692288, post-D9(b) sections.
 * LokaDB was not re-run; its values are pre-change measurements.
 */
window.TENANTMOVE_DATA = {
  meta: {
    engine: "PostgreSQL 17.12",
    runs: 3,
    stat: "medians of 3 runs",
    tablesCount: 10,
    statusNote: "Local Go build · plain PostgreSQL 15+ (tested on 17.12) · no proxy"
  },
  scale: {
    movedRows: 1160000,
    movedRowsLabel: "1.16M",
    opsPerSec: 5600,
    opsPerSecLabel: "5,600 ops/s",
    totalMoveLabel: "16,368.2 ms",
    totalMoveRangeLabel: "[16,036.1–16,428.3]"
  },
  cutover: {
    pauseMs: 68.26,
    pauseValueLabel: "68.26",
    pauseLabel: "68.26 ms",
    pauseRangeLabel: "[9.66–196.31]",
    lokadbSwitchMs: 1336.24,
    lokadbSwitchLabel: "1,336 ms",
    offlineMs: 15768.0,
    offlineLabel: "15,768.0 ms",
    offlineRangeLabel: "[15,486.0–15,994.1]",
    otherP99Ms: 2.95,
    otherP99Label: "2.95 ms",
    otherP99RangeLabel: "[2.29–3.71]",
    lokadbOtherP99Ms: 14.83,
    lokadbOtherP99Label: "14.8 ms",
    failedQueries: 0,
    failedQueriesLabel: "0",
    otherFailedQueriesLabel: "0",
    lokadbFailedQueries: 3938,
    lokadbFailedQueriesLabel: "3,938"
  },
  verify: {
    hashMatchLabel: "Full hash passed",
    hashTimeLabel: "13,929.7 ms",
    orphanRows: 0,
    orphanRowsLabel: "0 orphans",
    failedQueriesLabel: "0 failed queries",
    hashSpec: "128-bit XOR+SUM multiset hash",
    snapshotIsolation: "REPEATABLE READ"
  },
  larger: {
    rowsLabel: "3,016,000",
    dbSizeLabel: "2,050.8 MB",
    pauseMs: 78.17,
    pauseLabel: "78.17 ms",
    pauseRangeLabel: "[54.85–94.36]",
    otherP99Label: "6.44 ms",
    failedQueriesLabel: "0 failed queries",
    verifyLabel: "post-release full hash passed, 0 orphans"
  },
  tables: [
    { name: "organizations", key: "org_id", phase: "root" },
    { name: "users", key: "user_id", phase: "fk-1" },
    { name: "accounts", key: "account_id", phase: "fk-1" },
    { name: "subscriptions", key: "sub_id", phase: "fk-2" },
    { name: "invoices", key: "invoice_id", phase: "fk-2" },
    { name: "invoice_lines", key: "line_id", phase: "fk-3" },
    { name: "payments", key: "payment_id", phase: "fk-3" },
    { name: "refunds", key: "refund_id", phase: "fk-3" },
    { name: "ledger_entries", key: "entry_id", phase: "fk-4" },
    { name: "audit_events", key: "event_id (bigserial)", phase: "seq-sync" }
  ]
};
