{
/* Inquiry inbox. Leave empty until the inbox is confirmed; requests then show a polite notice instead of sending. */
const INQ_TO = "";

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const P = window.JA || [], bySlug = Object.fromEntries(P.map(p => [p.slug, p]));
const KEY = "ja-saved";
const store = {
  get(){ try { return JSON.parse(localStorage.getItem(KEY) || "[]").filter(s => bySlug[s]); } catch(e){ return mem; } },
  set(v){ mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch(e){} }
};
let mem = [];

function toast(msg){
  let t = $(".toast"); if (!t){ t = document.createElement("div"); t.className = "toast"; t.setAttribute("role","status"); document.body.append(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 2600);
}

/* old links such as /shop/#plum-suede go to the new product pages */
const legacy = {"plum-suede":"the-viola","python":"the-serpentine","leopard-pony":"the-wild-muse","black-leather":"the-obsidian","bronze-metallic":"the-aurelia","western-bw":"the-monochrome","camel-leopard":"the-savanna","combat":"the-rebel","studded-clog":"the-rivet","taupe-zip":"the-dune","metallic-loafers":"the-duet","silver-pump":"the-argent"};
const goLegacy = () => { const h = location.hash.slice(1); if (legacy[h]) location.replace("/shop/" + legacy[h] + "/"); };
goLegacy(); addEventListener("hashchange", goLegacy);

/* saved pieces */
function paintSaved(){
  const s = store.get();
  $$("[data-saved-count]").forEach(el => { el.textContent = s.length; el.classList.toggle("on", s.length > 0); });
  $$("[data-save]").forEach(b => { const on = s.includes(b.dataset.save); b.setAttribute("aria-pressed", on); const p = bySlug[b.dataset.save]; if (p) b.setAttribute("aria-label", (on ? "Remove " : "Save ") + p.name + (on ? " from saved pieces" : "")); });
  const g = $("#savedgrid");
  if (g){
    const src = $("#grid");
    g.innerHTML = "";
    s.forEach(slug => { const c = src && src.querySelector(`[data-slug="${slug}"]`); if (c){ const k = c.cloneNode(true); k.removeAttribute("id"); k.hidden = false; g.append(k); } });
    $("#savedempty").hidden = s.length > 0;
  }
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-save]"); if (!b) return;
  e.preventDefault();
  const s = store.get(), slug = b.dataset.save, i = s.indexOf(slug);
  if (i < 0){ s.push(slug); toast((bySlug[slug]?.name || "Piece") + " saved"); } else { s.splice(i, 1); toast((bySlug[slug]?.name || "Piece") + " removed from saved pieces"); }
  store.set(s); paintSaved();
});

/* filters */
const grid = $("#grid");
function applyFilter(f, scroll){
  if (!grid) return;
  let n = 0;
  $$("#grid .card").forEach(c => {
    const ok = f === "all" || (f.startsWith("cat:") && c.dataset.cat === f.slice(4)) || (f.startsWith("edit:") && c.dataset.edits.split(" ").includes(f.slice(5)));
    c.hidden = !ok; if (ok) n++;
  });
  $$(".chip").forEach(ch => { const on = ch.dataset.f === f; ch.classList.toggle("on", on); ch.setAttribute("aria-pressed", on); });
  const lab = $$(".chip").find(ch => ch.dataset.f === f)?.textContent || "All pieces";
  $("#count").textContent = f === "all" ? `${n} pieces` : `${n} ${n === 1 ? "piece" : "pieces"} in ${lab}`;
  $("#empty").hidden = n > 0;
  if (scroll) $("#collection").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
}
document.addEventListener("click", e => {
  const c = e.target.closest("[data-f]"); if (c && grid){ applyFilter(c.dataset.f, false); return; }
  const g = e.target.closest("[data-go]"); if (g && grid){ e.preventDefault(); applyFilter(g.dataset.go, true); }
});

