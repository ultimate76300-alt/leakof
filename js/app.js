/**
 * Dashboard protection d'image — configuration
 * Changez APP_PASSWORD avant utilisation en production.
 */
const APP_PASSWORD = "ChangeMoi2026!";
const STORAGE_KEY = "dmca_dashboard_requests_v1";
const SESSION_KEY = "dmca_dashboard_auth";

let lastGenerated = {
  url: "",
  email: "",
  platform: "",
  owner: "",
  workDescription: "",
  domain: "",
  textEn: "",
  textFr: "",
};

function showToast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 2800);
}

function extractDomain(urlString) {
  try {
    const u = new URL(urlString.trim());
    return u.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function buildDmcaEnglish(vars) {
  const {
    ownerName,
    workDescription,
    infringingUrl,
    platformType,
    dateStr,
  } = vars;
  return `DMCA NOTICE OF COPYRIGHT INFRINGEMENT

Date: ${dateStr}

To the appropriate agent / abuse contact:

I am writing to notify you, pursuant to the Digital Millennium Copyright Act, 17 U.S.C. § 512 (the "DMCA"), that the following material available on your service infringes copyrighted work(s) for which I am authorized to act.

1. IDENTIFICATION OF THE COPYRIGHTED WORK
I am the copyright owner (or am authorized to act on behalf of the copyright owner) of the following work(s): 
${workDescription}

2. IDENTIFICATION OF THE INFRINGING MATERIAL
The unauthorized material is located at the following URL(s):
${infringingUrl}

Context / service type (as reported): ${platformType}

3. CONTACT INFORMATION
Name: ${ownerName}
I am the copyright owner or a person authorized to act on behalf of the owner of an exclusive right that is allegedly infringed.

4. GOOD FAITH STATEMENT
I have a good faith belief that the use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law.

5. ACCURACY STATEMENT (PERJURY)
I declare under penalty of perjury that the information in this notification is accurate and that I am authorized to act on behalf of the owner of an exclusive right that is allegedly infringed.

6. SIGNATURE
Electronic signature: ${ownerName}

Please remove or disable access to the infringing material promptly as required by the DMCA.

Thank you for your cooperation.`;
}

function buildDmcaFrench(vars) {
  const {
    ownerName,
    workDescription,
    infringingUrl,
    platformType,
    dateStr,
  } = vars;
  return `NOTIFICATION DE RETRAIT — ATTEINTE AU DROIT D’AUTEUR

Date : ${dateStr}

À l’attention du service compétent / contact signalements :

Je vous adresse la présente notification relative à une atteinte présumée au droit d’auteur concernant du contenu accessible via votre service, conformément aux obligations applicables (notamment en matière de signalement et de retrait lorsque pertinent).

1. IDENTIFICATION DE L’ŒUVRE PROTÉGÉE
Je suis le titulaire des droits (ou suis dûment habilité(e) à agir pour le compte du titulaire) sur l’œuvre suivante :
${workDescription}

2. LOCALISATION DU CONTENU LITIGIEUX
Le contenu non autorisé est accessible à l’adresse suivante :
${infringingUrl}

Type de plateforme (indication) : ${platformType}

3. COORDONNÉES DU REQUÉRANT
Nom : ${ownerName}
Je suis le titulaire des droits ou une personne habilitée à agir pour le compte du titulaire d’un droit exclusif qui serait méconnu.

4. BONNE FOI
J’ai la conviction de bonne foi que l’utilisation du contenu de la manière décrite n’est pas autorisée par le titulaire des droits, son mandataire ou la loi.

5. EXACTITUDE DES INFORMATIONS (ENGAGEMENT)
Je déclare, sous peine de faux témoignage ou d’équivalent selon le droit applicable, que les informations portées dans la présente notification sont exactes et que je suis habilité(e) à agir pour le compte du titulaire d’un droit exclusif qui serait méconnu.

6. SIGNATURE
Signature électronique : ${ownerName}

Je vous prie de retirer ou de rendre inaccessible le contenu litigieux dans les meilleurs délais.

Cordialement.`;
}

function loadRequests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveRequests(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function generateId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : "id-" + Date.now() + "-" + Math.random().toString(36).slice(2);
}

function isSessionValid() {
  return sessionStorage.getItem(SESSION_KEY) === "1";
}

function setSession(valid) {
  if (valid) sessionStorage.setItem(SESSION_KEY, "1");
  else sessionStorage.removeItem(SESSION_KEY);
}

function mailtoSubject(domain) {
  const d = domain || "unknown-domain";
  return `DMCA / Copyright takedown request — ${d}`;
}

function openMailto() {
  const { email, textEn, domain } = lastGenerated;
  if (!email || !textEn) {
    showToast("Générez d’abord une plainte.");
    return;
  }
  const subject = mailtoSubject(domain);
  const body = textEn;
  const href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
  window.location.href = href;
}

function copyText(text, label) {
  if (!text) return;
  navigator.clipboard.writeText(text).then(
    () => showToast(label + " copié dans le presse-papiers."),
    () => showToast("Copie impossible — sélectionnez le texte manuellement.")
  );
}

function relaunchRequest(req) {
  lastGenerated = {
    url: req.url,
    email: req.contactEmail,
    platform: req.platformType,
    owner: req.ownerName,
    workDescription: req.workDescription,
    domain: req.domain,
    textEn: req.textEn,
    textFr: req.textFr,
  };
  document.getElementById("section-output").classList.remove("hidden");
  document.getElementById("output-en").textContent = req.textEn;
  document.getElementById("output-fr").textContent = req.textFr;
  document.getElementById("domain-badge").textContent = req.domain || "—";
  openMailto();
}

function renderTable() {
  const tbody = document.getElementById("requests-tbody");
  const empty = document.getElementById("requests-empty");
  const list = loadRequests().sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  tbody.innerHTML = "";
  if (list.length === 0) {
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  const statusLabels = {
    pending: "En attente",
    deleted: "Supprimé",
    refused: "Refusé",
  };

  list.forEach((req) => {
    const tr = document.createElement("tr");
    tr.className = "hover:bg-white/[0.02]";
    const shortUrl =
      req.url.length > 48 ? req.url.slice(0, 46) + "…" : req.url;
    tr.innerHTML = `
      <td class="px-4 py-3 align-top text-zinc-400">${formatDate(req.date)}</td>
      <td class="px-4 py-3 align-top">
        <a href="${escapeAttr(
          req.url
        )}" target="_blank" rel="noopener noreferrer" class="break-all text-accent-muted hover:underline">${escapeHtml(
      shortUrl
    )}</a>
      </td>
      <td class="px-4 py-3 align-top">
        <select data-id="${escapeAttr(
          req.id
        )}" class="status-select rounded-lg border border-white/10 bg-surface-700 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-accent/50">
          <option value="pending" ${
            req.status === "pending" ? "selected" : ""
          }>${statusLabels.pending}</option>
          <option value="deleted" ${
            req.status === "deleted" ? "selected" : ""
          }>${statusLabels.deleted}</option>
          <option value="refused" ${
            req.status === "refused" ? "selected" : ""
          }>${statusLabels.refused}</option>
        </select>
      </td>
      <td class="px-4 py-3 align-top text-right">
        <button type="button" class="relaunch-btn inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-700 px-2 py-1.5 text-xs transition hover:bg-surface-600" data-id="${escapeAttr(
          req.id
        )}">
          <i data-lucide="send" class="h-3.5 w-3.5"></i>
          Relancer
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  if (typeof lucide !== "undefined") lucide.createIcons();

  tbody.querySelectorAll(".status-select").forEach((sel) => {
    sel.addEventListener("change", () => {
      const id = sel.getAttribute("data-id");
      const next = loadRequests();
      const item = next.find((x) => x.id === id);
      if (item) {
        item.status = sel.value;
        saveRequests(next);
      }
    });
  });

  tbody.querySelectorAll(".relaunch-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const req = loadRequests().find((x) => x.id === id);
      if (req) relaunchRequest(req);
    });
  });
}

function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function formatDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function showApp(show) {
  document.getElementById("screen-login").classList.toggle("hidden", show);
  document.getElementById("screen-app").classList.toggle("hidden", !show);
}

document.getElementById("form-login").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("password-input");
  const err = document.getElementById("login-error");
  if (input.value === APP_PASSWORD) {
    setSession(true);
    err.classList.add("hidden");
    showApp(true);
    renderTable();
  } else {
    err.textContent = "Mot de passe incorrect.";
    err.classList.remove("hidden");
  }
});

document.getElementById("btn-logout").addEventListener("click", () => {
  setSession(false);
  document.getElementById("password-input").value = "";
  showApp(false);
});

document.getElementById("form-report").addEventListener("submit", (e) => {
  e.preventDefault();
  const url = document.getElementById("leak-url").value.trim();
  const email = document.getElementById("contact-email").value.trim();
  const platform = document.getElementById("platform-type").value;
  const owner = document.getElementById("copyright-owner").value.trim();
  const workDescription = document.getElementById("work-description").value.trim();

  const domain = extractDomain(url);
  if (!domain) {
    showToast("URL invalide — vérifiez le format (https://…).");
    return;
  }

  const dateStr = new Date().toLocaleString("en-US", {
    dateStyle: "full",
    timeStyle: "short",
  });
  const vars = {
    ownerName: owner,
    workDescription,
    infringingUrl: url,
    platformType: platform,
    dateStr,
  };

  const textEn = buildDmcaEnglish(vars);
  const textFr = buildDmcaFrench(vars);

  lastGenerated = {
    url,
    email,
    platform,
    owner,
    workDescription,
    domain,
    textEn,
    textFr,
  };

  document.getElementById("output-en").textContent = textEn;
  document.getElementById("output-fr").textContent = textFr;
  document.getElementById("domain-badge").textContent = domain;
  document.getElementById("section-output").classList.remove("hidden");

  const entry = {
    id: generateId(),
    date: new Date().toISOString(),
    url,
    contactEmail: email,
    platformType: platform,
    ownerName: owner,
    workDescription,
    domain,
    textEn,
    textFr,
    status: "pending",
  };
  const list = loadRequests();
  list.push(entry);
  saveRequests(list);
  renderTable();
  showToast("Plainte générée et enregistrée dans le suivi.");

  document.getElementById("section-output").scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
});

document.getElementById("btn-mailto").addEventListener("click", openMailto);

document.getElementById("btn-copy-en").addEventListener("click", () => {
  copyText(lastGenerated.textEn, "Texte anglais");
});

document.getElementById("btn-copy-fr").addEventListener("click", () => {
  copyText(lastGenerated.textFr, "Texte français");
});

if (isSessionValid()) {
  showApp(true);
  renderTable();
}
