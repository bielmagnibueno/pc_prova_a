const USERS_KEY = "musiclab_users_v1";
const SESSION_KEY = "musiclab_session_v1";
let usersCache = [];

function createDefaultProgress(instrument = "Violão") {
    return {
        instrument,
        level: "Iniciante",
        completedLessons: 1,
        totalLessons: 12,
        studyMinutes: 25,
        streakDays: 1,
        completedStepIds: [],
        recentLessons: ["Boas-vindas e primeiros passos"]
    };
}

function getStoredUsers() {
    try {
        return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    } catch {
        return [];
    }
}

function saveUsers(users) {
    usersCache = users;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

async function fetchUsersJsonData() {
    const paths = ["./users.json", "./user.json"];
    for (const path of paths) {
        try {
            const response = await fetch(path, { cache: "no-store" });
            if (response.ok) {
                const data = await response.json();
                if (Array.isArray(data.users)) {
                    return data.users;
                }
            }
        } catch {
            // tenta o próximo caminho
        }
    }
    return null;
}

async function initUsersFromJson() {
    const stored = getStoredUsers();
    const jsonUsers = await fetchUsersJsonData();

    if (jsonUsers) {
        const merged = jsonUsers.map((jsonUser) => {
            const localMatch = stored.find(
                (u) => u.email.toLowerCase() === jsonUser.email.toLowerCase()
            );
            return {
                ...jsonUser,
                name: jsonUser.name,
                email: jsonUser.email,
                password: jsonUser.password,
                avatar: jsonUser.avatar || localMatch?.avatar || "",
                progress: {
                    ...createDefaultProgress(jsonUser.progress?.instrument || "Violão"),
                    ...(jsonUser.progress || {}),
                    ...(localMatch?.progress || {})
                }
            };
        });

        stored.forEach((localUser) => {
            const existsInJson = merged.some(
                (u) => u.email.toLowerCase() === localUser.email.toLowerCase()
            );
            if (!existsInJson) {
                merged.push({
                    ...localUser,
                    avatar: localUser.avatar || "",
                    progress: localUser.progress || createDefaultProgress()
                });
            }
        });

        saveUsers(merged);
        return merged;
    }

    if (stored.length) {
        usersCache = stored;
        return stored;
    }

    return [];
}

function getUsers() {
    if (usersCache.length) return usersCache;
    usersCache = getStoredUsers();
    return usersCache;
}

function getInitial(name) {
    return (name || "M").trim().charAt(0).toUpperCase();
}

function getCurrentUser() {
    try {
        const session = JSON.parse(localStorage.getItem(SESSION_KEY));
        if (!session) return null;

        const latestUser = getUsers().find(
            (u) => u.email.toLowerCase() === session.email.toLowerCase()
        );
        return latestUser || session;
    } catch {
        return null;
    }
}

function setAvatar(element, name, avatarUrl = "") {
    if (!element) return;

    element.innerHTML = "";
    element.style.backgroundImage = "";

    const cleanUrl = (avatarUrl || "").trim();
    if (!cleanUrl) {
        element.textContent = getInitial(name);
        return;
    }

    const img = document.createElement("img");
    img.src = cleanUrl;
    img.alt = name ? `Foto de ${name}` : "Foto do aluno";
    img.referrerPolicy = "no-referrer";
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.objectFit = "cover";
    img.style.display = "block";

    img.addEventListener("error", () => {
        element.innerHTML = "";
        element.textContent = getInitial(name);
    });

    element.appendChild(img);
}

function renderMyEvolution() {
    const user = getCurrentUser();
    const headerActions = document.getElementById("evoHeaderActions");
    const userArea = document.getElementById("evoUserArea");
    const guestBanner = document.getElementById("evoGuestBanner");
    const mySection = document.getElementById("evoMySection");

    const isLoggedIn = Boolean(user);

    if (headerActions) headerActions.classList.toggle("hidden", isLoggedIn);
    if (userArea) userArea.classList.toggle("hidden", !isLoggedIn);
    if (guestBanner) guestBanner.classList.toggle("hidden", isLoggedIn);
    if (mySection) mySection.classList.toggle("hidden", !isLoggedIn);

    if (!user) return;

    const headerName = document.getElementById("evoHeaderUserName");
    if (headerName) headerName.textContent = user.name.split(" ")[0];
    setAvatar(document.getElementById("evoHeaderAvatar"), user.name, user.avatar);
    setAvatar(document.getElementById("evoMyAvatar"), user.name, user.avatar);

    const progress = user.progress || createDefaultProgress();
    const total = progress.totalLessons || 12;
    const completed = Math.min(progress.completedLessons || 0, total);
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    document.getElementById("evoMyName").textContent = user.name;
    document.getElementById("evoMyEmail").textContent = user.email;
    document.getElementById("evoMyInstrument").textContent = `Instrumento: ${progress.instrument}`;
    document.getElementById("evoMyPercent").textContent = `${percent}%`;
    document.getElementById("evoMyBarFill").style.width = `${percent}%`;
    document.getElementById("evoMyLessonsCount").textContent = `${completed} de ${total} aulas concluídas`;

    document.getElementById("evoMyMinutes").textContent = `${progress.studyMinutes || 0} min`;
    document.getElementById("evoMyStreak").textContent = `${progress.streakDays || 0} dias`;
    document.getElementById("evoMyLevel").textContent = progress.level || "Iniciante";

    const listEl = document.getElementById("evoMyLessonsList");
    listEl.innerHTML = "";
    const lessons = Array.isArray(progress.recentLessons) && progress.recentLessons.length
        ? progress.recentLessons
        : ["Nenhuma aula registrada ainda"];

    lessons.forEach((lesson) => {
        const li = document.createElement("li");
        li.textContent = lesson;
        listEl.appendChild(li);
    });

    const completeBtn = document.getElementById("evoCompleteBtn");
    if (completeBtn) {
        completeBtn.disabled = completed >= total;
        completeBtn.innerHTML = completed >= total
            ? "Trilha concluída 🎉"
            : "Concluir próxima aula <span>+1</span>";
    }
}

function renderStudentsDirectory() {
    const grid = document.getElementById("studentsGrid");
    if (!grid) return;

    const users = getUsers();
    const currentUser = getCurrentUser();
    grid.innerHTML = "";

    users.forEach((person) => {
        const progress = person.progress || createDefaultProgress();
        const total = progress.totalLessons || 12;
        const completed = Math.min(progress.completedLessons || 0, total);
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        const isCurrent = currentUser && currentUser.email.toLowerCase() === person.email.toLowerCase();

        const card = document.createElement("article");
        card.className = `student-card ${isCurrent ? "student-card-me" : ""}`;

        card.innerHTML = `
            <div class="student-card-head">
                <span class="user-avatar student-avatar"></span>
                <div class="student-meta">
                    <div class="student-name-row">
                        <strong>${person.name}</strong>
                        ${isCurrent ? '<span class="student-you-badge">Você</span>' : ""}
                    </div>
                    <small>${progress.instrument} • ${progress.level || "Iniciante"}</small>
                </div>
            </div>

            <div class="student-progress-wrap">
                <div class="progress-meta">
                    <span>${completed}/${total} aulas</span>
                    <strong>${percent}%</strong>
                </div>
                <div class="progress-bar-track">
                    <div class="progress-bar-fill" style="width: ${percent}%"></div>
                </div>
            </div>

            <div class="student-stats-row">
                <span>⏱ ${progress.studyMinutes || 0} min</span>
                <span>🔥 ${progress.streakDays || 0} dias</span>
            </div>
        `;

        const avatarEl = card.querySelector(".student-avatar");
        setAvatar(avatarEl, person.name, person.avatar);

        grid.appendChild(card);
    });
}

const evoCompleteBtn = document.getElementById("evoCompleteBtn");
if (evoCompleteBtn) {
    evoCompleteBtn.addEventListener("click", () => {
        const currentUser = getCurrentUser();
        if (!currentUser) return;

        const users = getUsers();
        const idx = users.findIndex((u) => u.email.toLowerCase() === currentUser.email.toLowerCase());
        if (idx < 0) return;

        const p = users[idx].progress || createDefaultProgress();
        const total = p.totalLessons || 12;
        if ((p.completedLessons || 0) >= total) return;

        p.completedLessons = (p.completedLessons || 0) + 1;
        p.studyMinutes = (p.studyMinutes || 0) + 25;
        p.recentLessons = [
            `Aula ${p.completedLessons}: Prática guiada de ${p.instrument.toLowerCase()}`,
            ...(p.recentLessons || [])
        ].slice(0, 4);

        if (p.completedLessons >= 9) {
            p.level = "Avançado";
        } else if (p.completedLessons >= 5) {
            p.level = "Intermediário";
        }

        users[idx].progress = p;
        saveUsers(users);
        renderMyEvolution();
        renderStudentsDirectory();
    });
}

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

initUsersFromJson().then(() => {
    renderMyEvolution();
    renderStudentsDirectory();
});
