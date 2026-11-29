// ============================================================
// Logic tests for shared/utils.js — run with:  node tests/utils.test.mjs
// Covers the financial rules: Remaining = Total − Company − Abbu,
// independent advance fields, negative/exceeding advances, etc.
// ============================================================

import assert from "node:assert";
import {
  validateRecord,
  computeRemaining,
  formatINR,
  recordsToCSV,
  sortRecords,
} from "../shared/utils.js";

// --- Remaining calculation ---
assert.equal(computeRemaining(10000, 3000, 2000), 5000);
assert.equal(computeRemaining(5000, 0, 0), 5000);
assert.equal(computeRemaining(5000, 5000, 0), 0);
assert.equal(computeRemaining(5000, 0, 5000), 0);

// --- Valid record: company advance only ---
let r = validateRecord({
  date: "2026-11-28",
  driverName: "Ramesh",
  fromLocation: "Udaipur",
  toLocation: "Jaipur",
  totalAmount: "10000",
  companyAdvance: "4000",
  abbuAdvance: "0",
});
assert.equal(r.valid, true);
assert.equal(r.remaining, 6000);
assert.equal(r.data.companyAdvance, 4000);
assert.equal(r.data.abbuAdvance, 0);

// --- Valid record: Abbu advance only ---
r = validateRecord({
  date: "2026-11-28",
  driverName: "Suresh",
  fromLocation: "A",
  toLocation: "B",
  totalAmount: 8000,
  companyAdvance: 0,
  abbuAdvance: 3000,
});
assert.equal(r.valid, true);
assert.equal(r.remaining, 5000);

// --- Valid record: no advance (blank fields treated as 0) ---
r = validateRecord({
  date: "2026-11-28",
  driverName: "X",
  fromLocation: "A",
  toLocation: "B",
  totalAmount: 5000,
  companyAdvance: "",
  abbuAdvance: "",
});
assert.equal(r.valid, true);
assert.equal(r.data.companyAdvance, 0);
assert.equal(r.data.abbuAdvance, 0);
assert.equal(r.remaining, 5000);

// --- Negative advance rejected ---
r = validateRecord({
  date: "2026-11-28",
  driverName: "X",
  fromLocation: "A",
  toLocation: "B",
  totalAmount: 8000,
  companyAdvance: -100,
  abbuAdvance: 0,
});
assert.equal(r.valid, false);
assert.ok(r.errors.companyAdvance);

// --- Combined advance exceeding total rejected ---
r = validateRecord({
  date: "2026-11-28",
  driverName: "X",
  fromLocation: "A",
  toLocation: "B",
  totalAmount: 5000,
  companyAdvance: 3000,
  abbuAdvance: 3000,
});
assert.equal(r.valid, false);
assert.ok(r.errors.advance);

// --- Missing driver name rejected ---
r = validateRecord({
  date: "2026-11-28",
  driverName: "   ",
  fromLocation: "A",
  toLocation: "B",
  totalAmount: 5000,
  companyAdvance: 0,
  abbuAdvance: 0,
});
assert.equal(r.valid, false);
assert.ok(r.errors.driverName);

// --- Invalid date rejected (30 Feb does not exist) ---
r = validateRecord({
  date: "2026-02-30",
  driverName: "X",
  fromLocation: "A",
  toLocation: "B",
  totalAmount: 5000,
  companyAdvance: 0,
  abbuAdvance: 0,
});
assert.equal(r.valid, false);
assert.ok(r.errors.date);

// --- Zero total rejected ---
r = validateRecord({
  date: "2026-11-28",
  driverName: "X",
  fromLocation: "A",
  toLocation: "B",
  totalAmount: 0,
  companyAdvance: 0,
  abbuAdvance: 0,
});
assert.equal(r.valid, false);
assert.ok(r.errors.totalAmount);

// --- INR formatting (Indian digit grouping) ---
assert.equal(formatINR(100000), "₹1,00,000");
assert.equal(formatINR(5000), "₹5,000");
assert.equal(formatINR(0), "₹0");
assert.equal(formatINR(-5000), "-₹5,000");

// --- CSV export escapes quotes and computes remaining ---
const csv = recordsToCSV([
  {
    date: "2026-11-28",
    driverName: 'Ram "Bhai"',
    fromLocation: "Udaipur",
    toLocation: "Jaipur",
    totalAmount: 10000,
    companyAdvance: 4000,
    abbuAdvance: 0,
  },
]);
assert.ok(csv.includes('"Ram ""Bhai"""'));
assert.ok(csv.split("\n")[1].endsWith(",6000"));

// --- Sorting: latest date first ---
const sorted = sortRecords([
  { date: "2026-11-20", createdAt: "2026-11-20T10:00:00Z" },
  { date: "2026-11-28", createdAt: "2026-11-28T10:00:00Z" },
  { date: "2026-11-25", createdAt: "2026-11-25T10:00:00Z" },
]);
assert.deepEqual(
  sorted.map((x) => x.date),
  ["2026-11-28", "2026-11-25", "2026-11-20"]
);

console.log("All utils tests passed ✅");
