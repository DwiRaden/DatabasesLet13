
const loginPage = document.getElementById("loginPage");
const appPage = document.getElementById("appPage");

const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");

const classList = document.getElementById("classList");
const searchInput = document.getElementById("searchInput");

const selectedCount = document.getElementById("selectedCount");
const totalClasses = document.getElementById("totalClasses");
const totalStudents = document.getElementById("totalStudents");

const reportOutput = document.getElementById("reportOutput");
const copyBtn = document.getElementById("copyBtn");
const copyStatus = document.getElementById("copyStatus");

const resetBtn = document.getElementById("resetBtn");
const logoutBtn = document.getElementById("logoutBtn");

const SESSION_KEY = "letting13_login_session";

let accounts = [];
let classes = [];
let selectedStudents = new Set();

// Menyimpan waktu setiap siswa dipilih
let studentTimestamps = new Map();

const TIME_ZONE = "Asia/Jakarta";

const CLASS_ORDER = [
    "pm1",
    "pm2",
    "pm3",
    "pm4",
    "pm5",
    "tkj1",
    "tkj2",
    "tkj3",
    "mplb1",
    "mplb2",
    "akl"
];

// MEMBUKA HALAMAN APLIKASI
function openApp(account) {
    loginPage.classList.add("hidden");
    appPage.classList.remove("hidden");

    document.getElementById("currentUser").textContent =
        account.username;

    renderClasses();
    updateReport();
}

// MEMBUKA HALAMAN LOGIN
function openLogin() {
    appPage.classList.add("hidden");
    loginPage.classList.remove("hidden");
}

// MEMUAT DATABASE
async function loadDatabase() {
    try {
        const [accountResponse, studentResponse] = await Promise.all([
            fetch("./databaseradenroawr.json"),
            fetch("./siswa.json")
        ]);

        if (!accountResponse.ok || !studentResponse.ok) {
            throw new Error("Database tidak ditemukan.");
        }

        const accountData = await accountResponse.json();
        const studentData = await studentResponse.json();

        accounts = accountData.pengurus || [];
        classes = studentData.classes || [];

        classes.sort((a, b) => {
            return CLASS_ORDER.indexOf(a.id) - CLASS_ORDER.indexOf(b.id);
        });

        updateStatistics();
        renderClasses();
        updateReport();

        // MEMULIHKAN SESI LOGIN
        const savedUsername = localStorage.getItem(SESSION_KEY);

        if (savedUsername) {
            const savedAccount = accounts.find(account =>
                account.username === savedUsername
            );

            if (savedAccount) {
                openApp(savedAccount);
            } else {
                localStorage.removeItem(SESSION_KEY);
                openLogin();
            }
        } else {
            openLogin();
        }

    } catch (error) {
        classList.innerHTML = `
            <div class="empty-class">
                Gagal memuat database LETTING 13.
                Pastikan semua file tersedia dan website
                dijalankan menggunakan local server.
            </div>
        `;

        console.error(error);
    }
}

// LOGIN
loginForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const keyword = document.getElementById("keyword").value;

    const account = accounts.find(item =>
        item.username === username &&
        item.password === password &&
        item.keyword === keyword
    );

    if (!account) {
        loginError.textContent =
            "Akses ditolak. Periksa kembali data login.";
        return;
    }

    loginError.textContent = "";

    // SIMPAN SESI LOGIN
    localStorage.setItem(SESSION_KEY, account.username);

    openApp(account);
});

// STATISTIK
function updateStatistics() {
    const studentTotal = classes.reduce((total, classItem) => {
        return total + classItem.students.length;
    }, 0);

    totalClasses.textContent = classes.length;
    totalStudents.textContent = studentTotal;
}

// MENAMPILKAN KELAS
function renderClasses() {
    const keyword = searchInput.value.toLowerCase().trim();

    classList.innerHTML = "";

    classes.forEach(classItem => {
        const filteredStudents = classItem.students
            .map((name, index) => ({ name, index }))
            .filter(student => {
                return (
                    student.name.toLowerCase().includes(keyword) ||
                    classItem.name.toLowerCase().includes(keyword) ||
                    classItem.code.toLowerCase().includes(keyword)
                );
            });

        if (
            keyword &&
            filteredStudents.length === 0 &&
            !classItem.name.toLowerCase().includes(keyword) &&
            !classItem.code.toLowerCase().includes(keyword)
        ) {
            return;
        }

        const card = document.createElement("div");
        card.className = "class-card";

        const header = document.createElement("button");
        header.className = "class-header";
        header.type = "button";

        const left = document.createElement("div");

        const name = document.createElement("div");
        name.className = "class-name";
        name.textContent = classItem.name;

        const code = document.createElement("div");
        code.className = "class-code";
        code.textContent = classItem.code;

        left.append(name, code);

        const count = document.createElement("span");
        count.className = "class-count";
        count.textContent = `${classItem.students.length} SISWA  +`;

        header.append(left, count);

        const studentContainer = document.createElement("div");
        studentContainer.className = "student-list";

        if (classItem.students.length === 0) {
            const empty = document.createElement("div");
            empty.className = "empty-class";
            empty.textContent =
                "Belum ada data siswa untuk kelas ini.";

            studentContainer.appendChild(empty);
        } else {
            filteredStudents.forEach(student => {
                const row = document.createElement("label");
                row.className = "student-row";

                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";

                const studentKey =
                    `${classItem.id}:${student.index}`;

                checkbox.checked =
                    selectedStudents.has(studentKey);

                checkbox.addEventListener("change", function() {
                    if (checkbox.checked) {
                        // Catat waktu saat siswa dipilih
                        selectedStudents.add(studentKey);
                        studentTimestamps.set(
                            studentKey,
                            new Date()
                        );
                    } else {
                        // Hapus pilihan dan waktu siswa
                        selectedStudents.delete(studentKey);
                        studentTimestamps.delete(studentKey);
                    }

                    updateReport();
                });

                const studentName = document.createElement("span");
                studentName.textContent = student.name;

                row.append(checkbox, studentName);
                studentContainer.appendChild(row);
            });
        }

        header.addEventListener("click", function() {
            card.classList.toggle("open");
        });

        card.append(header, studentContainer);

        if (keyword) {
            card.classList.add("open");
        }

        classList.appendChild(card);
    });

    if (!classList.children.length) {
        classList.innerHTML = `
            <div class="empty-class">
                Data yang dicari tidak ditemukan.
            </div>
        `;
    }
}

