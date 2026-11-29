// ============================================================
// Control Panel — Simple 2D + numbering + mobile edit
// ============================================================

import { initDB, subscribeRecords, addRecord, updateRecord } from "../shared/db.js";
import {
  formatINR,
  formatDate,
  validateRecord,
  computeRemaining,
  escapeHtml,
  sortRecords,
  todayISO,
} from "../shared/utils.js";
import { loadIcons } from "../shared/icon-loader.js";

const $ = (id) => document.getElementById(id);

const form = $("recordForm");
const saveBtn = form ? $("saveBtn") : null;
const remainingValue = $("remainingValue");
const advanceWarning = $("advanceWarning");
const formMessage = $("formMessage");

let allRecords = [];
let currentPage = "records";
let unsubscribe = null;
let editingId = null;

const FIELD_IDS = ["date","driverName","driverMobile","fromLocation","toLocation","chassisNumber","totalAmount","companyAdvance","abbuAdvance"];

// ---------- page nav ----------
function showPage(name) {
  currentPage = name;
  document.querySelectorAll(".page").forEach(p => p.hidden = p.id !== `page-${name}`);
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("tab-active", b.dataset.page === name));
  history.replaceState(null, "", `#${name}`);
}

// ---------- validation helpers ----------
function setFieldError(id, msg) { const el = $("err-"+id); if (el) el.textContent = msg||""; }
function showErrors(errors) {
  FIELD_IDS.forEach(id=> setFieldError(id, errors[id]));
  // also edit fields
  ["editDate","editDriverName","editDriverMobile","editFromLocation","editToLocation","editChassisNumber","editTotalAmount","editCompanyAdvance","editAbbuAdvance"].forEach(id=>{
    const e = $("err-"+id);
    if (e) e.textContent = "";
  });
  if (errors) {
    setFieldError("editDate", errors.date);
    setFieldError("editDriverName", errors.driverName);
    setFieldError("editDriverMobile", errors.driverMobile);
    setFieldError("editFromLocation", errors.fromLocation);
    setFieldError("editToLocation", errors.toLocation);
    setFieldError("editChassisNumber", errors.chassisNumber);
    setFieldError("editTotalAmount", errors.totalAmount);
    setFieldError("editCompanyAdvance", errors.companyAdvance);
    setFieldError("editAbbuAdvance", errors.abbuAdvance);
    setFieldError("editAdvance", errors.advance);
  }
  setFieldError("advance", errors?.advance);
}
function clearErrors(){ showErrors({}); }
function showFormMessage(text, type){ if (!formMessage) return; formMessage.textContent=text; formMessage.className=`form-message form-message-${type}`; formMessage.hidden=false; }
function showToast(msg, type="success"){
  const t=$("toast");
  if(!t) return;
  t.textContent=msg; t.className=`toast toast-${type}`; t.hidden=false;
  setTimeout(()=> t.hidden=true, 3000);
}

// ---------- remaining ----------
function updateRemainingPreview(){
  if (!remainingValue) return;
  const total=parseFloat($("totalAmount")?.value)||0;
  const company=parseFloat($("companyAdvance")?.value)||0;
  const abbu=parseFloat($("abbuAdvance")?.value)||0;
  const rem=computeRemaining(total,company,abbu);
  remainingValue.textContent=formatINR(rem);
  remainingValue.classList.toggle("is-negative", rem<0);
  if (advanceWarning) advanceWarning.hidden=!(total>0 && company+abbu>total);
}
["totalAmount","companyAdvance","abbuAdvance"].forEach(id=>{
  const el=$(id); if(el) el.addEventListener("input", updateRemainingPreview);
});
$("chassisNumber")?.addEventListener("input", e=> e.target.value=e.target.value.replace(/\D/g,"").slice(0,8));
$("driverMobile")?.addEventListener("input", e=> e.target.value=e.target.value.replace(/\D/g,"").slice(0,10));

// ---------- save (create) ----------
if (form) {
  form.addEventListener("submit", async (e)=>{
    e.preventDefault();
    if (formMessage) formMessage.hidden=true;
    const input={
      date:$("date").value,
      driverName:$("driverName").value,
      driverMobile:$("driverMobile").value,
      fromLocation:$("fromLocation").value,
      toLocation:$("toLocation").value,
      chassisNumber:$("chassisNumber").value,
      totalAmount:$("totalAmount").value,
      companyAdvance:$("companyAdvance").value,
      abbuAdvance:$("abbuAdvance").value,
    };
    const {valid, errors, data, remaining}=validateRecord(input);
    showErrors(errors);
    if (!valid){ showFormMessage("Please fix highlighted fields.", "error"); return; }
    const origBtn = saveBtn.innerHTML;
    saveBtn.disabled=true; saveBtn.textContent="Saving…";
    try{
      await addRecord(data);
      showFormMessage(`Saved! Remaining: ${formatINR(remaining)}`, "success");
      form.reset();
      $("date").value=todayISO();
      $("companyAdvance").value="0";
      $("abbuAdvance").value="0";
      clearErrors(); updateRemainingPreview();
    }catch(err){
      console.error(err);
      showFormMessage("Could not save. Check connection.", "error");
    }finally{
      saveBtn.disabled=false;
      saveBtn.innerHTML=origBtn;
      loadIcons();
    }
  });
}

