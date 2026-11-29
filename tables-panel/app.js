// ============================================================
// Tables Panel — iOS 2D Design + 3-step delete (code 8740)
// ============================================================

import {
  initDB,
  subscribeRecords,
  updateRecord,
  deleteRecord,
} from "../shared/db.js";
import {
  formatINR,
  formatDate,
  validateRecord,
  computeRemaining,
  escapeHtml,
  sortRecords,
  recordsToCSV,
  todayISO,
} from "../shared/utils.js";
import { loadIcons } from "../shared/icon-loader.js";

const $ = (id) => document.getElementById(id);

const els = {
  modeBadge: $("modeBadge"),
  demoBanner: $("demoBanner"),
  searchInput: $("searchInput"),
  dateFrom: $("dateFrom"),
  dateTo: $("dateTo"),
  clearFiltersBtn: $("clearFiltersBtn"),
  exportBtn: $("exportBtn"),
  sumCount: $("sumCount"),
  sumTotal: $("sumTotal"),
  sumCompany: $("sumCompany"),
  sumAbbu: $("sumAbbu"),
  sumRemaining: $("sumRemaining"),
  loadingState: $("loadingState"),
  errorState: $("errorState"),
  errorText: $("errorText"),
  retryBtn: $("retryBtn"),
  emptyState: $("emptyState"),
  tableWrap: $("tableWrap"),
  recordsBody: $("recordsBody"),
  editModal: $("editModal"),
  editForm: $("editForm"),
  editSaveBtn: $("editSaveBtn"),
  editRemaining: $("editRemaining"),
  // delete flow
  deleteModal: $("deleteModal"),
  deleteModalTitle: $("deleteModalTitle"),
  deleteConfirmText: $("deleteConfirmText"),
  confirmDeleteBtn: $("confirmDeleteBtn"),
  deleteCodeWrap: $("deleteCodeWrap"),
  deleteCodeInput: $("deleteCodeInput"),
  deleteCodeError: $("deleteCodeError"),
  stepDot1: $("stepDot1"),
  stepDot2: $("stepDot2"),
  stepDot3: $("stepDot3"),
  toast: $("toast"),
};

let allRecords = [];
let editingId = null;
let pendingDeleteId = null;
let deleteStep = 1; // 1 → 2 → 3 (code)
const DELETE_CODE = "8740";
let unsubscribe = null;
let toastTimer = null;
let currentPage = "home";

// ---------- page navigation ----------
function showPage(name) {
  currentPage = name;
  document.querySelectorAll(".page").forEach((p) => (p.hidden = p.id !== `page-${name}`));
  document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("seg-active", b.dataset.page === name));
  history.replaceState(null, "", `#${name}`);
}

// ---------- toast ----------
function showToast(message, type = "success") {
  els.toast.textContent = message;
  els.toast.className = `toast toast-${type}`;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 3500);
}

// ---------- filtering + rendering ----------
function getFilteredRecords() {
  const query = els.searchInput.value.trim().toLowerCase();
  const from = els.dateFrom.value;
  const to = els.dateTo.value;
  return sortRecords(allRecords).filter((r) => {
    if (query && !r.driverName.toLowerCase().includes(query)) return false;
    if (from && r.date < from) return false;
    if (to && r.date > to) return false;
    return true;
  });
}

