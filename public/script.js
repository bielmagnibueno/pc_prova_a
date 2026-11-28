const modal = document.getElementById("authModal");
const openLogin = document.getElementById("openLogin");
const openRegister = document.getElementById("openRegister");
const communityRegister = document.getElementById("communityRegister");
const closeModal = document.getElementById("closeModal");
const switchAuth = document.getElementById("switchAuth");
const authForm = document.getElementById("authForm");
const navigation = document.getElementById("navigation");
const menuToggle = document.getElementById("menuToggle");

const headerActions = document.getElementById("headerActions");
const userArea = document.getElementById("userArea");
const userProfileButton = document.getElementById("userProfileButton");
const profileMenu = document.getElementById("profileMenu");
const logoutButton = document.getElementById("logoutButton");

const progressModal = document.getElementById("progressModal");
const openProgressButton = document.getElementById("openProgressButton");
const closeProgressModal = document.getElementById("closeProgressModal");
const completeLessonBtn = document.getElementById("completeLessonBtn");

const USERS_KEY = "musiclab_users_v1";
const SESSION_KEY = "musiclab_session_v1";
let currentMode = "login";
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

async function initUsersFromJson() {
    const stored = getStoredUsers();

    try {
        const response = await fetch("./users.json");
        if (response.ok) {
            const data = await response.json();
            const jsonUsers = Array.isArray(data.users) ? data.users : [];
            const merged = [...jsonUsers];

            stored.forEach((localUser) => {
                const index = merged.findIndex(
                    (u) => u.email.toLowerCase() === localUser.email.toLowerCase()
                );
                if (index >= 0) {
                    merged[index] = {
                        ...merged[index],
                        ...localUser,
                        avatar: localUser.avatar || merged[index].avatar || "",
                        progress: {
                            ...createDefaultProgress(merged[index].progress?.instrument),
                            ...(merged[index].progress || {}),
                            ...(localUser.progress || {})
                        }
                    };
                } else {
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
    } catch (err) {
        console.warn("Aviso ao ler users.json:", err);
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

    element.textContent = "";
    element.style.backgroundImage = "";

    const cleanUrl = (avatarUrl || "").trim();
    if (!cleanUrl) {
        element.textContent = getInitial(name);
        return;
    }

    const img = document.createElement("img");
    img.src = cleanUrl;
    img.alt = name ? `Foto de ${name}` : "Foto do aluno";
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.objectFit = "cover";
    img.style.display = "block";

    img.addEventListener("error", () => {
        element.innerHTML = "";
        element.textContent = getInitial(name);
    });

    element.innerHTML = "";
    element.appendChild(img);
}

function updateHeader() {
    const user = getCurrentUser();
    const isLoggedIn = Boolean(user);

    if (headerActions) headerActions.classList.toggle("hidden", isLoggedIn);
    if (userArea) userArea.classList.toggle("hidden", !isLoggedIn);

    if (user) {
        const headerUserName = document.getElementById("headerUserName");
        const menuUserName = document.getElementById("menuUserName");
        const menuUserEmail = document.getElementById("menuUserEmail");

        if (headerUserName) headerUserName.textContent = user.name.split(" ")[0];
        if (menuUserName) menuUserName.textContent = user.name;
        if (menuUserEmail) menuUserEmail.textContent = user.email;
        setAvatar(document.getElementById("headerAvatar"), user.name, user.avatar);
        setAvatar(document.getElementById("menuAvatar"), user.name, user.avatar);
    }
}

function renderProgressModal() {
    const user = getCurrentUser();
    if (!user) return;

    const progress = user.progress || createDefaultProgress();
    const completed = Math.min(progress.completedLessons || 0, progress.totalLessons || 12);
    const total = progress.totalLessons || 12;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    setAvatar(document.getElementById("progressAvatar"), user.name, user.avatar);
    document.getElementById("progressTitle").textContent = `Evolução de ${user.name.split(" ")[0]}`;
    document.getElementById("progressSubtitle").textContent = `${user.name} • ${user.email}`;
    document.getElementById("progressInstrument").textContent = `Instrumento: ${progress.instrument}`;
    document.getElementById("progressPercent").textContent = `${percent}%`;
    document.getElementById("progressBarFill").style.width = `${percent}%`;
    document.getElementById("progressLessonsCount").textContent = `${completed} de ${total} aulas concluídas`;

    document.getElementById("progressMinutes").textContent = `${progress.studyMinutes || 0} min`;
    document.getElementById("progressStreak").textContent = `${progress.streakDays || 0} dias`;
    document.getElementById("progressLevel").textContent = progress.level || "Iniciante";

    const listEl = document.getElementById("progressLessonsList");
    listEl.innerHTML = "";
    const lessons = Array.isArray(progress.recentLessons) && progress.recentLessons.length
        ? progress.recentLessons
        : ["Nenhuma aula registrada ainda"];

    lessons.forEach((lesson) => {
        const li = document.createElement("li");
        li.textContent = lesson;
        listEl.appendChild(li);
    });

    completeLessonBtn.disabled = completed >= total;
    completeLessonBtn.innerHTML = completed >= total
        ? "Trilha concluída 🎉"
        : "Concluir próxima aula <span>+1</span>";
}

function openProgressPanel() {
    const user = getCurrentUser();
    if (!user) {
        showModal("login");
        return;
    }
    if (profileMenu) profileMenu.classList.add("hidden");
    if (userProfileButton) userProfileButton.setAttribute("aria-expanded", "false");
    renderProgressModal();
    if (progressModal) {
        progressModal.classList.add("show");
        progressModal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    }
}

function closeProgressPanel() {
    if (!progressModal) return;
    progressModal.classList.remove("show");
    progressModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}

function showModal(mode) {
    currentMode = mode;
    const isRegister = mode === "register";

    const eyebrow = document.getElementById("authEyebrow");
    const title = document.getElementById("authTitle");
    const subtitle = document.getElementById("authSubtitle");
    const nameLabel = document.getElementById("nameLabel");
    const userName = document.getElementById("userName");
    const userPassword = document.getElementById("userPassword");
    const authSubmit = document.getElementById("authSubmit");
    const authSwitch = document.getElementById("authSwitch");
    const formMessage = document.getElementById("formMessage");

    if (eyebrow) eyebrow.textContent = isRegister ? "FAÇA PARTE DA COMUNIDADE" : "BEM-VINDO DE VOLTA";
    if (title) title.textContent = isRegister ? "Crie sua conta." : "Entre no seu ritmo.";
    if (subtitle) subtitle.textContent = isRegister
        ? "Preencha seus dados para começar sua jornada musical."
        : "Continue sua jornada musical de onde parou.";
    if (nameLabel) nameLabel.classList.toggle("hidden", !isRegister);
    if (userName) {
        userName.classList.toggle("hidden", !isRegister);
        userName.required = isRegister;
    }
    if (userPassword) userPassword.autocomplete = isRegister ? "new-password" : "current-password";
    if (authSubmit) authSubmit.innerHTML = isRegister
        ? "Criar minha conta <span>→</span>"
        : "Entrar na plataforma <span>→</span>";
    if (authSwitch && authSwitch.firstChild) {
        authSwitch.firstChild.textContent = isRegister ? "Já tem uma conta? " : "Ainda não tem conta? ";
    }
    if (switchAuth) switchAuth.textContent = isRegister ? "Entrar" : "Criar conta";
    if (formMessage) formMessage.textContent = "";
    if (authForm) authForm.reset();

    if (modal) {
        modal.classList.add("show");
        modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    }

    setTimeout(() => {
        const focusEl = isRegister ? document.getElementById("userName") : document.getElementById("userEmail");
        if (focusEl) focusEl.focus();
    }, 50);
}

function hideModal() {
    if (!modal) return;
    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}

if (openLogin) openLogin.addEventListener("click", () => showModal("login"));
if (openRegister) openRegister.addEventListener("click", () => showModal("register"));
if (communityRegister) communityRegister.addEventListener("click", () => showModal("register"));
if (closeModal) closeModal.addEventListener("click", hideModal);
if (switchAuth) switchAuth.addEventListener("click", () => showModal(currentMode === "login" ? "register" : "login"));

if (openProgressButton) openProgressButton.addEventListener("click", openProgressPanel);
if (closeProgressModal) closeProgressModal.addEventListener("click", closeProgressPanel);

if (completeLessonBtn) {
    completeLessonBtn.addEventListener("click", () => {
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
        renderProgressModal();
    });
}

if (modal) {
    modal.addEventListener("click", (event) => {
        if (event.target === modal) hideModal();
    });
}

if (progressModal) {
    progressModal.addEventListener("click", (event) => {
        if (event.target === progressModal) closeProgressPanel();
    });
}

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        hideModal();
        closeProgressPanel();
        hideInstrumentModal();
        hideTrackModal();
    }
});

if (authForm) {
    authForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const message = document.getElementById("formMessage");
        const name = document.getElementById("userName").value.trim();
        const email = document.getElementById("userEmail").value.trim().toLowerCase();
        const password = document.getElementById("userPassword").value;

        message.textContent = "Verificando...";
        document.getElementById("authSubmit").disabled = true;

        try {
            const users = getUsers();

            if (currentMode === "register") {
                if (name.length < 2) {
                    message.textContent = "Digite um nome com pelo menos 2 caracteres.";
                    return;
                }

                if (users.some((user) => user.email.toLowerCase() === email)) {
                    message.textContent = "Esse e-mail já está cadastrado. Tente entrar.";
                    return;
                }

                const newUser = {
                    id: Date.now(),
                    name,
                    email,
                    password,
                    avatar: "",
                    createdAt: new Date().toISOString(),
                    progress: createDefaultProgress("Violão")
                };

                users.push(newUser);
                saveUsers(users);

                localStorage.setItem(SESSION_KEY, JSON.stringify({
                    id: newUser.id,
                    name: newUser.name,
                    email: newUser.email,
                    avatar: newUser.avatar
                }));

                hideModal();
                updateHeader();
                openProgressPanel();
            } else {
                const foundUser = users.find(
                    (user) => user.email.toLowerCase() === email && user.password === password
                );

                if (!foundUser) {
                    message.textContent = "E-mail ou senha incorretos. Confira os dados ou crie uma conta.";
                    return;
                }

                localStorage.setItem(SESSION_KEY, JSON.stringify({
                    id: foundUser.id,
                    name: foundUser.name,
                    email: foundUser.email,
                    avatar: foundUser.avatar || ""
                }));

                hideModal();
                updateHeader();
                openProgressPanel();
            }
        } catch (error) {
            message.textContent = error.message || "Não foi possível concluir. Tente novamente.";
        } finally {
            document.getElementById("authSubmit").disabled = false;
        }
    });
}

