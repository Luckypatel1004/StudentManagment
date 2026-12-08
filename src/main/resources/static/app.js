const API_URL = "/api/students";

const form = document.getElementById("studentForm");
const dialog = document.getElementById("studentDialog");
const tableBody = document.getElementById("studentTable");
const emptyMsg = document.getElementById("emptyMsg");
const countInfo = document.getElementById("countInfo");
const searchInput = document.getElementById("search");
const gradeFilter = document.getElementById("gradeFilter");
const toast = document.getElementById("toast");

let students = [];
let sortKey = "id";
let sortDir = 1; // 1 = ascending, -1 = descending

/* ---------- Load and display ---------- */

async function loadStudents() {
    try {
        const res = await fetch(API_URL);
        students = await res.json();
        render();
    } catch (err) {
        showToast("Could not load students. Is the server running?", true);
    }
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function initials(name) {
    return name.split(" ").filter(Boolean).slice(0, 2)
        .map(w => w[0].toUpperCase()).join("");
}

function getVisibleStudents() {
    const q = searchInput.value.toLowerCase();
    const grade = gradeFilter.value;

    return students
        .filter(s =>
            (s.name.toLowerCase().includes(q) ||
             s.email.toLowerCase().includes(q) ||
             s.course.toLowerCase().includes(q)) &&
            (grade === "" || s.grade === grade))
        .sort((a, b) => {
            const x = a[sortKey], y = b[sortKey];
            if (typeof x === "string") return x.localeCompare(y) * sortDir;
            return (x - y) * sortDir;
        });
}

function render() {
    const list = getVisibleStudents();
    tableBody.innerHTML = "";
    emptyMsg.hidden = list.length > 0;
    countInfo.textContent = `Showing ${list.length} of ${students.length} students`;

    list.forEach(s => {
        const row = document.createElement("tr");
        const gradeClass = "g-" + s.grade.replace("+", "plus");
        row.innerHTML = `
            <td>${s.id}</td>
            <td>
                <div class="student">
                    <div class="avatar">${escapeHtml(initials(s.name))}</div>
                    <div>${escapeHtml(s.name)}<small>${escapeHtml(s.email)}</small></div>
                </div>
            </td>
            <td>${escapeHtml(s.course)}</td>
            <td>
                ${s.marks}
                <div class="bar"><span class="${s.marks < 40 ? "low" : ""}" style="width:${s.marks}%"></span></div>
            </td>
            <td><span class="badge ${gradeClass}">${s.grade}</span></td>
            <td>
                <div class="actions">
                    <button class="edit" onclick="editStudent(${s.id})">Edit</button>
                    <button class="delete" onclick="deleteStudent(${s.id})">Delete</button>
                </div>
            </td>`;
        tableBody.appendChild(row);
    });

    updateStats();
    updateSortArrows();
}

function updateStats() {
    document.getElementById("statTotal").textContent = students.length;

    if (students.length === 0) {
        document.getElementById("statAvg").textContent = "0";
        document.getElementById("statTop").textContent = "-";
        document.getElementById("statPass").textContent = "0%";
        return;
    }

    const total = students.reduce((sum, s) => sum + s.marks, 0);
    const top = students.reduce((best, s) => (s.marks > best.marks ? s : best));
    const passed = students.filter(s => s.marks >= 40).length;

    document.getElementById("statAvg").textContent = (total / students.length).toFixed(1);
    document.getElementById("statTop").textContent = `${top.name} (${top.marks})`;
    document.getElementById("statPass").textContent =
        Math.round((passed / students.length) * 100) + "%";
}

/* ---------- Sorting ---------- */

document.querySelectorAll("th[data-sort]").forEach(th => {
    th.addEventListener("click", () => {
        const key = th.dataset.sort;
        sortDir = (sortKey === key) ? -sortDir : 1;
        sortKey = key;
        render();
    });
});

function updateSortArrows() {
    document.querySelectorAll("th[data-sort]").forEach(th => {
        th.classList.remove("asc", "desc");
        if (th.dataset.sort === sortKey) th.classList.add(sortDir === 1 ? "asc" : "desc");
    });
}

searchInput.addEventListener("input", render);
gradeFilter.addEventListener("change", render);

/* ---------- Add / Edit / Delete ---------- */

document.getElementById("addBtn").addEventListener("click", () => {
    form.reset();
    document.getElementById("studentId").value = "";
    document.getElementById("formTitle").textContent = "Add Student";
    dialog.showModal();
});

document.getElementById("cancelBtn").addEventListener("click", () => dialog.close());

function editStudent(id) {
    const s = students.find(st => st.id === id);
    if (!s) return;

    document.getElementById("studentId").value = s.id;
    document.getElementById("name").value = s.name;
    document.getElementById("email").value = s.email;
    document.getElementById("course").value = s.course;
    document.getElementById("marks").value = s.marks;
    document.getElementById("formTitle").textContent = "Edit Student";
    dialog.showModal();
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const id = document.getElementById("studentId").value;
    const isEdit = id !== "";
    const student = {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        course: document.getElementById("course").value.trim(),
        marks: parseFloat(document.getElementById("marks").value)
    };

    try {
        const res = await fetch(isEdit ? `${API_URL}/${id}` : API_URL, {
            method: isEdit ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(student)
        });

        if (!res.ok) {
            let msg = "Could not save student.";
            try { msg = (await res.json()).message || msg; } catch (_) {}
            showToast(msg, true);
            return;
        }

        dialog.close();
        showToast(isEdit ? "Student updated." : "Student added.");
        loadStudents();
    } catch (err) {
        showToast("Server error. Try again.", true);
    }
});

async function deleteStudent(id) {
    if (!confirm("Delete this student?")) return;

    try {
        const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
        if (res.ok) {
            showToast("Student deleted.");
            loadStudents();
        } else {
            showToast("Could not delete student.", true);
        }
    } catch (err) {
        showToast("Server error. Try again.", true);
    }
}

/* ---------- Export CSV ---------- */

document.getElementById("exportBtn").addEventListener("click", () => {
    const list = getVisibleStudents();
    if (list.length === 0) {
        showToast("Nothing to export.", true);
        return;
    }

    const rows = [["ID", "Name", "Email", "Course", "Marks", "Grade"]];
    list.forEach(s => rows.push([s.id, s.name, s.email, s.course, s.marks, s.grade]));

    const csv = rows
        .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "students.csv";
    a.click();
    URL.revokeObjectURL(a.href);
});

/* ---------- Toast ---------- */

let toastTimer;
function showToast(text, isError = false) {
    toast.textContent = text;
    toast.className = "show" + (isError ? " error" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.className = ""), 3000);
}

/* ---------- Dark mode ---------- */

const themeBtn = document.getElementById("themeBtn");

function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
}

applyTheme(localStorage.getItem("theme") || "light");

themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    localStorage.setItem("theme", next);
    applyTheme(next);
});

loadStudents();