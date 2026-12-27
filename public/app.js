const app = document.getElementById("app");
let currentUser = null;
let currentView = location.hash.replace("#","") || "dashboard";
let mapInstance = null;
const $ = (s, root=document) => root.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate = d => d ? new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "—";
const iconFor = type => ({Plastic:"🧴",Sewage:"🚱","Chemical waste":"⚠️","Oil spill":"🛢️","Algal bloom":"🟢","Dead fish":"🐟",Other:"💧"}[type] || "💧");
async function api(url, options={}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
function jsonOptions(method, body){return {method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)};}
function notify(message, type="success"){const old=$("#toast");if(old)old.remove();const el=document.createElement("div");el.id="toast";el.className=`alert ${type}`;el.textContent=message;el.style.cssText="position:fixed;right:22px;top:88px;z-index:1000;max-width:360px;box-shadow:0 8px 25px #1233";document.body.appendChild(el);setTimeout(()=>el.remove(),3600);}
function go(view){currentView=view;location.hash=view;render();}
function logout(){api("/api/auth/logout",{method:"POST"}).then(()=>{currentUser=null;go("login");});}
function authScreen(mode="login"){
 const register=mode==="register";
 app.innerHTML=`<div class="auth-wrap"><section class="auth-art"><div class="brand"><span class="brand-mark">◉</span>BlueWatch</div><div><div class="eyebrow" style="color:#a9e7dc">COMMUNITY WATER INTELLIGENCE</div><h1>Healthy water begins with people who care.</h1><p>Observe your local freshwater bodies, report pollution with evidence and help your community build a clearer picture of water health.</p></div><div style="font-size:12px;color:#b9dce1">A citizen-powered freshwater monitoring initiative.</div></section><section class="auth-card-wrap"><div class="auth-card"><div class="brand" style="color:#126f83;margin-bottom:35px"><span class="brand-mark" style="background:#e3f4f1">◉</span>BlueWatch</div><h2>${register?"Create your account":"Welcome back"}</h2><p class="muted">${register?"Join your community and help protect freshwater.":"Sign in to continue monitoring your local water bodies."}</p><form id="auth-form">${register?`<div class="field"><label>FULL NAME</label><input name="name" required minlength="2" placeholder="Your full name"></div>`:""}<div class="field"><label>EMAIL ADDRESS</label><input type="email" name="email" required placeholder="you@example.com"></div><div class="field"><label>PASSWORD</label><input type="password" name="password" required minlength="8" placeholder="At least 8 characters"></div>${register?`<div class="field"><label>YOUR LOCATION <span class="muted">(optional)</span></label><input name="location" placeholder="City, State"></div>`:""}<div id="auth-error"></div><button class="btn" style="width:100%;padding:14px">${register?"Create account":"Sign in"}</button></form><p class="muted" style="font-size:13px;margin-top:22px">${register?"Already have an account?":"New to BlueWatch?"} <a href="#${register?"login":"register"}" style="color:#117e8a;font-weight:800">${register?"Sign in":"Create an account"}</a></p>${!register?`<div class="footer-note" style="background:#f2f8f8;padding:12px;border-radius:9px"><b>Demo administrator</b><br>admin@freshwater.local<br>Password: Admin@12345</div>`:""}</div></section></div>`;
 $("#auth-form").addEventListener("submit",async e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.target));try{const data=await api(register?"/api/auth/register":"/api/auth/login",jsonOptions("POST",body));currentUser=data.user;go("dashboard");}catch(err){$("#auth-error").innerHTML=`<div class="alert error">${esc(err.message)}</div>`;}});
}
const nav=[["dashboard","⌂","Overview"],["map","⌖","Water body map"],["report","＋","Submit a report"],["community","▤","Community reports"],["profile","◉","My profile"]];
function shell(content,title=({
  dashboard:"Overview",
  map:"Water body map",
  report:"Submit a report",
  community:"Community reports",
  profile:"My profile",
  admin:"Admin panel"
}[currentView] || "Report details")){
 app.innerHTML=`<div class="app-shell"><aside class="sidebar" id="sidebar"><div class="brand"><span class="brand-mark">◉</span>BlueWatch</div><div class="nav-label">MONITORING</div>${nav.map(([v,i,t])=>`<button class="nav-link ${currentView===v?"active":""}" data-view="${v}"><span class="nav-icon">${i}</span>${t}</button>`).join("")}${currentUser.role==="admin"?`<div class="nav-label" style="margin-top:12px">MANAGEMENT</div><button class="nav-link ${currentView==="admin"?"active":""}" data-view="admin"><span class="nav-icon">▦</span>Admin panel</button>`:""}<div class="sidebar-bottom"><div class="nav-label">ACCOUNT</div><button class="nav-link" id="logout"><span class="nav-icon">↪</span>Sign out</button><div style="padding:12px;color:#789aa8;font-size:10px;line-height:1.6">BLUEWATCH COMMUNITY PLATFORM<br>Freshwater awareness initiative</div></div></aside><main class="main"><header class="topbar"><div style="display:flex;align-items:center;gap:13px"><button class="btn ghost mobile-menu" id="menu">☰</button><span class="topbar-title">${title}</span></div><div class="user-chip"><div class="avatar">${esc(currentUser.name.charAt(0).toUpperCase())}</div><div><div class="user-name" style="font-weight:800">${esc(currentUser.name)}</div><div class="muted" style="font-size:10px;text-transform:capitalize">${esc(currentUser.role)}</div></div></div></header><section class="content">${content}</section></main></div>`;
 document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
 $("#logout").onclick=logout;$("#menu").onclick=()=>$("#sidebar").classList.toggle("open");
}
function heading(kicker,title,desc,button=""){return `<div class="page-heading"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${desc}</p></div>${button}</div>`;}
function stat(label,value,icon,note){return `<div class="stat"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></div>`;}
function reportRow(r){return `<div class="report-row"><div class="report-thumb">${iconFor(r.pollutionType)}</div><div style="min-width:0"><h4>${esc(r.pollutionType)} · ${esc(r.waterBodyName)}</h4><p>${esc(r.description.slice(0,100))}${r.description.length>100?"…":""}</p><p>${esc(r.userName)} · ${fmtDate(r.createdAt)}</p></div><div class="right"><span class="badge ${esc(r.status)}">${esc(r.status)}</span><div style="margin-top:8px"><button class="btn ghost small" data-detail="${esc(r.id)}">View</button></div></div></div>`;}
function bindDetails(){document.querySelectorAll("[data-detail]").forEach(b=>b.onclick=()=>go("detail-"+b.dataset.detail));}
async function dashboard(){
 const [s,reports,bodies]=await Promise.all([api("/api/summary"),api("/api/reports"),api("/api/water-bodies")]);
 shell(`${heading("COMMUNITY OVERVIEW","Freshwater health at a glance","A shared view of reported observations and monitored freshwater locations.",`<button class="btn" id="quick-report">＋ Submit observation</button>`)}<div class="grid stats">${stat("Community members",s.users,"♙","Registered citizen contributors")}${stat("Pollution reports",s.reports,"▤","Community observations submitted")}${stat("Water bodies",s.waterBodies,"◉","Locations in the monitoring directory")}${stat("Verified incidents",s.verified,"✓","Reviewed by platform administrator")}</div><div class="grid two-col"><div><div class="panel"><div class="panel-head"><div><h3>Recent community reports</h3><div class="panel-sub">Latest observations submitted by citizens</div></div><button class="btn ghost small" id="all-reports">View all</button></div><div class="report-list">${reports.length?reports.slice(0,5).map(reportRow).join(""):`<div class="empty">No reports yet. Be the first to share an observation.</div>`}</div></div><div class="panel"><div class="panel-head"><div><h3>Monitored freshwater bodies</h3><div class="panel-sub">Sample locations around Bengaluru, Karnataka</div></div><button class="btn ghost small" id="open-map">Explore map</button></div><div class="report-list">${bodies.slice(0,4).map(w=>`<div class="report-row"><div class="report-thumb">🌊</div><div><h4>${esc(w.name)}</h4><p>${esc(w.type)} · ${esc(w.city)}, ${esc(w.state)}</p></div><span class="badge">Listed</span></div>`).join("")}</div></div></div><div><div class="panel"><div class="panel-head"><div><h3>How community monitoring works</h3><div class="panel-sub">Small observations can support early awareness</div></div></div><div class="report-list"><div class="report-row"><div class="report-thumb">📍</div><div><h4>Choose a water body</h4><p>Find a listed river, lake or pond on the community map.</p></div></div><div class="report-row"><div class="report-thumb">📷</div><div><h4>Record what you observe</h4><p>Describe visible conditions and attach a supporting image.</p></div></div><div class="report-row"><div class="report-thumb">✓</div><div><h4>Community review</h4><p>Other members can comment; an administrator reviews report status.</p></div></div></div></div><div class="panel"><h3>Responsible reporting</h3><p class="muted" style="font-size:13px;line-height:1.7">Reports are community observations, not laboratory water-quality results. Avoid touching unknown substances or entering unsafe areas. Share only information you can reasonably observe.</p></div></div></div><p class="footer-note">Location examples are included to demonstrate the platform workflow. Report status indicates administrative review, not official environmental certification.</p>`);
 $("#quick-report").onclick=()=>go("report");$("#all-reports").onclick=()=>go("community");$("#open-map").onclick=()=>go("map");bindDetails();
}