if (userProfileButton) {
    userProfileButton.addEventListener("click", () => {
        const isOpening = profileMenu.classList.contains("hidden");
        profileMenu.classList.toggle("hidden", !isOpening);
        userProfileButton.setAttribute("aria-expanded", String(isOpening));
    });
}

if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        localStorage.removeItem(SESSION_KEY);
        if (profileMenu) profileMenu.classList.add("hidden");
        if (userProfileButton) userProfileButton.setAttribute("aria-expanded", "false");
        updateHeader();
    });
}

document.addEventListener("click", (event) => {
    if (userArea && !userArea.contains(event.target)) {
        if (profileMenu) profileMenu.classList.add("hidden");
        if (userProfileButton) userProfileButton.setAttribute("aria-expanded", "false");
    }
});

if (menuToggle) {
    menuToggle.addEventListener("click", () => {
        const isOpen = navigation.classList.toggle("open");
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.textContent = isOpen ? "×" : "☰";
    });
}

document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
        if (navigation) navigation.classList.remove("open");
        if (menuToggle) {
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.textContent = "☰";
        }
        document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
        link.classList.add("active");
    });
});

/* História e principais artistas por instrumento */
const INSTRUMENTS_DATA = {
    guitarra: {
        category: "01 / CORDAS",
        title: "Guitarra",
        image: "https://images.unsplash.com/photo-1516924962500-2b4b3b99ea02?w=700&h=700&fit=crop",
        history:
            "A guitarra elétrica surgiu entre as décadas de 1930 e 1950 a partir da necessidade de amplificar instrumentos de corda em big bands e clubes de jazz/blues. Com o corpo sólido e os captadores magnéticos, ganhou sustain, versatilidade e se tornou o símbolo central do rock, blues, fusion e música pop.",
        artists: [
            { name: "Slash", note: "Riffs marcantes e solos melódicos no hard rock" },
            { name: "Steve Vai", note: "Técnica avançada, alavanca e composições instrumentais" },
            { name: "Jimi Hendrix", note: "Revolução no timbre, feedback e expressão no palco" },
            { name: "B.B. King", note: "Phrasing vocalizado e vibrato clássico do blues" }
        ]
    },
    bateria: {
        category: "02 / PERCUSSÃO",
        title: "Bateria",
        image: "https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=700&h=700&fit=crop",
        history:
            "A bateria moderna nasceu no início do século XX nos Estados Unidos, reunindo bumbo, caixa, tons e pratos para que um único músico pudesse sustentar o pulso rítmico no jazz e na dança. Com o tempo, adaptou-se a estilos como rock, funk, samba, MPB e metal.",
        artists: [
            { name: "John Bonham", note: "Peso, groove e dinâmica no rock" },
            { name: "Buddy Rich", note: "Velocidade, precisão e rudimentos no jazz" },
            { name: "Eloy Casagrande", note: "Potência, técnica e musicalidade na bateria contemporânea" },
            { name: "Stewart Copeland", note: "Levadas criativas e uso marcante do chimbal" }
        ]
    },
    teclado: {
        category: "03 / TECLAS",
        title: "Teclado",
        image: "img/teclado.jpg",
        history:
            "Herdeiro do órgão e do piano, o teclado eletrônico ganhou força a partir dos anos 1960 e 1970 com sintetizadores e arranjadores portáteis. Permite explorar timbres de piano, órgão, cordas, pads e sons eletrônicos em bandas, estúdios e produções solo.",
        artists: [
            { name: "Herbie Hancock", note: "Harmonia sofisticada entre jazz, funk e sintetizadores" },
            { name: "Chick Corea", note: "Virtuosismo e criatividade na música de fusão" },
            { name: "Jordan Rudess", note: "Técnica de ponta e texturas modernas" },
            { name: "Stevie Wonder", note: "Groove, arranjos e uso expressivo de teclados e synths" }
        ]
    },
    violao: {
        category: "04 / CORDAS",
        title: "Violão",
        image: "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=900&h=700&fit=crop",
        history:
            "O violão moderno evoluiu de instrumentos antigos de cordas dedilhadas como o alaúde e a vihuela, consolidando-se com cordas de náilon para música erudita e popular, e com cordas de aço no folk, country e pop. É um dos instrumentos mais completos para harmonia, melodia e acompanhamento.",
        artists: [
            { name: "João Gilberto", note: "Batida essencial e revolução da bossa nova" },
            { name: "Baden Powell", note: "União entre harmonia erudita e samba no violão" },
            { name: "Tommy Emmanuel", note: "Fingerstyle percussivo e arranjos solo complexos" },
            { name: "Yamandu Costa", note: "Expressividade e virtuosismo no violão de 7 cordas" }
        ]
    },
    contrabaixo: {
        category: "05 / CORDAS",
        title: "Contrabaixo",
        image: "img/baixo.png",
        history:
            "O contrabaixo elétrico surgiu no início dos anos 1950 como alternativa mais portátil e precisa ao contrabaixo acústico em palcos amplificados. Ele faz a ponte entre harmonia e ritmo, dando peso e movimento às linhas de groove.",
        artists: [
            { name: "Jaco Pastorius", note: "Revolução no baixo fretless e linhas melódicas" },
            { name: "Flea", note: "Energia, slap e criatividade no rock e funk" },
            { name: "Marcus Miller", note: "Slap refinado, groove e timbre característico" },
            { name: "Paul McCartney", note: "Linhas de baixo melódicas e cantáveis na música pop/rock" }
        ]
    },
    violino: {
        category: "06 / CORDAS",
        title: "Violino",
        image: "img/violino.jpg",
        history:
            "Desenvolvido na Itália no século XVI, o violino tornou-se peça central da música de câmara e da orquestra sinfônica por sua projeção e capacidade expressiva próxima à voz humana. Hoje também marca presença no jazz, folk, música celta e trilhas modernas.",
        artists: [
            { name: "Niccolò Paganini", note: "Marco histórico do virtuosismo no violino" },
            { name: "Itzhak Perlman", note: "Som caloroso e interpretação clássica de referência" },
            { name: "Stéphane Grappelli", note: "Improvisação icônica no jazz cigano" },
            { name: "Lindsey Stirling", note: "Violino contemporâneo com arranjos modernos e performance" }
        ]
    }
};

