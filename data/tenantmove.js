/* Single source of truth for tenantmove benchmark numbers.
 * Swap values here when final D9(b) benchmark numbers land;
 * both DOM bindings ([data-tm]) and canvas/cutover animations read from window.TENANTMOVE_DATA.
 */
window.TENANTMOVE_DATA = {
  meta: {
    engine: "PostgreSQL 17.12",
    runs: 3,
    stat: "medians of 3 runs",
    dbSizeMB: 793.5,
    sharedBuffersMultiple: "3.1×",
    tablesCount: 10,
    statusNote: "Local Go build · plain PostgreSQL 15+ (tested on 17.12) · no proxy"
  },
  scale: {
    totalRows: 3460000,
    totalRowsLabel: "3.46M",
    movedRows: 1160000,
    movedRowsLabel: "1.16M",
    opsPerSec: 5600,
    opsPerSecLabel: "5,600 ops/s",
    syncRateLabel: "587k rows/s",
    initialSyncMs: 1974.6,
    peakLagLabel: "102.6 KB"
  },
  cutover: {
    pauseMs: 415,
    pauseLabel: "415 ms",
    lokadbSwitchMs: 1336,
    lokadbSwitchLabel: "1,336 ms",
    offlineMs: 16400,
    offlineLabel: "16.4 s",
    offlineFactorLabel: "39.6× slower",
    otherP99Ms: 3.02,
    otherP99Label: "3.02 ms",
    lokadbOtherP99Ms: 14.8,
    lokadbOtherP99Label: "14.8 ms",
    failedQueries: 0,
    failedQueriesLabel: "0",
    lokadbFailedQueries: 3938,
    lokadbFailedQueriesLabel: "3,938"
  },
  verify: {
    hashMatchLabel: "Full hash match",
    orphanRows: 0,
    orphanRowsLabel: "0 orphan rows",
    failedQueriesLabel: "0 failed queries",
    hashSpec: "128-bit XOR+SUM multiset hash",
    snapshotIsolation: "REPEATABLE READ"
  },
  tables: [
    { name: "organizations", rows: "1", key: "org_id", phase: "root" },
    { name: "users", rows: "42k", key: "user_id", phase: "fk-1" },
    { name: "accounts", rows: "68k", key: "acct_id", phase: "fk-1" },
    { name: "subscriptions", rows: "54k", key: "sub_id", phase: "fk-2" },
    { name: "invoices", rows: "162k", key: "inv_id", phase: "fk-2" },
    { name: "invoice_lines", rows: "310k", key: "line_id", phase: "fk-3" },
    { name: "payments", rows: "148k", key: "pay_id", phase: "fk-3" },
    { name: "refunds", rows: "19k", key: "ref_id", phase: "fk-3" },
    { name: "ledger_entries", rows: "264k", key: "entry_id", phase: "fk-4" },
    { name: "audit_events", rows: "93k", key: "bigserial", phase: "seq-sync" }
  ]
};
