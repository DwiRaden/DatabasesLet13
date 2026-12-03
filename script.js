
let accounts = [];
let students = {};
let selectedClass = "all";
let ready = false;

const $ = id => document.getElementById(id);

async function loadDatabase() {
  try {
    const [accountResponse, studentResponse] = await Promise.all([
      fetch("./databaseradenroawr.json"),
      fetch("./siswa.json")
    ]);

    if (!accountResponse.ok || !studentResponse.ok) {
      throw new Error("File database tidak ditemukan.");
    }

    const accountData = await accountResponse.json();
    students = await studentResponse.json();

    if (!Array.isArray(accountData.accounts)) {
      throw new Error("Format database akun tidak valid.");
    }

    accounts = accountData.accounts;
    ready = true;
  } catch (error) {
    console.error(error);
    $("loginError").textContent =
      "Database gagal dimuat. Jalankan website melalui local server.";
  }
}

async function checkLogin(username, password, keyword) {
  if (!ready) await loadDatabase();

  return accounts.find(account =>
    account.username === username &&
    account.password === password &&
    account.keyword === keyword
  );
}

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  $("loginError").textContent = "Memeriksa akses...";

  const username = $("username").value.trim();
  const password = $("password").value;
  const keyword = $("keyword").value.trim();

  const account = await checkLogin(username, password, keyword);

  if (!account) {
    $("loginError").textContent =
      "Akses ditolak. Periksa username, password, dan keyword.";
    return;
  }

  sessionStorage.setItem("permesinanUser", account.username);
  openDashboard(account.username);
});

function openDashboard(username) {
  $("loginScreen").classList.add("hidden");
  $("dashboard").classList.remove("hidden");
  $("activeUser").textContent = username;
  renderStudents();
}

$("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("permesinanUser");
  $("dashboard").classList.add("hidden");
  $("loginScreen").classList.remove("hidden");
  $("loginForm").reset();
  $("loginError").textContent = "";
});

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => {
    selectedClass = button.dataset.class;

    document.querySelectorAll(".nav").forEach(item =>
      item.classList.remove("active")
    );

    button.classList.add("active");
    $("classFilter").value = selectedClass;

    $("pageTitle").textContent =
      selectedClass === "all"
        ? "Database Overview"
        : "Permesinan " + selectedClass;

    renderStudents();
  });
});

$("classFilter").addEventListener("change", event => {
  selectedClass = event.target.value;

  document.querySelectorAll(".nav").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.class === selectedClass
    );
  });

  $("pageTitle").textContent =
    selectedClass === "all"
      ? "Database Overview"
      : "Permesinan " + selectedClass;

  renderStudents();
});

$("searchInput").addEventListener("input", renderStudents);

function renderStudents() {
  const query = $("searchInput").value.toLowerCase().trim();
  const rows = [];

  Object.entries(students).forEach(([classNo, names]) => {
    if (selectedClass !== "all" && selectedClass !== classNo) return;

    names.forEach((name, index) => {
      if (name.toLowerCase().includes(query)) {
        rows.push({
          name,
          classNo,
          number: index + 1
        });
      }
    });
  });

  rows.sort((a, b) =>
    Number(a.classNo) - Number(b.classNo) ||
    a.number - b.number
  );

  const total = Object.values(students)
    .reduce((sum, list) => sum + list.length, 0);

  $("totalStudents").textContent = total;
  $("resultInfo").textContent =
    `Menampilkan ${rows.length} dari ${total} data siswa`;

  $("studentTable").innerHTML = rows.map(row => `
    <tr>
      <td>${String(row.number).padStart(2, "0")}</td>
      <td>${escapeHTML(row.name)}</td>
      <td><span class="class-tag">Permesinan ${row.classNo}</span></td>
    </tr>
  `).join("");

  $("emptyState").classList.toggle("hidden", rows.length !== 0);
}

function escapeHTML(value) {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

async function startApp() {
  await loadDatabase();

  if (!ready) return;

  const savedUser = sessionStorage.getItem("permesinanUser");

  if (savedUser && accounts.some(a => a.username === savedUser)) {
    openDashboard(savedUser);
  }
}

startApp();