const instrumentModal = document.getElementById("instrumentModal");
const closeInstrumentModal = document.getElementById("closeInstrumentModal");
const instrumentGoLessons = document.getElementById("instrumentGoLessons");

function openInstrumentModal(instrumentKey) {
    const data = INSTRUMENTS_DATA[instrumentKey];
    if (!data || !instrumentModal) return;

    const imgEl = document.getElementById("instrumentModalImg");
    const catEl = document.getElementById("instrumentModalCategory");
    const titleEl = document.getElementById("instrumentModalTitle");
    const historyEl = document.getElementById("instrumentModalHistory");
    const artistsEl = document.getElementById("instrumentModalArtists");

    if (imgEl) {
        imgEl.src = data.image;
        imgEl.alt = data.title;
    }
    if (catEl) catEl.textContent = data.category;
    if (titleEl) titleEl.textContent = data.title;
    if (historyEl) historyEl.textContent = data.history;

    if (artistsEl) {
        artistsEl.innerHTML = "";
        data.artists.forEach((artist) => {
            const li = document.createElement("li");
            li.innerHTML = `<strong>${artist.name}</strong><span>${artist.note}</span>`;
            artistsEl.appendChild(li);
        });
    }

    instrumentModal.classList.add("show");
    instrumentModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}