function render() {
  const records = getFilteredRecords();
  const totals = records.reduce(
    (acc, r) => ({
      total: acc.total + r.totalAmount,
      company: acc.company + r.companyAdvance,
      abbu: acc.abbu + r.abbuAdvance,
    }),
    { total: 0, company: 0, abbu: 0 }
  );
  els.sumCount.textContent = String(records.length);
  els.sumTotal.textContent = formatINR(totals.total);
  els.sumCompany.textContent = formatINR(totals.company);
  els.sumAbbu.textContent = formatINR(totals.abbu);
  els.sumRemaining.textContent = formatINR(totals.total - totals.company - totals.abbu);
  // update settings page stats
  const sCount = document.getElementById("settingsCount");
  if (sCount) sCount.textContent = String(records.length);

  els.loadingState.hidden = true;
  els.errorState.hidden = true;

  if (records.length === 0) {
    els.tableWrap.hidden = true;
    els.emptyState.hidden = false;
    els.emptyState.textContent =
      allRecords.length === 0
        ? "No records yet. Add your first record from the Control Panel."
        : "No records match the current filters.";
    return;
  }
  els.emptyState.hidden = true;
  els.tableWrap.hidden = false;
  els.recordsBody.innerHTML = records
    .map((r, idx) => {
      const remaining = computeRemaining(r.totalAmount, r.companyAdvance, r.abbuAdvance);
      const num = idx + 1;
      return `<tr>
        <td>${num}</td>
        <td>${formatDate(r.date)}</td>
        <td class="driver">${escapeHtml(r.driverName)}</td>
        <td>${escapeHtml(r.driverMobile || "—")}</td>
        <td>${escapeHtml(r.chassisNumber || "—")}</td>
        <td>${escapeHtml(r.fromLocation)}</td>
        <td>${escapeHtml(r.toLocation)}</td>
        <td class="num">${formatINR(r.totalAmount)}</td>
        <td class="num">${formatINR(r.companyAdvance)}</td>
        <td class="num">${formatINR(r.abbuAdvance)}</td>
        <td class="num remaining">${formatINR(remaining)}</td>
        <td class="actions">
          <button type="button" class="btn btn-small btn-secondary" data-action="edit" data-id="${r.id}">Edit</button>
          <button type="button" class="btn btn-small btn-danger-ghost" data-action="delete" data-id="${r.id}">Delete</button>
        </td>
      </tr>`;
    })
    .join("");
}

// ---------- edit modal ----------
function setEditError(fieldId, message) {
  const el = $("err-" + fieldId);
  if (el) el.textContent = message || "";
}
function showEditErrors(errors) {
  setEditError("editDate", errors.date);
  setEditError("editDriverName", errors.driverName);
  setEditError("editDriverMobile", errors.driverMobile);
  setEditError("editFromLocation", errors.fromLocation);
  setEditError("editToLocation", errors.toLocation);
  setEditError("editChassisNumber", errors.chassisNumber);
  setEditError("editTotalAmount", errors.totalAmount);
  setEditError("editCompanyAdvance", errors.companyAdvance);
  setEditError("editAbbuAdvance", errors.abbuAdvance);
  setEditError("editAdvance", errors.advance);
}
function updateEditRemaining() {
  const total = parseFloat($("editTotalAmount").value) || 0;
  const company = parseFloat($("editCompanyAdvance").value) || 0;
  const abbu = parseFloat($("editAbbuAdvance").value) || 0;
  els.editRemaining.textContent = formatINR(computeRemaining(total, company, abbu));
}
function openEditModal(id) {
  const record = allRecords.find((r) => r.id === id);
  if (!record) return;
  editingId = id;
  $("editDate").value = record.date;
  $("editDriverName").value = record.driverName;
  $("editDriverMobile").value = record.driverMobile || "";
  $("editFromLocation").value = record.fromLocation;
  $("editToLocation").value = record.toLocation;
  $("editChassisNumber").value = record.chassisNumber || "";
  $("editTotalAmount").value = record.totalAmount;
  $("editCompanyAdvance").value = record.companyAdvance;
  $("editAbbuAdvance").value = record.abbuAdvance;
  showEditErrors({});
  updateEditRemaining();
  els.editModal.hidden = false;
  document.body.classList.add("modal-open");
}
function closeEditModal() {
  els.editModal.hidden = true;
  document.body.classList.remove("modal-open");
  editingId = null;
}
els.editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!editingId) return;
  const input = {
    date: $("editDate").value,
    driverName: $("editDriverName").value,
    driverMobile: $("editDriverMobile").value,
    fromLocation: $("editFromLocation").value,
    toLocation: $("editToLocation").value,
    chassisNumber: $("editChassisNumber").value,
    totalAmount: $("editTotalAmount").value,
    companyAdvance: $("editCompanyAdvance").value,
    abbuAdvance: $("editAbbuAdvance").value,
  };
  const { valid, errors, data } = validateRecord(input);
  showEditErrors(errors);
  if (!valid) return;
  els.editSaveBtn.disabled = true;
  els.editSaveBtn.textContent = "Saving…";
  try {
    await updateRecord(editingId, data);
    closeEditModal();
    showToast("Record updated ✓");
  } catch (err) {
    console.error(err);
    showToast("Could not update. Check connection.", "error");
  } finally {
    els.editSaveBtn.disabled = false;
    els.editSaveBtn.textContent = "Save Changes";
  }
});

