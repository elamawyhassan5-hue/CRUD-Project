const $ = (id) => document.getElementById(id);
const fields = {
  name: $("fullName"),
  phone: $("phoneNumber"),
  email: $("emailAddress"),
  address: $("address"),
  group: $("group"),
  notes: $("notes"),
};
const checks = { fav: $("isFavorite"), emergency: $("isEmergency") };
const searchInput = $("searchInput");
const photoInput = $("photoInput");
const photoPreview = document.querySelector(".contact-photo-preview");
const saveBtn = $("saveContactBtn");
const updateBtn = $("updateContactBtn");
const modalEl = $("addContactModal");
const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

const colors = [
  "#6366f1",
  "#3b82f6",
  "#f97316",
  "#ef4444",
  "#ec4899",
  "#10b981",
  "#eab308",
];
const rules = {
  name: {
    regex: /^[\p{L}\s]{2,40}$/u,
    empty: "Please enter a name for the contact",
    message: "Name must contain letters only (2 to 40 characters)",
  },
  phone: {
    regex: /^01[0125]\d{8}$/,
    empty: "Please enter a phone number",
    message: "Please enter a valid Egyptian phone number",
  },
  email: {
    regex: /^[a-zA-Z0-9._-]+@[a-zA-Z0-9-]+\.[a-zA-Z]{2,}$/,
    message: "Please enter a valid email address (name@gmail.com)",
    optional: true,
  },
};

let contacts = JSON.parse(localStorage.getItem("contacthub_contacts")) || [];
let editingId = null;
let photoData = "";

searchInput.placeholder = "Search by name, phone, or email...";
fields.phone.maxLength = 11;
fields.phone.addEventListener(
  "input",
  () => (fields.phone.value = fields.phone.value.replace(/\D/g, "")),
);

for (const key in rules) {
  fields[key].insertAdjacentHTML(
    "afterend",
    `<div class="invalid-feedback"></div>`,
  );
  fields[key].addEventListener(
    "input",
    () => fields[key].classList.contains("is-invalid") && validateField(key),
  );
}

const find = (id) => contacts.find((c) => c.id === id);
const persist = () =>
  localStorage.setItem("contacthub_contacts", JSON.stringify(contacts));
const toast = (icon, title) =>
  Swal.fire({
    icon,
    title,
    timer: 1400,
    showConfirmButton: false,
    toast: true,
    position: "top-end",
  });
const done = (title, text) =>
  Swal.fire({
    icon: "success",
    title,
    text,
    timer: 1600,
    showConfirmButton: false,
  });
const esc = (t) =>
  Object.assign(document.createElement("div"), { textContent: t }).innerHTML;
const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
const avatar = (c) =>
  c.photo
    ? `<img src="${c.photo}" alt="${esc(c.name)}" style="border-radius:12px" />`
    : initials(c.name);
const showPreview = () =>
  (photoPreview.innerHTML = photoData
    ? `<img src="${photoData}" alt="Preview" />`
    : `<i class="fas fa-user"></i>`);

photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = Object.assign(document.createElement("canvas"), {
        width: 160,
        height: 160,
      });
      canvas
        .getContext("2d")
        .drawImage(
          img,
          (img.width - side) / 2,
          (img.height - side) / 2,
          side,
          side,
          0,
          0,
          160,
          160,
        );
      photoData = canvas.toDataURL("image/jpeg", 0.8);
      showPreview();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

function validateField(key) {
  const value = fields[key].value.trim();
  const rule = rules[key];
  let error = "";

  if (!value) {
    if (!rule.optional) error = rule.empty;
  } else if (!rule.regex.test(value)) {
    error = rule.message;
  } else if (key === "phone") {
    const duplicate = contacts.find(
      (c) => c.phone === value && c.id !== editingId,
    );
    if (duplicate) error = `This number already belongs to ${duplicate.name}`;
  }

  fields[key].classList.toggle("is-invalid", !!error);
  fields[key].nextElementSibling.textContent = error;
  return !error;
}

function getFormData() {
  const valid = Object.keys(rules).map(validateField).every(Boolean);
  if (!valid) {
    document.querySelector("#contactForm .is-invalid").focus();
    return null;
  }
  const data = {};
  for (const key in fields) data[key] = fields[key].value.trim();
  for (const key in checks) data[key] = checks[key].checked;
  data.photo = photoData;
  return data;
}

function saveContact() {
  const data = getFormData();
  if (!data) return;
  if (editingId) {
    Object.assign(find(editingId), data);
    done("Updated!", "Contact updated successfully");
  } else {
    contacts.push({
      id: Date.now(),
      color: colors[Math.floor(Math.random() * colors.length)],
      ...data,
    });
    done("Added!", "Contact added successfully");
  }
  persist();
  displayContacts();
  modal.hide();
}

function editContact(id) {
  const c = find(id);
  editingId = id;
  for (const key in fields) fields[key].value = c[key];
  for (const key in checks) checks[key].checked = c[key];
  photoData = c.photo;
  showPreview();
  $("addContactModalLabel").textContent = "Edit Contact";
  saveBtn.classList.add("d-none");
  updateBtn.classList.remove("d-none");
  modal.show();
}

function deleteContact(id) {
  Swal.fire({
    title: "Are you sure?",
    text: `Do you really want to delete ${find(id).name}?`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#ef4444",
    confirmButtonText: "Yes, delete it",
  }).then((result) => {
    if (!result.isConfirmed) return;
    contacts = contacts.filter((c) => c.id !== id);
    persist();
    displayContacts();
    done("Deleted!", "Contact has been deleted");
  });
}