// MENGAMBIL TANGGAL WIB
function getCurrentDate() {
    const now = new Date();

    const parts = new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: TIME_ZONE
    }).formatToParts(now);

    const getPart = (type) =>
        parts.find(part => part.type === type)?.value || "";

    const weekday = getPart("weekday");
    const day = getPart("day");
    const month = getPart("month");
    const year = getPart("year");

    const formattedWeekday =
        weekday.charAt(0).toUpperCase() + weekday.slice(1);

    return `${formattedWeekday}, tanggal ${day}/${month}/${year}`;
}

// MENGUBAH WAKTU MENJADI FORMAT HH.MM WIB
function formatStudentTime(date) {
    if (!date) {
        return "--.-- WIB";
    }

    const parts = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: TIME_ZONE
    }).formatToParts(date);

    const hour =
        parts.find(part => part.type === "hour")?.value || "00";

    const minute =
        parts.find(part => part.type === "minute")?.value || "00";

    return `${hour}.${minute} WIB`;
}

// MENGAMBIL SISWA BERDASARKAN URUTAN ABSENSI
function getSelectedStudents() {
    const result = [];

    classes.forEach(classItem => {
        classItem.students.forEach((studentName, index) => {
            const key = `${classItem.id}:${index}`;

            if (selectedStudents.has(key)) {
                result.push({
                    name: studentName,
                    classCode: classItem.code,
                    time: studentTimestamps.get(key)
                });
            }
        });
    });

    return result;
}

// MEMBUAT LAPORAN
function generateReport() {
    const students = getSelectedStudents();

    if (students.length === 0) {
        return "Belum ada siswa yang dipilih.";
    }

    const date = getCurrentDate();

    const studentLines = students.map((student, index) => {
        const time = formatStudentTime(student.time);

        return `${index + 1}. ${student.name} (${student.classCode}) - ${time}`;
    });

    return [
        `Assalamu'alaikum, Siap kak izin mengirimkan list nama anak yang telat memasuki masjid pada saat sholat dzuhur di hari ${date}.`,
        "",
        "Berikut List Nya:",
        "",
        ...studentLines
    ].join("\n");
}

// UPDATE LAPORAN
function updateReport() {
    const students = getSelectedStudents();

    selectedCount.textContent = students.length;
    reportOutput.textContent = generateReport();

    copyStatus.textContent = "";
}

// PENCARIAN
searchInput.addEventListener("input", renderClasses);

// RESET PILIHAN
resetBtn.addEventListener("click", function() {
    selectedStudents.clear();
    studentTimestamps.clear();

    renderClasses();
    updateReport();
});

// SALIN LAPORAN
copyBtn.addEventListener("click", async function() {
    const report = generateReport();

    if (selectedStudents.size === 0) {
        copyStatus.textContent =
            "Pilih siswa terlebih dahulu.";
        return;
    }

    try {
        await navigator.clipboard.writeText(report);

        copyStatus.textContent =
            "✓ Laporan berhasil disalin.";

    } catch (error) {
        const textArea = document.createElement("textarea");
        textArea.value = report;

        document.body.appendChild(textArea);
        textArea.select();

        const success = document.execCommand("copy");
        textArea.remove();

        copyStatus.textContent = success
            ? "✓ Laporan berhasil disalin."
            : "Gagal menyalin laporan.";
    }
});

// LOGOUT
logoutBtn.addEventListener("click", function() {
    // HAPUS SESI LOGIN
    localStorage.removeItem(SESSION_KEY);

    selectedStudents.clear();
    studentTimestamps.clear();

    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
    document.getElementById("keyword").value = "";

    loginError.textContent = "";

    openLogin();

    updateReport();
});

// MULAI SISTEM
loadDatabase();