// ---------- delete: 3-step flow ----------
function updateDeleteStepUI() {
  els.stepDot1.classList.toggle("active", deleteStep >= 1);
  els.stepDot2.classList.toggle("active", deleteStep >= 2);
  els.stepDot3.classList.toggle("active", deleteStep >= 3);
  const r = allRecords.find((x) => x.id === pendingDeleteId);
  if (!r) return;

  if (deleteStep === 1) {
    els.deleteModalTitle.textContent = "Delete this record?";
    els.deleteConfirmText.textContent =
      `${r.driverName} • ${formatDate(r.date)} • ${r.fromLocation} → ${r.toLocation} — Are you sure you want to delete?`;
    els.confirmDeleteBtn.textContent = "Continue";
    els.confirmDeleteBtn.className = "btn btn-danger";
    els.deleteCodeWrap.hidden = true;
  } else if (deleteStep === 2) {
    els.deleteModalTitle.textContent = "Are you really sure?";
    els.deleteConfirmText.textContent = "This action cannot be undone. The record will be permanently removed.";
    els.confirmDeleteBtn.textContent = "Yes, Continue";
    els.confirmDeleteBtn.className = "btn btn-danger";
    els.deleteCodeWrap.hidden = true;
  } else {
    els.deleteModalTitle.textContent = "Enter code to confirm";
    els.deleteConfirmText.textContent = `Final step — type ${DELETE_CODE} to permanently delete this record.`;
    els.confirmDeleteBtn.textContent = "Delete Now";
    els.confirmDeleteBtn.className = "btn btn-danger";
    els.deleteCodeWrap.hidden = false;
    els.deleteCodeError.textContent = "";
    els.deleteCodeInput.value = "";
    els.deleteCodeInput.classList.remove("input-error");
    setTimeout(() => els.deleteCodeInput.focus(), 50);
  }
}

function openDeleteFlow(id) {
  const record = allRecords.find((r) => r.id === id);
  if (!record) return;
  pendingDeleteId = id;
  deleteStep = 1;
  updateDeleteStepUI();
  els.deleteModal.hidden = false;
  document.body.classList.add("modal-open");
}

function closeDeleteModal() {
  els.deleteModal.hidden = true;
  document.body.classList.remove("modal-open");
  pendingDeleteId = null;
  deleteStep = 1;
  els.deleteCodeInput.value = "";
  els.deleteCodeError.textContent = "";
  els.deleteCodeInput.classList.remove("input-error");
}

els.confirmDeleteBtn.addEventListener("click", async () => {
  if (!pendingDeleteId) return;

  if (deleteStep < 3) {
    deleteStep += 1;
    updateDeleteStepUI();
    return;
  }

  // Step 3: validate code
  const code = els.deleteCodeInput.value.trim();
  if (code !== DELETE_CODE) {
    els.deleteCodeError.textContent = `Wrong code. Please enter ${DELETE_CODE}.`;
    els.deleteCodeInput.classList.add("input-error");
    els.deleteCodeInput.value = "";
    els.deleteCodeInput.focus();
    return;
  }

  els.confirmDeleteBtn.disabled = true;
  els.confirmDeleteBtn.textContent = "Deleting…";
  try {
    await deleteRecord(pendingDeleteId);
    closeDeleteModal();
    showToast("Record deleted");
  } catch (err) {
    console.error(err);
    showToast("Could not delete. Please try again.", "error");
    els.confirmDeleteBtn.disabled = false;
    els.confirmDeleteBtn.textContent = "Delete Now";
    return;
  }
  els.confirmDeleteBtn.disabled = false;
  els.confirmDeleteBtn.textContent = "Continue";
});