function hideInstrumentModal() {
    if (!instrumentModal) return;
    instrumentModal.classList.remove("show");
    instrumentModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}

document.querySelectorAll(".instrument-card[data-instrument]").forEach((card) => {
    const key = card.getAttribute("data-instrument");

    card.addEventListener("click", (event) => {
        event.preventDefault();
        openInstrumentModal(key);
    });

    card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openInstrumentModal(key);
        }
    });
});

if (closeInstrumentModal) {
    closeInstrumentModal.addEventListener("click", hideInstrumentModal);
}

if (instrumentGoLessons) {
    instrumentGoLessons.addEventListener("click", () => {
        hideInstrumentModal();
    });
}

if (instrumentModal) {
    instrumentModal.addEventListener("click", (event) => {
        if (event.target === instrumentModal) hideInstrumentModal();
    });
}

/* Trilhas de aprendizagem com 4 passos, aulas por instrumento e progresso individual por e-mail */
const INSTRUMENT_STARTER_VIDEOS = {
    guitarra: {
        label: "Guitarra",
        title: "Guitar for Beginners 1 - How to Start? (Você Pode Tocar)",
        url: "https://www.youtube.com/watch?v=X3182sxwuuU"
    },
    bateria: {
        label: "Bateria",
        title: "Como Tocar Bateria do Zero (Bruno de Césaro)",
        url: "https://www.youtube.com/watch?v=ZH7EQFFEy2o"
    },
    teclado: {
        label: "Teclado",
        title: "Como tocar Teclado do ZERO - Aula 1 (Descomplicando a Música)",
        url: "https://www.youtube.com/watch?v=jRTU59RMbYI"
    },
    violao: {
        label: "Violão",
        title: "Primeira Aula de Violão Para Iniciantes (Paulo Sousa)",
        url: "https://www.youtube.com/watch?v=2TD3u30oQtM"
    },
    contrabaixo: {
        label: "Contrabaixo",
        title: "CONTRABAIXO para INICIANTES do ZERO - Aula 1 (ToqueMaisBaixo)",
        url: "https://www.youtube.com/watch?v=Rlv2eXNVbFY"
    },
    violino: {
        label: "Violino",
        title: "Como Tocar Violino - 1ª Aula (Como Tocar Violino)",
        url: "https://www.youtube.com/watch?v=AVplouOSAy8"
    }
};