async function mapPage() {
  const [bodies, reports] = await Promise.all([
    api("/api/water-bodies"),
    api("/api/reports")
  ]);

  shell(
    `${heading(
      "LOCATION EXPLORER",
      "Water body map",
      "Explore freshwater locations and community observations."
    )}
    <div class="grid map-layout">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3>Freshwater locations</h3>
            <div class="panel-sub">Select a marker to see location details</div>
          </div>
        </div>

        <div id="map" style="height:480px;width:100%;border-radius:12px;"></div>

        <div class="map-key" style="margin-top:14px">
          <span><i class="dot" style="background:#159b83"></i>Water body</span>
          <span><i class="dot" style="background:#d85b5b"></i>High / critical report</span>
          <span><i class="dot" style="background:#e79b36"></i>Other report</span>
        </div>
      </div>

      <div>
        <div class="panel">
          <h3>Listed water bodies</h3>
          <div class="panel-sub">Choose a location to focus the map</div>

          <div class="report-list" style="margin-top:12px">
            ${bodies.map(w => `
              <button class="nav-link"
                style="color:var(--ink);border:1px solid var(--line);margin:5px 0"
                data-focus="${esc(w.id)}">

                <span>🌊</span>

                <span style="text-align:left">
                  <b>${esc(w.name)}</b>
                  <small style="display:block;color:var(--muted)">
                    ${esc(w.type)} · ${esc(w.city)}
                  </small>
                </span>
              </button>
            `).join("")}
          </div>
        </div>

        <div class="panel">
          <h3>Map data note</h3>
          <p class="muted" style="font-size:12px;line-height:1.6">
            Map pins use stored coordinates. Base map tiles require internet.
            Report pins represent community observations, not laboratory results.
          </p>
        </div>
      </div>
    </div>`
  );

  if (!window.L) {
    $("#map").innerHTML =
      "Map library could not load. Check your internet connection.";
    return;
  }

  if (mapInstance) {
    mapInstance.remove();
    mapInstance = null;
  }

  // Open the map focused on Bengaluru
  mapInstance = L.map("map").setView(
    [12.9716, 77.5946],
    12
  );

  // OpenStreetMap background
  L.tileLayer(
    "https://tile.openstreetmap.de/{z}/{x}/{y}.png",
    {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }
  ).addTo(mapInstance);

  const markers = {};

  // Add freshwater body markers
  bodies.forEach(w => {
    const lat = Number(w.latitude);
    const lng = Number(w.longitude);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 || lat > 90 ||
      lng < -180 || lng > 180
    ) {
      return;
    }

    const marker = L.marker([lat, lng]).addTo(mapInstance);

    marker.bindPopup(`
      <div style="min-width:170px">
        <b>${esc(w.name)}</b><br>
        ${esc(w.type)} · ${esc(w.city)}<br>
        <small>${reports.filter(
          r => String(r.waterBodyId) === String(w.id)
        ).length} community report(s)</small>
      </div>
    `);

    markers[String(w.id)] = marker;
  });

  // Add community pollution report markers
  reports.forEach(r => {
    const lat = Number(r.latitude);
    const lng = Number(r.longitude);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 || lat > 90 ||
      lng < -180 || lng > 180
    ) {
      return;
    }

    const isSerious = ["High", "Critical"].includes(r.severity);

    const reportMarker = L.circleMarker([lat, lng], {
      radius: 8,
      color: isSerious ? "#d85b5b" : "#e79b36",
      fillColor: isSerious ? "#d85b5b" : "#e79b36",
      fillOpacity: 0.85,
      weight: 2
    }).addTo(mapInstance);

    reportMarker.bindPopup(`
      <b>${esc(r.pollutionType)}</b><br>
      ${esc(r.waterBodyName)}<br>
      Severity: ${esc(r.severity)}<br>
      Status: ${esc(r.status)}
    `);
  });

  // Click a water body in the list to zoom to it
  document.querySelectorAll("[data-focus]").forEach(button => {
    button.addEventListener("click", () => {
      const marker = markers[String(button.dataset.focus)];

      if (marker) {
        mapInstance.setView(
          marker.getLatLng(),
          15,
          { animate: true }
        );

        marker.openPopup();
      } else {
        notify("Coordinates are not available for this water body.", "error");
      }
    });
  });

  // Ensure the map renders at the correct size
  setTimeout(() => {
    if (mapInstance) {
      mapInstance.invalidateSize();
    }
  }, 300);
}