els.deleteCodeInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); els.confirmDeleteBtn.click(); }
});
els.deleteCodeInput.addEventListener("input", () => {
  els.deleteCodeError.textContent = "";
  els.deleteCodeInput.classList.remove("input-error");
});

// ---------- modal close controls ----------
document.querySelectorAll("[data-close-edit]").forEach((btn) => btn.addEventListener("click", closeEditModal));
document.querySelectorAll("[data-close-delete]").forEach((btn) => btn.addEventListener("click", closeDeleteModal));
els.editModal.addEventListener("click", (e) => { if (e.target === els.editModal) closeEditModal(); });
els.deleteModal.addEventListener("click", (e) => { if (e.target === els.deleteModal) closeDeleteModal(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeEditModal(); closeDeleteModal(); }
});

// ---------- table actions ----------
els.recordsBody.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;
  if (btn.dataset.action === "edit") openEditModal(btn.dataset.id);
  if (btn.dataset.action === "delete") openDeleteFlow(btn.dataset.id);
});

// ---------- filters ----------
els.searchInput.addEventListener("input", render);
els.dateFrom.addEventListener("change", render);
els.dateTo.addEventListener("change", render);
els.clearFiltersBtn.addEventListener("click", () => {
  els.searchInput.value = "";
  els.dateFrom.value = "";
  els.dateTo.value = "";
  render();
});

// ---------- CSV export ----------
els.exportBtn.addEventListener("click", () => {
  const records = getFilteredRecords();
  if (records.length === 0) { showToast("Nothing to export.", "error"); return; }
  const blob = new Blob([recordsToCSV(records)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `vehicle-records-${todayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast(`Exported ${records.length} record(s) ✓`);
});

// C-N digits only, max 8 + Mobile 10
$("editChassisNumber")?.addEventListener("input", e=> e.target.value=e.target.value.replace(/\D/g,"").slice(0,8));
$("editDriverMobile")?.addEventListener("input", e=> e.target.value=e.target.value.replace(/\D/g,"").slice(0,10));
// live remaining in edit
["editTotalAmount", "editCompanyAdvance", "editAbbuAdvance"].forEach((id) => {
  $(id).addEventListener("input", updateEditRemaining);
});

// ---------- startup ----------
function subscribe() {
  if (unsubscribe) unsubscribe();
  els.loadingState.hidden = false;
  els.errorState.hidden = true;
  unsubscribe = subscribeRecords(
    (records) => { allRecords = records; render(); },
    (err) => {
      console.error(err);
      els.loadingState.hidden = true;
      els.tableWrap.hidden = true;
      els.emptyState.hidden = true;
      els.errorState.hidden = false;
      els.errorText.textContent = "Could not load records. Check connection and Firestore rules, then retry.";
    }
  );
}
els.retryBtn.addEventListener("click", subscribe);
async function start() {
  await loadIcons();
  const mode = await initDB();
  const sMode = document.getElementById("settingsMode");
  const sProject = document.getElementById("settingsProject");
  if (mode === "firestore") {
    els.modeBadge.textContent = "● Connected";
    els.modeBadge.classList.add("mode-live");
    els.demoBanner.hidden = true;
    if (sMode) { sMode.textContent = "● Connected"; sMode.className = "pill pill-green"; }
  } else {
    els.modeBadge.textContent = "Demo — local only";
    els.demoBanner.hidden = false;
    if (sMode) { sMode.textContent = "Demo"; sMode.className = "pill"; }
  }
  try {
    const cfg = await import("../shared/firebase-config.js");
    if (sProject) sProject.textContent = cfg.firebaseConfig.projectId || "—";
  } catch {}
  // init page from hash
  const hash = location.hash.replace("#", "");
  if (hash === "settings") showPage("settings");
  else showPage("home");
  document.querySelectorAll(".seg-btn").forEach((b) =>
    b.addEventListener("click", () => showPage(b.dataset.page))
  );
  subscribe();
}
start();