const LEARNING_TRACKS_DATA = {
    "primeiros-passos": {
        tag: "COMECE AQUI",
        title: "Primeiros passos",
        summary: "O que fazer no início para pegar no instrumento certo, ajustar a postura e criar rotina.",
        lessons: [
            {
                id: "primeiros-passos-1",
                title: "01. Conheça as partes e o funcionamento",
                action: "O que fazer: identifique onde sai o som, onde afinar e onde apoiar as mãos antes de tocar.",
                linkLabel: "Ver aula de iniciante",
                url: "https://www.youtube.com/watch?v=2TD3u30oQtM",
                minutes: 10
            },
            {
                id: "primeiros-passos-2",
                title: "02. Postura e posição sem tensão",
                action: "O que fazer: sente com a coluna alinhada, ombros soltos e ajuste a altura do instrumento para não forçar punhos.",
                linkLabel: "Aula de bateria do zero",
                url: "https://www.youtube.com/watch?v=ZH7EQFFEy2o",
                minutes: 12
            },
            {
                id: "primeiros-passos-3",
                title: "03. Afinação e primeiro contato com o som",
                action: "O que fazer: confira a afinação antes de começar e tire notas limpas, uma de cada vez, ouvindo o timbre.",
                linkLabel: "Aula de teclado do zero",
                url: "https://www.youtube.com/watch?v=jRTU59RMbYI",
                minutes: 10
            },
            {
                id: "primeiros-passos-4",
                title: "04. Rotina curta de 15 minutos",
                action: "O que fazer: reserve 15 minutos por dia no mesmo horário e anote o que treinou para manter constância.",
                linkLabel: "Aula de baixo do zero",
                url: "https://www.youtube.com/watch?v=Rlv2eXNVbFY",
                minutes: 15
            }
        ],
        tip: "Na primeira semana, foque em tirar som limpo e confortável em vez de tentar correr com músicas difíceis."
    },
    "teoria-musical": {
        tag: "FUNDAMENTOS",
        title: "Teoria musical",
        summary: "O que estudar para entender notas, ritmo, escalas e acordes aplicando direto no instrumento.",
        lessons: [
            {
                id: "teoria-musical-1",
                title: "01. Notas musicais e localização",
                action: "O que fazer: fale o nome das notas em voz alta e encontre onde elas se repetem no seu instrumento.",
                linkLabel: "Aula de teclado iniciante",
                url: "https://www.youtube.com/watch?v=jRTU59RMbYI",
                minutes: 15
            },
            {
                id: "teoria-musical-2",
                title: "02. Ritmo, pulso e compasso",
                action: "O que fazer: bata o pé ou conte o tempo junto com a música antes de tentar acompanhar com o instrumento.",
                linkLabel: "Aula de bateria iniciante",
                url: "https://www.youtube.com/watch?v=hKYoDVZIevY",
                minutes: 15
            },
            {
                id: "teoria-musical-3",
                title: "03. Escalas e intervalos",
                action: "O que fazer: toque a escala maior subindo e descendo devagar, percebendo a distância entre cada nota.",
                linkLabel: "Aula de violino iniciante",
                url: "https://www.youtube.com/watch?v=AVplouOSAy8",
                minutes: 20
            },
            {
                id: "teoria-musical-4",
                title: "04. Acordes e harmonia básica",
                action: "O que fazer: monte acordes simples, toque cada nota separado para ver se não abafa e treine transições.",
                linkLabel: "Aula de violão iniciante",
                url: "https://www.youtube.com/watch?v=2TD3u30oQtM",
                minutes: 18
            }
        ],
        tip: "Nunca estude teoria só no papel: teste cada conceito no instrumento logo em seguida para fixar o som."
    },
    "exercicios-praticos": {
        tag: "MÃO NA MASSA",
        title: "Exercícios práticos",
        summary: "O que praticar no dia a dia para ganhar coordenação, precisão rítmica e segurança.",
        lessons: [
            {
                id: "exercicios-praticos-1",
                title: "01. Aquecimento e independência",
                action: "O que fazer: faça exercícios lentos de coordenação por 3 a 5 minutos mantendo os dedos relaxados.",
                linkLabel: "Aula de guitarra iniciante",
                url: "https://www.youtube.com/watch?v=X3182sxwuuU",
                minutes: 12
            },
            {
                id: "exercicios-praticos-2",
                title: "02. Prática com metrônomo",
                action: "O que fazer: ligue o metrônomo num tempo confortável e só suba a velocidade quando acertar sem travar.",
                linkLabel: "Aula de bateria do zero",
                url: "https://www.youtube.com/watch?v=ZH7EQFFEy2o",
                minutes: 15
            },
            {
                id: "exercicios-praticos-3",
                title: "03. Trocas limpas e levada contínua",
                action: "O que fazer: repita a mudança entre dois acordes ou batidas por 2 minutos sem parar o pulso.",
                linkLabel: "Aula de contrabaixo iniciante",
                url: "https://www.youtube.com/watch?v=f-uKfY1ngkY",
                minutes: 15
            },
            {
                id: "exercicios-praticos-4",
                title: "04. Percepção e tocar junto com áudio",
                action: "O que fazer: coloque uma base ou música simples e tente acompanhar o pulso e as notas principais.",
                linkLabel: "Aula de violino do zero",
                url: "https://www.youtube.com/watch?v=-zOkLrNl0Ew",
                minutes: 15
            }
        ],
        tip: "Velocidade vem com o tempo: tocar devagar e certo constrói memória muscular muito mais rápido."
    }
};