async function reportPage(){

 const bodies=await api("/api/water-bodies");
 shell(`${heading("CITIZEN OBSERVATION","Submit a pollution report","Share what you observed. Clear descriptions and safe evidence help the community understand local conditions.")}<div class="form-card" style="padding:25px;max-width:900px"><form id="report-form" enctype="multipart/form-data"><div class="form-grid"><div class="field"><label>FRESHWATER BODY *</label><select name="waterBodyId" required><option value="">Select a location</option>${bodies.map(w=>`<option value="${w.id}">${esc(w.name)} — ${esc(w.city)}</option>`).join("")}</select></div><div class="field"><label>DATE OBSERVED *</label><input type="date" name="observedAt" required value="${new Date().toISOString().slice(0,10)}"></div><div class="field"><label>POLLUTION CATEGORY *</label><select name="pollutionType" required><option value="">Choose category</option>${["Plastic","Sewage","Chemical waste","Oil spill","Algal bloom","Dead fish","Other"].map(x=>`<option>${x}</option>`).join("")}</select></div><div class="field"><label>OBSERVED SEVERITY *</label><select name="severity" required><option value="">Choose severity</option><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select><span class="hint">Use your best visual judgement; this is not a laboratory assessment.</span></div><div class="field"><label>LATITUDE <span class="muted">(optional)</span></label><input type="number" step="any" name="latitude" placeholder="Uses water body coordinates if blank"></div><div class="field"><label>LONGITUDE <span class="muted">(optional)</span></label><input type="number" step="any" name="longitude" placeholder="Uses water body coordinates if blank"></div><div class="field full"><label>OBSERVATION DETAILS *</label><textarea name="description" minlength="15" maxlength="2000" required placeholder="Describe what you observed, the approximate area and any visible signs (minimum 15 characters)."></textarea></div><div class="field full"><label>PHOTO EVIDENCE <span class="muted">(optional, JPG/PNG/WEBP, max 5 MB)</span></label><input type="file" name="evidence" accept="image/jpeg,image/png,image/webp"><span class="hint">Do not put yourself at risk to collect evidence. Do not upload images of people without permission.</span></div></div><div id="report-error"></div><div class="form-actions"><button class="btn">Submit report for review</button><button type="reset" class="btn ghost">Clear form</button></div></form></div><p class="footer-note">Submitting a report records a community observation. It does not automatically notify authorities or establish that water is unsafe.</p>`);
 $("#report-form").onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);try{await api("/api/reports",{method:"POST",body:fd});notify("Your observation was submitted for review.");go("community");}catch(err){$("#report-error").innerHTML=`<div class="alert error">${esc(err.message)}</div>`;}};
}
async function communityPage(){
 const [reports,bodies]=await Promise.all([api("/api/reports"),api("/api/water-bodies")]);
 shell(`${heading("COMMUNITY ACTIVITY","Community reports","Browse observations submitted by citizens. Use filters to narrow the list.")}<div class="filters"><input id="search-report" placeholder="Search location or description"><select id="filter-status"><option value="">All review statuses</option><option>Pending</option><option>Verified</option><option>Rejected</option></select><select id="filter-type"><option value="">All pollution categories</option>${["Plastic","Sewage","Chemical waste","Oil spill","Algal bloom","Dead fish","Other"].map(x=>`<option>${x}</option>`).join("")}</select><select id="filter-body"><option value="">All water bodies</option>${bodies.map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join("")}</select></div><div class="grid report-grid" id="report-cards"></div>`);
 function draw(){const q=$("#search-report").value.toLowerCase(),st=$("#filter-status").value,tp=$("#filter-type").value,wb=$("#filter-body").value;const list=reports.filter(r=>(!st||r.status===st)&&(!tp||r.pollutionType===tp)&&(!wb||r.waterBodyId===wb)&&(`${r.waterBodyName} ${r.description} ${r.userName}`.toLowerCase().includes(q)));$("#report-cards").innerHTML=list.length?list.map(r=>`<article class="report-card"><div class="report-image">${r.evidence?`<img src="${esc(r.evidence)}" alt="Evidence uploaded for ${esc(r.pollutionType)}">`:iconFor(r.pollutionType)}</div><div class="report-body"><div class="report-meta"><span>${esc(r.waterBodyName)}</span><span class="badge ${esc(r.status)}">${esc(r.status)}</span></div><h3>${esc(r.pollutionType)} observation</h3><p>${esc(r.description.slice(0,145))}${r.description.length>145?"…":""}</p><div class="report-meta"><span>${esc(r.userName)} · ${fmtDate(r.createdAt)}</span><span class="badge ${esc(r.severity)}">${esc(r.severity)}</span></div><button class="btn secondary small" style="margin-top:14px" data-detail="${esc(r.id)}">View report details →</button></div></article>`).join(""):`<div class="panel empty" style="grid-column:1/-1">No reports match these filters.</div>`;bindDetails();}
 ["search-report","filter-status","filter-type","filter-body"].forEach(id=>$("#"+id).addEventListener("input",draw));draw();
}
async function detailPage(id){
 const data=await api(`/api/reports/${encodeURIComponent(id)}`),r=data;
 shell(`${heading("OBSERVATION RECORD","Report details",`${r.waterBodyName} · Submitted ${fmtDate(r.createdAt)}`,`<button class="btn ghost" id="back-community">← Back to reports</button>`)}<div class="grid detail-layout"><div><div class="panel">${r.evidence?`<img class="detail-photo" src="${esc(r.evidence)}" alt="Report evidence">`:`<div class="report-image" style="height:180px;border-radius:12px">${iconFor(r.pollutionType)}</div>`}<div style="display:flex;gap:8px;flex-wrap:wrap;margin:18px 0"><span class="badge ${esc(r.status)}">${esc(r.status)}</span><span class="badge ${esc(r.severity)}">${esc(r.severity)} severity (reported)</span><span class="badge">${esc(r.pollutionType)}</span></div><h2 style="font:800 22px Manrope">${esc(r.waterBodyName)}</h2><p style="line-height:1.8;color:var(--muted)">${esc(r.description)}</p><div class="grid" style="grid-template-columns:1fr 1fr;margin-top:20px"><div><div class="eyebrow">Reported by</div><b>${esc(r.userName)}</b></div><div><div class="eyebrow">Observed on</div><b>${fmtDate(r.observedAt)}</b></div><div><div class="eyebrow">Coordinates</div><b>${Number(r.latitude).toFixed(5)}, ${Number(r.longitude).toFixed(5)}</b></div><div><div class="eyebrow">Report ID</div><b>${esc(r.id)}</b></div></div>${r.verificationNote?`<div class="alert success" style="margin-top:18px"><b>Administrator note:</b> ${esc(r.verificationNote)}</div>`:""}</div><div class="panel"><h3>Community discussion</h3><div class="panel-sub">Add a constructive comment or additional context</div><div id="comments">${r.comments.length?r.comments.map(c=>`<div class="comment"><strong>${esc(c.userName)}</strong><p>${esc(c.message)}</p><small>${fmtDate(c.createdAt)}</small></div>`).join(""):`<div class="empty">No comments yet.</div>`}</div><form id="comment-form" style="margin-top:16px"><div class="field"><textarea name="message" required maxlength="500" placeholder="Share a helpful comment…"></textarea></div><button class="btn small">Post comment</button></form></div></div>`);
 $("#back-community").onclick=()=>go("community");
 $("#comment-form").onsubmit=async e=>{e.preventDefault();try{await api(`/api/reports/${encodeURIComponent(id)}/comments`,jsonOptions("POST",{message:new FormData(e.target).get("message")}));notify("Comment added.");detailPage(id);}catch(err){notify(err.message,"error");}};
}
async function profilePage(){
 const d=await api("/api/profile");
 shell(`${heading("YOUR ACCOUNT","My profile","Manage your community profile and review the observations you have submitted.")}<div class="grid two-col"><div class="panel"><div class="profile-head"><div class="profile-avatar">${esc(d.user.name.charAt(0).toUpperCase())}</div><div><h2 style="font:800 22px Manrope;margin:0">${esc(d.user.name)}</h2><p class="muted" style="margin:5px 0">${esc(d.user.email)}</p><span class="badge">${esc(d.user.role)}</span></div></div><hr style="border:0;border-top:1px solid var(--line);margin:22px 0"><form id="profile-form"><div class="field"><label>DISPLAY NAME</label><input name="name" value="${esc(d.user.name)}" required minlength="2"></div><div class="field"><label>LOCATION</label><input name="location" value="${esc(d.user.location||"")}" placeholder="City, State"></div><button class="btn">Save profile</button></form></div><div class="panel"><h3>Contribution summary</h3><div class="stat-value">${d.reports.length}</div><div class="stat-note">Reports submitted by this account</div><div class="report-list" style="margin-top:20px"><div class="report-row"><div class="report-thumb">📅</div><div><h4>Member since</h4><p>${fmtDate(d.user.createdAt)}</p></div></div><div class="report-row"><div class="report-thumb">✉</div><div><h4>Account email</h4><p>${esc(d.user.email)}</p></div></div></div></div></div><div class="panel"><div class="panel-head"><h3>My submitted reports</h3><button class="btn secondary small" id="new-report">＋ New report</button></div><div class="report-list">${d.reports.length?d.reports.map(r=>reportRow(r)+`<div style="text-align:right;margin-top:-7px"><button class="btn danger small" data-delete="${esc(r.id)}">Delete my report</button></div>`).join(""):`<div class="empty">You have not submitted any reports yet.</div>`}</div></div>`);
 $("#profile-form").onsubmit=async e=>{e.preventDefault();try{const data=await api("/api/profile",jsonOptions("PUT",Object.fromEntries(new FormData(e.target))));currentUser=data.user;notify("Profile updated.");profilePage();}catch(err){notify(err.message,"error");}};
 $("#new-report").onclick=()=>go("report");bindDetails();
 document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{if(confirm("Delete this report and its comments?"))try{await api(`/api/reports/${b.dataset.delete}`,{method:"DELETE"});notify("Report deleted.");profilePage();}catch(err){notify(err.message,"error");}});
}
async function adminPage(){
 const [a,reports,users,bodies]=await Promise.all([api("/api/admin/analytics"),api("/api/reports"),api("/api/admin/users"),api("/api/water-bodies")]);
 const bars=(obj)=>Object.entries(obj).length?Object.entries(obj).map(([k,v])=>`<div class="bar-line"><span>${esc(k)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(3,v/Math.max(...Object.values(obj))*100)}%"></div></div><b>${v}</b></div>`).join(""):`<div class="empty">No data available.</div>`;
 shell(`${heading("PLATFORM MANAGEMENT","Admin panel","Review community submissions, manage freshwater locations and monitor platform activity.")}<div class="grid stats">${stat("Community users",a.users,"♙","Registered citizen accounts")}${stat("Total reports",a.reports,"▤","All submitted observations")}${stat("Pending review",a.pending,"◷","Awaiting administrator action")}${stat("Verified reports",a.verified,"✓","Marked verified by admin")}</div><div class="grid two-col"><div class="panel"><div class="panel-head"><div><h3>Report moderation</h3><div class="panel-sub">Review each submission and update its status</div></div></div><div class="table-wrap"><table><thead><tr><th>Observation</th><th>Citizen</th><th>Status</th><th>Action</th></tr></thead><tbody>${reports.length?reports.map(r=>`<tr><td><b>${esc(r.pollutionType)}</b><br><span class="muted">${esc(r.waterBodyName)}</span></td><td>${esc(r.userName)}</td><td><span class="badge ${esc(r.status)}">${esc(r.status)}</span></td><td><button class="btn secondary small" data-review="${esc(r.id)}">Review</button></td></tr>`).join(""):`<tr><td colspan="4" class="empty">No reports submitted.</td></tr>`}</tbody></table></div></div><div><div class="panel"><h3>Reports by pollution type</h3><div class="panel-sub">Distribution of submitted observations</div><div class="kpi-bars" style="margin-top:20px">${bars(a.byType)}</div></div><div class="panel"><h3>Severity distribution</h3><div class="kpi-bars" style="margin-top:20px">${bars(a.bySeverity)}</div></div></div></div><div class="grid two-col"><div class="panel"><div class="panel-head"><h3>Add a freshwater location</h3></div><form id="body-form"><div class="field"><label>WATER BODY NAME</label><input name="name" required placeholder="Name of lake, river or pond"></div><div class="form-grid"><div class="field"><label>TYPE</label><select name="type"><option>Lake</option><option>River</option><option>Pond</option><option>Reservoir</option><option>Wetland</option></select></div><div class="field"><label>CITY</label><input name="city" required></div><div class="field"><label>STATE</label><input name="state" required></div><div class="field"><label>LATITUDE</label><input name="latitude" type="number" step="any" required></div><div class="field"><label>LONGITUDE</label><input name="longitude" type="number" step="any" required></div></div><div class="field"><label>DESCRIPTION</label><textarea name="description"></textarea></div><button class="btn">Add water body</button></form></div><div class="panel"><h3>Registered accounts</h3><div class="panel-sub">${users.length} account(s), including administrator</div><div class="report-list" style="margin-top:12px">${users.map(u=>`<div class="report-row"><div class="avatar">${esc(u.name.charAt(0).toUpperCase())}</div><div><h4>${esc(u.name)}</h4><p>${esc(u.email)} · ${esc(u.role)}</p></div></div>`).join("")}</div><p class="footer-note">Analytics reflect the reports currently stored in this installation.</p></div></div>`);
 document.querySelectorAll("[data-review]").forEach(b=>b.onclick=async()=>{const r=reports.find(x=>x.id===b.dataset.review);const status=prompt(`Update status for ${r.pollutionType} at ${r.waterBodyName}.\nEnter: Verified, Rejected or Pending`,r.status);if(!status)return;if(!["Verified","Rejected","Pending"].includes(status)){notify("Enter Verified, Rejected or Pending exactly.","error");return;}const note=prompt("Optional administrator note:","")||"";try{await api(`/api/reports/${r.id}/verify`,jsonOptions("POST",{status,note}));notify("Report review status updated.");adminPage();}catch(err){notify(err.message,"error");}});
 $("#body-form").onsubmit=async e=>{e.preventDefault();try{await api("/api/admin/water-bodies",jsonOptions("POST",Object.fromEntries(new FormData(e.target))));notify("Water body added.");adminPage();}catch(err){notify(err.message,"error");}};
}
async function render(){
 if(mapInstance){mapInstance.remove();mapInstance=null;}
 try{const me=await api("/api/me");currentUser=me.user;}catch{currentUser=null;}
 if(!currentUser){authScreen(currentView==="register"?"register":"login");return;}
 try{
  if(currentView==="dashboard")await dashboard();
  else if(currentView==="map")await mapPage();
  else if(currentView==="report")await reportPage();
  else if(currentView==="community")await communityPage();
  else if(currentView==="profile")await profilePage();
  else if(currentView==="admin"){if(currentUser.role!=="admin"){notify("Administrator access required.","error");go("dashboard");return;}await adminPage();}
  else if(currentView.startsWith("detail-"))await detailPage(currentView.slice(7));
  else await dashboard();
 }catch(err){app.innerHTML=`<div class="auth-card-wrap"><div class="panel"><h2>Unable to load this page</h2><p>${esc(err.message)}</p><button class="btn" onclick="location.hash='dashboard'">Return to dashboard</button></div></div>`;}
}
window.addEventListener("hashchange",()=>{currentView=location.hash.replace("#","")||"dashboard";render();});
render();
