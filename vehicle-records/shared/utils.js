// ============================================================
// Shared utilities — used by BOTH panels so that validation,
// financial calculations and formatting are always identical.
// ============================================================

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function computeRemaining(totalAmount, companyAdvance, abbuAdvance) {
  return round2(
    Number(totalAmount || 0) - Number(companyAdvance || 0) - Number(abbuAdvance || 0)
  );
}

export function formatINR(amount) {
  const n = Number(amount) || 0;
  const sign = n < 0 ? "-" : "";
  return (
    sign +
    "₹" +
    Math.abs(n).toLocaleString("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
  );
}

export function parseAmount(raw) {
  if (raw === null || raw === undefined) return NaN;
  const cleaned = String(raw).replace(/[₹,\s]/g, "");
  if (cleaned === "") return NaN;
  return Number(cleaned);
}

function parseAdvance(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === "") return 0;
  return parseAmount(raw);
}

function isValidISODate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

function isValidChassisNumber(v) {
  if (v === "") return true;
  return /^\d{1,8}$/.test(v);
}

function isValidMobile(v) {
  if (v === "") return true; // optional for old records, but new creates require 10
  return /^\d{10}$/.test(v);
}

export function validateRecord(input) {
  const errors = {};
  const data = {
    date: String(input.date || "").trim(),
    driverName: String(input.driverName || "").trim(),
    driverMobile: String(input.driverMobile || "").trim(),
    fromLocation: String(input.fromLocation || "").trim(),
    toLocation: String(input.toLocation || "").trim(),
    chassisNumber: String(input.chassisNumber || "").trim(),
    totalAmount: parseAmount(input.totalAmount),
    companyAdvance: parseAdvance(input.companyAdvance),
    abbuAdvance: parseAdvance(input.abbuAdvance),
  };

  if (!data.date) errors.date = "Date is required.";
  else if (!isValidISODate(data.date)) errors.date = "Please enter a valid date.";

  if (!data.driverName) errors.driverName = "Driver name is required.";

  // Driver mobile: required, 10 digits
  if (!data.driverMobile) errors.driverMobile = "Driver mobile is required (10 digits).";
  else if (!/^\d{10}$/.test(data.driverMobile)) errors.driverMobile = "Enter 10-digit mobile number.";

  if (!data.fromLocation) errors.fromLocation = "From location is required.";
  if (!data.toLocation) errors.toLocation = "To location is required.";

  if (!isValidChassisNumber(data.chassisNumber)) {
    errors.chassisNumber = "C-N must be 1-8 digits only.";
  }

  if (Number.isNaN(data.totalAmount)) errors.totalAmount = "Total amount is required.";
  else if (data.totalAmount <= 0) errors.totalAmount = "Total amount must be greater than ₹0.";

  if (Number.isNaN(data.companyAdvance)) {
    errors.companyAdvance = "Enter valid amount, or 0.";
  } else if (data.companyAdvance < 0) {
    errors.companyAdvance = "Company advance cannot be negative.";
  }

  if (Number.isNaN(data.abbuAdvance)) {
    errors.abbuAdvance = "Enter valid amount, or 0.";
  } else if (data.abbuAdvance < 0) {
    errors.abbuAdvance = "Abbu advance cannot be negative.";
  }

  if (!errors.totalAmount && !errors.companyAdvance && !errors.abbuAdvance) {
    if (data.companyAdvance + data.abbuAdvance > data.totalAmount) {
      errors.advance = "Combined advance (Company + Abbu) cannot exceed total.";
    }
  }

  const valid = Object.keys(errors).length === 0;
  return {
    valid,
    errors,
    data,
    remaining: valid
      ? computeRemaining(data.totalAmount, data.companyAdvance, data.abbuAdvance)
      : null,
  };
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDate(isoDate) {
  if (!isoDate || !isValidISODate(isoDate)) return isoDate || "—";
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

export function sortRecords(records) {
  return [...records].sort((a, b) => {
    if (a.date !== b.date) return String(b.date).localeCompare(String(a.date));
    return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
  });
}

export function recordsToCSV(records) {
  const header = [
    "Date",
    "Driver Name",
    "Driver Mobile",
    "C-N (Chassis No.)",
    "From Location",
    "To Location",
    "Total Amount",
    "Company Advance",
    "Abbu Advance",
    "Remaining Amount",
  ];
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = records.map((r) => [
    r.date,
    r.driverName,
    r.driverMobile || "",
    r.chassisNumber || "",
    r.fromLocation,
    r.toLocation,
    r.totalAmount,
    r.companyAdvance,
    r.abbuAdvance,
    computeRemaining(r.totalAmount, r.companyAdvance, r.abbuAdvance),
  ]);
  return [header, ...rows].map((row) => row.map(esc).join(",")).join("\n");
}