// ---------- records list (only name search) + numbering ----------
function getFiltered(){
  const q = ($("searchInput")?.value||"").trim().toLowerCase();
  return sortRecords(allRecords).filter(r=>{
    if (q && !r.driverName.toLowerCase().includes(q)) return false;
    return true;
  });
}

function renderRecords(){
  const records = getFiltered();
  const listCount=$("listCount"); if(listCount) listCount.textContent=String(records.length);
  const sc=$("settingsCount"); if(sc) sc.textContent=String(records.length);

  const loading=$("loadingState"), errorEl=$("errorState"), emptyEl=$("emptyState"), listEl=$("recordsList");
  if (!listEl) return;
  if (loading) loading.hidden = true;
  if (errorEl) errorEl.hidden = true;
  if (records.length===0){
    listEl.hidden=true;
    if(emptyEl){ emptyEl.hidden=false; emptyEl.textContent = allRecords.length===0 ? "No records yet. Create your first one!" : "No records match filters."; }
    return;
  }
  if(emptyEl) emptyEl.hidden=true;
  listEl.hidden=false;
  listEl.innerHTML = records.map((r, idx)=>{
    const rem=computeRemaining(r.totalAmount, r.companyAdvance, r.abbuAdvance);
    const num = idx+1;
    return `<li class="record-card">
      <h3>Driver Record ${num}</h3>
      <div class="record-tables">
        <table class="details">
          <tbody>
            <tr><th scope="row">Date</th><td>${formatDate(r.date)}</td></tr>
            <tr><th scope="row">Driver Name</th><td>${escapeHtml(r.driverName)}</td></tr>
            <tr><th scope="row">Mobile Number</th><td>${r.driverMobile ? escapeHtml(r.driverMobile) : "—"}</td></tr>
            <tr><th scope="row">C-N (Chassis No.)</th><td>${r.chassisNumber ? escapeHtml(r.chassisNumber) : "—"}</td></tr>
            <tr><th scope="row">From</th><td>${escapeHtml(r.fromLocation)}</td></tr>
            <tr><th scope="row">To</th><td>${escapeHtml(r.toLocation)}</td></tr>
          </tbody>
        </table>
        <table class="amounts">
          <tbody>
            <tr><th scope="row">Total Amount</th><td>${formatINR(r.totalAmount)}</td></tr>
            <tr><th scope="row">Company Advance</th><td>${formatINR(r.companyAdvance)}</td></tr>
            <tr><th scope="row">Abbu Advance</th><td>${formatINR(r.abbuAdvance)}</td></tr>
            <tr class="total"><th scope="row">Remaining</th><td>${formatINR(rem)}</td></tr>
          </tbody>
        </table>
      </div>
      <div style="padding:10px 12px; display:flex; justify-content:flex-end; border-top:1px solid #e5e7eb;">
        <button class="btn btn-secondary" type="button" data-edit="${r.id}" style="font-size:13px; padding:6px 12px;"><span class="ci" data-icon="pencil" data-size="14"></span> Edit</button>
      </div>
    </li>`;
  }).join("");
  loadIcons(listEl);
  // attach edit listeners
  listEl.querySelectorAll("[data-edit]").forEach(btn=>{
    btn.addEventListener("click", ()=> openEdit(btn.dataset.edit));
  });
}

// ---------- edit sheet ----------
function setEditError(id, msg){ const el=$("err-"+id); if(el) el.textContent=msg||""; }

function updateEditRemaining(){
  const t=parseFloat($("editTotalAmount")?.value)||0;
  const c=parseFloat($("editCompanyAdvance")?.value)||0;
  const a=parseFloat($("editAbbuAdvance")?.value)||0;
  const el=$("editRemaining");
  if(el) el.textContent=formatINR(computeRemaining(t,c,a));
}