/* views on the collection page */
function route(){
  if (!grid) return;
  const h = location.hash.slice(1);
  $("#saved").hidden = h !== "saved";
  $("#thanks").hidden = h !== "thanks";
  if (h === "saved" || h === "thanks") { (h === "saved" ? $("#saved") : $("#thanks")).scrollIntoView(); }
}
if (grid){
  const c = new URLSearchParams(location.search).get("c");
  applyFilter(c && $$(".chip").some(ch => ch.dataset.f === "cat:" + c) ? "cat:" + c : "all", false);
  addEventListener("hashchange", route); route();
}
paintSaved();

/* size list */
const sz = $("#f-size");
if (sz) for (let v = 5; v <= 14; v += .5) sz.insertAdjacentHTML("beforeend", `<option>US ${v}</option>`);

/* inquiry and appointment requests */
const dlg = $("#inq"), form = $("#inqform");
if (INQ_TO && form) form.action = "https://formsubmit.co/" + INQ_TO;
const kinds = {piece:["Private inquiry","Inquiry"], viewing:["Private viewing","Private viewing request"], appointment:["Private appointment","Appointment request"]};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-inq]"); if (!b) return;
  if (!INQ_TO){ toast("Private requests open shortly. Please check back soon."); return; }
  const k = kinds[b.dataset.inq] || kinds.piece, p = window.JP;
  $("#inqkind").textContent = k[0];
  $("#inqh").textContent = p ? p.name : "The Private Collection";
  $("#inqsub").textContent = p ? p.sub : "Tell us what you are looking for and we will reply personally.";
  $("#f-piece").value = p ? `${p.name} (${p.sub})` : "General";
  $("#f-kind").value = k[1];
  $("#f-subject").value = `${k[1]}: ${p ? p.name : "Private Collection"}`;
  $("#inqerr").hidden = true;
  try { dlg.showModal(); } catch(err){ dlg.setAttribute("open", ""); }
  setTimeout(() => $("#f-name").focus(), 40);
});
$$("[data-close]").forEach(b => b.addEventListener("click", () => dlg.close()));
dlg?.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
form?.addEventListener("submit", e => {
  const name = $("#f-name"), mail = $("#f-email"), err = $("#inqerr");
  const bad = [];
  name.setAttribute("aria-invalid", !name.value.trim()); if (!name.value.trim()) bad.push("your name");
  const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim());
  mail.setAttribute("aria-invalid", !okMail); if (!okMail) bad.push("a valid email");
  if (bad.length || !INQ_TO){ e.preventDefault(); err.textContent = bad.length ? "Please add " + bad.join(" and ") + "." : "Requests are not open yet."; err.hidden = false; (bad.length ? (okMail ? name : (name.value.trim() ? mail : name)) : name).focus(); return; }
  const s = $("#inqsend"); if (s.disabled){ e.preventDefault(); return; }
  s.disabled = true; s.textContent = "Sending";
});

/* product gallery viewer */
const gal = $("#gal"), lb = $("#lb");
if (gal && lb){
  const shots = JSON.parse(gal.dataset.shots); let i = 0;
  const paint = () => { $("#lbimg").src = shots[i][0]; $("#lbimg").alt = shots[i][2]; $("#lbcap").textContent = `${i + 1} of ${shots.length}, ${shots[i][1]}`; };
  gal.addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (!b) return; i = +b.dataset.k; paint(); try { lb.showModal(); } catch(err){ lb.setAttribute("open", ""); } });
  $("#lbx").onclick = () => lb.close();
  $("#lbp").onclick = () => { i = (i + shots.length - 1) % shots.length; paint(); };
  $("#lbn").onclick = () => { i = (i + 1) % shots.length; paint(); };
  lb.addEventListener("click", e => { if (e.target === lb || e.target.classList.contains("stage")) lb.close(); });
  lb.addEventListener("keydown", e => { if (e.key === "ArrowLeft") $("#lbp").click(); if (e.key === "ArrowRight") $("#lbn").click(); });
  let x = null;
  lb.addEventListener("touchstart", e => x = e.touches[0].clientX, {passive: true});
  lb.addEventListener("touchend", e => { if (x === null) return; const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 50) (d < 0 ? $("#lbn") : $("#lbp")).click(); x = null; });
}
}