function toggleContact(id, key) {
  const c = find(id);
  c[key] = !c[key];
  persist();
  displayContacts();
  toast(
    "success",
    `${c[key] ? "Added to" : "Removed from"} ${key === "fav" ? "favorites" : "emergency"}`,
  );
}

const reach = (id, type) =>
  toast(
    "info",
    `${type === "call" ? "Calling" : "Emailing"} ${find(id).name}...`,
  );

const toggleBtn = (c, key, icon, label) => `
  <button class="contact-action ${key === "fav" ? "favorite" : "emergency"} ${c[key] ? "active" : ""}" title="${label}" onclick="toggleContact(${c.id}, '${key}')">
    <i class="${c[key] ? "fas" : "far"} fa-${icon}"></i>
  </button>`;

function cardHTML(c) {
  const g = c.group || "other";
  return `
    <div class="col-md-6">
      <div class="contact-card">
        <div class="contact-header">
          <div class="contact-avatar ${c.fav ? "favorite" : ""} ${c.emergency ? "emergency" : ""}" style="background:${c.color}">${avatar(c)}</div>
          <div class="contact-info"><h4>${esc(c.name)}</h4></div>
        </div>
        <div class="contact-details">
          <div class="contact-detail phone"><i class="fas fa-phone"></i><span>${esc(c.phone)}</span></div>
          ${c.email ? `<div class="contact-detail email"><i class="fas fa-envelope"></i><span>${esc(c.email)}</span></div>` : ""}
          ${c.address ? `<div class="contact-detail address"><i class="fas fa-map-marker-alt"></i><span>${esc(c.address)}</span></div>` : ""}
        </div>
        <div class="contact-tags">
          <span class="tag ${g}">${g[0].toUpperCase() + g.slice(1)}</span>
          ${c.emergency ? `<span class="tag emergency"><i class="fas fa-heartbeat"></i> Emergency</span>` : ""}
        </div>
        <div class="contact-actions">
          <a href="tel:${esc(c.phone)}" class="contact-action call" title="Call" onclick="reach(${c.id}, 'call')"><i class="fas fa-phone"></i></a>
          ${c.email ? `<a href="mailto:${esc(c.email)}" class="contact-action email" title="Email" onclick="reach(${c.id}, 'email')"><i class="fas fa-envelope"></i></a>` : ""}
          ${toggleBtn(c, "fav", "star", "Favorite")}
          ${toggleBtn(c, "emergency", "heart", "Emergency")}
          <button class="contact-action" title="Edit" onclick="editContact(${c.id})"><i class="fas fa-edit"></i></button>
          <button class="contact-action delete" title="Delete" onclick="deleteContact(${c.id})"><i class="fas fa-trash"></i></button>
        </div>
      </div>
    </div>`;
}

const sidebarHTML = (list, btnClass, emptyText) =>
  list.length
    ? list
        .map(
          (c) => `
      <div class="sidebar-contact-card">
        <div class="sidebar-contact-avatar" style="background:${c.color}">${avatar(c)}</div>
        <div class="sidebar-contact-info"><h5>${esc(c.name)}</h5><p>${esc(c.phone)}</p></div>
        <a href="tel:${esc(c.phone)}" class="sidebar-call-btn ${btnClass}" onclick="reach(${c.id}, 'call')"><i class="fas fa-phone"></i></a>
      </div>`,
        )
        .join("")
    : `<p class="empty-state">${emptyText}</p>`;

function displayContacts() {
  const term = searchInput.value.trim().toLowerCase();
  const filtered = contacts.filter((c) =>
    [c.name, c.phone, c.email].some((v) => v.toLowerCase().includes(term)),
  );

  $("rowData").innerHTML = !contacts.length
    ? `<div class="col-12 empty-state">
         <i class="fas fa-address-book fa-3x mb-3"></i>
         <h5 class="fst-normal">No contacts found</h5>
         <p class="fst-normal mb-0">Click "Add Contact" to get started</p>
       </div>`
    : filtered.length
      ? filtered.map(cardHTML).join("")
      : `<div class="col-12"><p class="alert alert-danger text-center">No contacts found</p></div>`;

  const favs = contacts.filter((c) => c.fav);
  const emergencies = contacts.filter((c) => c.emergency);
  $("favoritesList").innerHTML = sidebarHTML(
    favs,
    "favorites-call",
    "No favorites yet",
  );
  $("emergencyList").innerHTML = sidebarHTML(
    emergencies,
    "emergency-call",
    "No emergency contacts",
  );

  $("totalContacts").textContent = $("contactsCount").textContent =
    contacts.length;
  $("favoritesCount").textContent = favs.length;
  $("emergencyCount").textContent = emergencies.length;
}

modalEl.addEventListener("hidden.bs.modal", () => {
  $("contactForm").reset();
  for (const key in rules) {
    fields[key].classList.remove("is-invalid");
    fields[key].nextElementSibling.textContent = "";
  }
  photoInput.value = "";
  photoData = "";
  editingId = null;
  showPreview();
  $("addContactModalLabel").textContent = "Add New Contact";
  saveBtn.classList.remove("d-none");
  updateBtn.classList.add("d-none");
});

saveBtn.addEventListener("click", saveContact);
updateBtn.addEventListener("click", saveContact);
searchInput.addEventListener("input", displayContacts);

displayContacts();