function openEdit(id){
  const r = allRecords.find(x=>x.id===id);
  if(!r) return;
  editingId=id;
  $("editDate").value=r.date||"";
  $("editDriverName").value=r.driverName||"";
  $("editDriverMobile").value=r.driverMobile||"";
  $("editFromLocation").value=r.fromLocation||"";
  $("editToLocation").value=r.toLocation||"";
  $("editChassisNumber").value=r.chassisNumber||"";
  $("editTotalAmount").value=r.totalAmount||"";
  $("editCompanyAdvance").value=r.companyAdvance||"";
  $("editAbbuAdvance").value=r.abbuAdvance||"";
  updateEditRemaining();
  // clear errors
  ["editDate","editDriverName","editDriverMobile","editFromLocation","editToLocation","editChassisNumber","editTotalAmount","editCompanyAdvance","editAbbuAdvance","editAdvance"].forEach(k=>{ const el=$("err-"+k); if(el) el.textContent=""; });
  $("editSheet").hidden=false;
  document.body.style.overflow="hidden";
  loadIcons($("editSheet"));
}
function closeEdit(){
  $("editSheet").hidden=true;
  document.body.style.overflow="";
  editingId=null;
}
$("editChassisNumber")?.addEventListener("input", e=> e.target.value=e.target.value.replace(/\D/g,"").slice(0,8));
$("editDriverMobile")?.addEventListener("input", e=> e.target.value=e.target.value.replace(/\D/g,"").slice(0,10));
["editTotalAmount","editCompanyAdvance","editAbbuAdvance"].forEach(id=>{
  const el=$(id); if(el) el.addEventListener("input", updateEditRemaining);
});
$("editForm")?.addEventListener("submit", async (e)=>{
  e.preventDefault();
  if(!editingId) return;
  const input={
    date:$("editDate").value,
    driverName:$("editDriverName").value,
    driverMobile:$("editDriverMobile").value,
    fromLocation:$("editFromLocation").value,
    toLocation:$("editToLocation").value,
    chassisNumber:$("editChassisNumber").value,
    totalAmount:$("editTotalAmount").value,
    companyAdvance:$("editCompanyAdvance").value,
    abbuAdvance:$("editAbbuAdvance").value,
  };
  const {valid, errors, data}=validateRecord(input);
  // show errors in edit sheet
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
  if(!valid) return;
  const btn=$("editSaveBtn"); const orig=btn.textContent;
  btn.disabled=true; btn.textContent="Saving…";
  try{
    await updateRecord(editingId, data);
    closeEdit();
    showToast("Record updated ✓");
  }catch(err){
    console.error(err);
    showToast("Could not update. Check connection.", "error");
    alert("Update failed: "+err.message);
  }finally{
    btn.disabled=false; btn.textContent=orig;
  }
});
document.querySelectorAll("[data-close-edit]").forEach(b=> b.addEventListener("click", closeEdit));
$("editSheet")?.addEventListener("click", e=>{ if(e.target===$("editSheet")) closeEdit(); });

// detail sheet disabled
function closeDetail(){ const s=$("detailSheet"); if(s) s.hidden=true; document.body.style.overflow=""; }

// only name search
const searchEl=$("searchInput");
if(searchEl) searchEl.addEventListener("input", renderRecords);

// ---------- PWA ----------
let deferredPrompt=null;
function initPWA(){
  if("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});
  const banner=$("installBanner"), btn=$("installBtn"), dismiss=$("dismissInstall"), iosHint=$("iosHint");
  window.addEventListener("beforeinstallprompt", e=>{ e.preventDefault(); deferredPrompt=e; if(banner) banner.hidden=false; });
  btn?.addEventListener("click", async()=>{ if(!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt=null; if(banner) banner.hidden=true; });
  dismiss?.addEventListener("click", ()=>{ if(banner) banner.hidden=true; });
  window.addEventListener("appinstalled", ()=>{ if(banner) banner.hidden=true; });
  const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone=window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if(isIOS && !isStandalone && iosHint){ setTimeout(()=>{ iosHint.hidden=false; setTimeout(()=> iosHint.hidden=true, 6000); },2000); }
}

// ---------- startup ----------
async function start(){
  initPWA();
  await loadIcons();
  const mode=await initDB();
  const badge=$("modeBadge");
  const sModeText=$("settingsModeText"), sStatus=$("settingsStatus"), sProject=$("settingsProject");
  if(mode==="firestore"){
    badge.textContent="● Connected";
    badge.classList.add("mode-live");
    $("demoBanner").hidden=true;
    if(sModeText) sModeText.textContent="Connected to Firebase";
    if(sStatus){ sStatus.textContent="● Live"; sStatus.className="pill pill-green"; }
  } else {
    badge.textContent="Demo — local";
    $("demoBanner").hidden=false;
    if(sModeText) sModeText.textContent="Demo mode (local)";
    if(sStatus){ sStatus.textContent="Demo"; sStatus.className="pill"; }
  }
  try{
    const cfg=await import("../shared/firebase-config.js");
    if(sProject) sProject.textContent=cfg.firebaseConfig.projectId||"—";
  }catch{}
  if($("date")) $("date").value=todayISO();
  updateRemainingPreview();
  document.querySelectorAll(".tab-btn").forEach(b=> b.addEventListener("click", ()=> showPage(b.dataset.page)));
  const hash=location.hash.replace("#","");
  if(["records","create","settings"].includes(hash)) showPage(hash); else showPage("records");
  if (unsubscribe) unsubscribe();
  unsubscribe=subscribeRecords(
    (records)=>{ allRecords=records; renderRecords(); },
    (err)=>{
      console.error(err);
      const l=$("loadingState"), e=$("errorState");
      if(l) l.hidden=true;
      if(e) e.hidden=false;
      const et=$("errorText"); if(et) et.textContent="Could not load records. Check connection & rules.";
    }
  );
  $("retryBtn")?.addEventListener("click", ()=>{
    if (unsubscribe) unsubscribe();
    start();
  }, { once:true });
}
start();