const trackModal = document.getElementById("trackModal");
const closeTrackModal = document.getElementById("closeTrackModal");
const trackCompleteBtn = document.getElementById("trackCompleteBtn");
const trackInstrumentSelect = document.getElementById("trackInstrumentSelect");
let activeTrackKey = null;

function normalizeInstrumentKey(instrumentName) {
    const raw = (instrumentName || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (raw.includes("guit")) return "guitarra";
    if (raw.includes("bat")) return "bateria";
    if (raw.includes("tecl")) return "teclado";
    if (raw.includes("baix")) return "contrabaixo";
    if (raw.includes("violon")) return "violino";
    return "violao";
}

function updateTrackInstrumentLink(instKey) {
    const info = INSTRUMENT_STARTER_VIDEOS[instKey] || INSTRUMENT_STARTER_VIDEOS.violao;
    const linkEl = document.getElementById("trackInstrumentVideoLink");
    const labelEl = document.getElementById("trackInstrumentVideoLabel");

    if (linkEl) {
        linkEl.href = info.url;
        linkEl.title = info.title;
    }
    if (labelEl) {
        labelEl.textContent = info.label;
    }
}

function getCompletedStepIdsForUser(user) {
    if (!user || !user.progress || !Array.isArray(user.progress.completedStepIds)) {
        return [];
    }
    return user.progress.completedStepIds;
}

function markStepAsCompletedForCurrentUser(stepItem, selectedInst, trackTitle) {
    const statusEl = document.getElementById("trackStatusMsg");
    const currentUser = getCurrentUser();

    if (!currentUser) {
        if (statusEl) {
            statusEl.textContent = "Faça login com um dos e-mails cadastrados para avançar seu progresso.";
        }
        return false;
    }

    const users = getUsers();
    const idx = users.findIndex((u) => u.email.toLowerCase() === currentUser.email.toLowerCase());
    if (idx < 0) return false;

    const p = {
        ...createDefaultProgress(selectedInst),
        ...(users[idx].progress || {})
    };

    const doneIds = Array.isArray(p.completedStepIds) ? [...p.completedStepIds] : [];
    if (stepItem && stepItem.id && doneIds.includes(stepItem.id)) {
        if (statusEl) {
            statusEl.textContent = `"${stepItem.title}" já está concluído para ${currentUser.name.split(" ")[0]}.`;
        }
        return false;
    }

    if (stepItem && stepItem.id) {
        doneIds.push(stepItem.id);
    }
    p.completedStepIds = doneIds;

    const total = p.totalLessons || 12;
    p.completedLessons = Math.min((p.completedLessons || 0) + 1, total);
    p.studyMinutes = (p.studyMinutes || 0) + (stepItem?.minutes || 15);

    const historyEntry = stepItem
        ? `${trackTitle} • ${stepItem.title} (${selectedInst})`
        : `${trackTitle} (${selectedInst}): prática concluída`;

    p.recentLessons = [
        historyEntry,
        ...(Array.isArray(p.recentLessons) ? p.recentLessons : [])
    ].slice(0, 4);

    if (p.completedLessons >= 9) {
        p.level = "Avançado";
    } else if (p.completedLessons >= 5) {
        p.level = "Intermediário";
    }

    users[idx].progress = p;
    saveUsers(users);
    renderProgressModal();

    if (statusEl) {
        statusEl.textContent = `Progresso atualizado para ${currentUser.name} (${p.completedLessons}/${total} aulas)!`;
    }
    return true;
}

function renderTrackLessons() {
    const data = LEARNING_TRACKS_DATA[activeTrackKey];
    const listEl = document.getElementById("trackLessonsList");
    if (!data || !listEl) return;

    const currentUser = getCurrentUser();
    const doneIds = getCompletedStepIdsForUser(currentUser);
    const selectedInst = INSTRUMENT_STARTER_VIDEOS[trackInstrumentSelect?.value]?.label || "Violão";

    listEl.innerHTML = "";
    data.lessons.forEach((item) => {
        const isDone = doneIds.includes(item.id);
        const li = document.createElement("li");
        li.className = isDone ? "track-step-done" : "";

        li.innerHTML = `
            <div class="track-step-head">
                <strong>${item.title}</strong>
                <div class="track-step-actions">
                    <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="track-yt-link">${item.linkLabel} ↗</a>
                    <button type="button" class="track-step-check ${isDone ? "done" : ""}" data-step-id="${item.id}">
                        ${isDone ? "Concluído ✓" : "Concluir passo"}
                    </button>
                </div>
            </div>
            <p class="track-step-action">${item.action}</p>
        `;

        const checkBtn = li.querySelector(".track-step-check");
        if (checkBtn) {
            checkBtn.addEventListener("click", () => {
                const updated = markStepAsCompletedForCurrentUser(item, selectedInst, data.title);
                if (updated) {
                    renderTrackLessons();
                }
            });
        }

        listEl.appendChild(li);
    });
}

function openTrackModal(trackKey) {
    const data = LEARNING_TRACKS_DATA[trackKey];
    if (!data || !trackModal) return;

    activeTrackKey = trackKey;
    document.getElementById("trackModalTag").textContent = data.tag;
    document.getElementById("trackModalTitle").textContent = data.title;
    document.getElementById("trackModalSummary").textContent = data.summary;
    document.getElementById("trackTipText").textContent = data.tip;
    document.getElementById("trackStatusMsg").textContent = "";

    const currentUser = getCurrentUser();
    const defaultInstKey = normalizeInstrumentKey(currentUser?.progress?.instrument || "violao");
    if (trackInstrumentSelect) {
        trackInstrumentSelect.value = defaultInstKey;
    }
    updateTrackInstrumentLink(defaultInstKey);
    renderTrackLessons();

    trackModal.classList.add("show");
    trackModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}

function hideTrackModal() {
    if (!trackModal) return;
    trackModal.classList.remove("show");
    trackModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}

if (trackInstrumentSelect) {
    trackInstrumentSelect.addEventListener("change", () => {
        updateTrackInstrumentLink(trackInstrumentSelect.value);
        renderTrackLessons();
    });
}

document.querySelectorAll(".learning-card[data-track]").forEach((card) => {
    const key = card.getAttribute("data-track");

    card.addEventListener("click", (event) => {
        event.preventDefault();
        openTrackModal(key);
    });

    card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openTrackModal(key);
        }
    });
});

if (closeTrackModal) {
    closeTrackModal.addEventListener("click", hideTrackModal);
}

if (trackModal) {
    trackModal.addEventListener("click", (event) => {
        if (event.target === trackModal) hideTrackModal();
    });
}

if (trackCompleteBtn) {
    trackCompleteBtn.addEventListener("click", () => {
        const data = LEARNING_TRACKS_DATA[activeTrackKey];
        if (!data) return;

        const currentUser = getCurrentUser();
        const doneIds = getCompletedStepIdsForUser(currentUser);
        const nextStep = data.lessons.find((step) => !doneIds.includes(step.id)) || data.lessons[0];
        const selectedInst = INSTRUMENT_STARTER_VIDEOS[trackInstrumentSelect?.value]?.label || "Violão";

        const updated = markStepAsCompletedForCurrentUser(nextStep, selectedInst, data.title);
        if (updated) {
            renderTrackLessons();
        }
    });
}

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

initUsersFromJson().then(() => {
    updateHeader();
});
