"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_KEYS = {
        user: "legalese_current_user",
        docs: "legalese_user_docs",
        requests: "legalese_requests",
        proApproved: "legalese_pending_pro_approved"
    };

    const FIXED_SERVICE_FEE = 100;

    const ROLE_LABELS = {
        user: "User / Student",
        professional: "Legal Attestor",
        admin: "Administrator"
    };

    const ROLE_DASHBOARD_MAP = {
        user: "user-dashboard",
        professional: "professional-dashboard",
        admin: "admin-dashboard"
    };

    const TAB_TO_FORM_ID = {
        "affidavit-form": "formAffidavit",
        "undertaking-form": "formUndertaking",
        "declaration-form": "formDeclaration",
        "student-form": "formStudent"
    };

    const FORM_TO_TAB_ID = {
        formAffidavit: "affidavit-form",
        formUndertaking: "undertaking-form",
        formDeclaration: "declaration-form",
        formStudent: "student-form"
    };

    const FORM_TO_REQUEST_TYPE = {
        formAffidavit: "Affidavit",
        formUndertaking: "Undertaking",
        formDeclaration: "Declaration",
        formStudent: "Student Document"
    };

    const SAMPLE_DOC_DATA = {
        formAffidavit: {
            fullName: "Muhammad Hamza Zohaib Khan",
            fatherName: "Zohaib Khan Niazi",
            cnic: "38302-4829104-1",
            address: "Mohallah Muslimabad, Mianwali, Punjab",
            purpose:
                "I hereby affirm that my original SSC & HSSC educational certificates are genuine, unencumbered, and submitted solely for university enrollment verification.",
            date: getTodayISO()
        },
        formUndertaking: {
            studentName: "Ayesha Tariq",
            fatherName: "Tariq Mehmood",
            institution: "University of Mianwali",
            program: "BS Computer Science (BCS-F24-M45)",
            purpose:
                "Provisional admission undertaking pending verification of final semester transcript within 30 days.",
            date: getTodayISO()
        },
        formDeclaration: {
            fullName: "Bilal Ahmed",
            cnic: "38302-9910422-3",
            address: "House 14, Street 3, Sargodha Road, Mianwali",
            declarationDetails:
                "I solemnly declare that I am currently not employed in any government or private organization and am a full-time student applying for need-based educational support.",
            date: getTodayISO()
        },
        formStudent: {
            fullName: "Sanaullah Khan",
            fatherName: "Hafeezullah Khan",
            institution: "University of Mianwali",
            purpose: "Scholarship Application",
            date: getTodayISO(),
            details:
                "I am enrolled in BS Software Engineering (Semester 4) with a CGPA of 3.72 and request consideration under the Merit & Need-Based Fee Support Program."
        }
    };

    const DEFAULT_SEED_REQUESTS = [
        {
            id: "LE-2026-101",
            name: "Muhammad Hamza",
            email: "hamza.student@umw.edu.pk",
            docType: "Affidavit",
            professional: "Adv. Tariq Mahmood",
            proFee: 500,
            serviceFee: 100,
            status: "Under Professional Review",
            stageIndex: 2,
            remarks:
                "Assigned to Adv. Tariq Mahmood for CNIC and sworn statement verification.",
            createdAt: "2026-11-24"
        },
        {
            id: "LE-2026-102",
            name: "Ayesha Tariq",
            email: "ayesha.cs@umw.edu.pk",
            docType: "Undertaking",
            professional: "Adv. Ayesha Siddiqui",
            proFee: 600,
            serviceFee: 100,
            status: "Corrections Required",
            stageIndex: 3,
            remarks:
                "Please include your exact University Roll Number in the undertaking statement.",
            createdAt: "2026-11-23"
        },
        {
            id: "LE-2026-103",
            name: "Bilal Ahmed",
            email: "bilal.ahmed@umw.edu.pk",
            docType: "Declaration",
            professional: "Adv. Tariq Mahmood",
            proFee: 500,
            serviceFee: 100,
            status: "Completed",
            stageIndex: 5,
            remarks:
                "Verified, digitally stamped, and ready for download or chamber collection.",
            createdAt: "2026-11-20"
        }
    ];

    function getTodayISO() {
        return new Date().toISOString().split("T")[0];
    }

    function escapeHTML(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function readStorage(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    }

    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (err) {
            console.warn(`Could not persist ${key}`, err);
        }
    }

    /* ==================== TOAST NOTIFICATIONS ==================== */

    function showMessage(message, type = "info") {
        const existing = document.getElementById("legalese-message");
        if (existing) existing.remove();

        const toast = document.createElement("div");
        toast.id = "legalese-message";
        toast.className = `toast-banner toast-${type}`;
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");

        const textSpan = document.createElement("span");
        textSpan.textContent = message;

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "toast-close";
        closeBtn.setAttribute("aria-label", "Dismiss notification");
        closeBtn.textContent = "×";
        closeBtn.addEventListener("click", () => toast.remove());

        toast.append(textSpan, closeBtn);
        document.body.appendChild(toast);

        clearTimeout(showMessage.timer);

        showMessage.timer = setTimeout(() => {
            toast.classList.add("toast-hiding");
            setTimeout(() => toast.remove(), 260);
        }, 4200);
    }

    /* ==================== FORM VALIDATION ==================== */

    function clearFormErrors(form) {
        if (!form) return;

        form.querySelectorAll(".input-invalid").forEach(el => {
            el.classList.remove("input-invalid");
        });

        form.querySelectorAll(".field-error").forEach(el => el.remove());
    }

    function validateFormInline(form) {
        if (!form) return false;

        clearFormErrors(form);

        let firstInvalid = null;
        const fields = form.querySelectorAll("input, select, textarea");

        fields.forEach(field => {
            if (field.disabled || field.closest(".hidden")) return;

            if (!field.checkValidity()) {
                field.classList.add("input-invalid");

                const errorMsg = document.createElement("small");
                errorMsg.className = "field-error";

                if (field.validity.valueMissing) {
                    errorMsg.textContent = "This field is required.";
                } else if (
                    field.validity.typeMismatch &&
                    field.type === "email"
                ) {
                    errorMsg.textContent = "Please enter a valid email address.";
                } else if (
                    field.validity.patternMismatch &&
                    field.classList.contains("cnic-input")
                ) {
                    errorMsg.textContent =
                        "Use format 12345-1234567-1 (13 digits).";
                } else if (field.validity.tooShort) {
                    errorMsg.textContent =
                        `Minimum ${field.minLength} characters required.`;
                } else {
                    errorMsg.textContent =
                        field.validationMessage || "Invalid value.";
                }

                const container =
                    field.closest(".form-group") || field.parentElement;

                container?.appendChild(errorMsg);

                if (!firstInvalid) firstInvalid = field;
            }
        });

        if (firstInvalid) {
            firstInvalid.focus();
            return false;
        }

        return true;
    }

    /* ==================== CNIC FORMATTING ==================== */

    document.addEventListener("input", e => {
        const target = e.target;

        if (!(target instanceof HTMLElement)) return;

        if (
            target.classList.contains("input-invalid") &&
            target.checkValidity?.()
        ) {
            target.classList.remove("input-invalid");
            target.closest(".form-group")
                ?.querySelector(".field-error")
                ?.remove();
        }

        if (
            target.classList.contains("cnic-input") &&
            target instanceof HTMLInputElement
        ) {
            const digits = target.value.replace(/\D/g, "").slice(0, 13);

            let formatted = digits;

            if (digits.length > 5 && digits.length <= 12) {
                formatted =
                    `${digits.slice(0, 5)}-${digits.slice(5)}`;
            } else if (digits.length > 12) {
                formatted =
                    `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
            }

            if (target.value !== formatted) {
                target.value = formatted;
            }
        }
    });

    /* ==================== MOBILE MENU ==================== */

    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");

    function closeMobileMenu() {
        if (!navLinks || !mobileMenuBtn) return;

        navLinks.classList.remove("show");
        mobileMenuBtn.setAttribute("aria-expanded", "false");
    }

    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("show");

            mobileMenuBtn.setAttribute(
                "aria-expanded",
                String(isOpen)
            );
        });

        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", closeMobileMenu);
        });
    }

    /* ==================== SCROLL SPY ==================== */

    const navAnchorLinks =
        document.querySelectorAll(".nav-links a.nav-link");

    const observedSections = Array.from(navAnchorLinks)
        .map(link => document.querySelector(link.getAttribute("href")))
        .filter(Boolean);

    if ("IntersectionObserver" in window && observedSections.length) {
        const spyObserver = new IntersectionObserver(
            entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const activeHref = `#${entry.target.id}`;

                        navAnchorLinks.forEach(link => {
                            link.classList.toggle(
                                "active",
                                link.getAttribute("href") === activeHref
                            );
                        });
                    }
                });
            },
            {
                rootMargin: "-30% 0px -55% 0px",
                threshold: 0.05
            }
        );

        observedSections.forEach(sec => spyObserver.observe(sec));
    }

    /* ==================== PASSWORD TOGGLE ==================== */

    document.querySelectorAll(".toggle-password-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const inputId = btn.getAttribute("data-target");
            const input = inputId
                ? document.getElementById(inputId)
                : null;

            if (!input) return;

            const isHidden = input.type === "password";
            input.type = isHidden ? "text" : "password";

            btn.textContent = isHidden ? "Hide" : "Show";
            btn.setAttribute(
                "aria-label",
                isHidden ? "Hide password" : "Show password"
            );
        });
    });

    /* ==================== AUTH PORTAL ==================== */

    const authTabBtns = document.querySelectorAll(".auth-tab-btn");
    const authPanels = document.querySelectorAll(".auth-panel");
    const authNav = document.getElementById("authNav");
    const mobileAuthSlot = document.getElementById("mobileAuthSlot");
    const activeSessionBanner =
        document.getElementById("activeSessionBanner");

    let currentUser = null;

    function switchAuthPanel(targetId) {
        authTabBtns.forEach(btn => {
            const isActive =
                btn.getAttribute("data-target") === targetId;

            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-selected", String(isActive));
        });

        authPanels.forEach(panel => {
            const isTarget = panel.id === targetId;

            panel.classList.toggle("hidden", !isTarget);
            panel.classList.toggle("active", isTarget);
        });
    }

    authTabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetId = btn.getAttribute("data-target");

            if (targetId) switchAuthPanel(targetId);
        });
    });

    function bindAuthJumpButtons(root = document) {
        root.querySelectorAll(".auth-jump-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const mode =
                    btn.getAttribute("data-auth-mode") || "loginPanel";

                switchAuthPanel(mode);
                closeMobileMenu();
            });
        });
    }

    bindAuthJumpButtons();

    function activateDashboard(dashId) {
        if (currentUser) {
            const allowed =
                ROLE_DASHBOARD_MAP[currentUser.role] || "user-dashboard";

            if (dashId !== allowed) {
                dashId = allowed;
            }
        }

        document.querySelectorAll(".dash-tab-btn").forEach(btn => {
            const isActive =
                btn.getAttribute("data-dash") === dashId;

            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-selected", String(isActive));
        });

        document.querySelectorAll(".dash-panel").forEach(panel => {
            panel.classList.toggle("active", panel.id === dashId);
        });
    }

    /* ==================== ROLE ACCESS ==================== */

    function applyDashboardRoleAccess(role) {
        const allowedDashId = role
            ? (ROLE_DASHBOARD_MAP[role] || "user-dashboard")
            : null;

        document.querySelectorAll(".dash-tab-btn").forEach(btn => {
            const btnDash = btn.getAttribute("data-dash");
            const isAllowed = !allowedDashId || btnDash === allowedDashId;

            btn.hidden = !isAllowed;

            btn.setAttribute(
                "aria-selected",
                String(isAllowed && btn.classList.contains("active"))
            );
        });

        document.querySelectorAll(".dash-panel").forEach(panel => {
            const isAllowed =
                !allowedDashId || panel.id === allowedDashId;

            panel.hidden = !isAllowed;
        });

        activateDashboard(allowedDashId || "user-dashboard");
    }

    function renderAuthContainers(userObj) {
        if (userObj) {
            const safeName = escapeHTML(userObj.name);
            const safeRole = escapeHTML(
                ROLE_LABELS[userObj.role] || "User"
            );

            const sessionMarkup = `
                <div class="user-pill">
                    <span>${safeName}</span>
                    <span class="role-tag">${safeRole}</span>
                </div>
                <button type="button"
                    class="btn btn-danger btn-sm js-logout-btn">
                    Logout
                </button>
            `;

            if (authNav) authNav.innerHTML = sessionMarkup;
            if (mobileAuthSlot) {
                mobileAuthSlot.innerHTML = sessionMarkup;
            }

            document.querySelectorAll(".js-logout-btn").forEach(btn => {
                btn.addEventListener("click", logoutUser);
            });
        } else {
            const guestDesktop = `
                <a href="#login"
                    class="btn btn-outline auth-jump-btn"
                    data-auth-mode="loginPanel">Login</a>
                <a href="#login"
                    class="btn btn-primary auth-jump-btn"
                    data-auth-mode="registerPanel">Register</a>
            `;

            const guestMobile = `
                <a href="#login"
                    class="btn btn-outline btn-sm auth-jump-btn"
                    data-auth-mode="loginPanel">Login</a>
                <a href="#login"
                    class="btn btn-primary btn-sm auth-jump-btn"
                    data-auth-mode="registerPanel">Register</a>
            `;

            if (authNav) {
                authNav.innerHTML = guestDesktop;
                bindAuthJumpButtons(authNav);
            }

            if (mobileAuthSlot) {
                mobileAuthSlot.innerHTML = guestMobile;
                bindAuthJumpButtons(mobileAuthSlot);
            }
        }
    }

    function setLoggedInUser(userObj) {
        currentUser = userObj;

        writeStorage(STORAGE_KEYS.user, userObj);
        renderAuthContainers(userObj);

        if (activeSessionBanner) {
            activeSessionBanner.innerHTML = `
                Logged in as <strong>${escapeHTML(userObj.name)}</strong>
                (<span style="color:#0284c7;font-weight:700;">
                    ${escapeHTML(ROLE_LABELS[userObj.role] || "User")}
                </span>)
                ·
                <button type="button"
                    class="btn btn-ghost btn-xs js-banner-logout">
                    Logout
                </button>
            `;

            activeSessionBanner
                .querySelector(".js-banner-logout")
                ?.addEventListener("click", logoutUser);
        }

        applyDashboardRoleAccess(userObj.role);

        if (userObj.role === "user") {
            const reqName = document.getElementById("request-name");
            const reqEmail = document.getElementById("request-email");

            if (reqName) reqName.value = userObj.name;
            if (reqEmail) reqEmail.value = userObj.email;
        }

        renderAllDashboards();
    }

    function logoutUser() {
        currentUser = null;
        sessionStorage.removeItem("legalese_token");

        try {
            localStorage.removeItem(STORAGE_KEYS.user);
        } catch (err) {
            console.warn("Could not clear session storage", err);
        }

        renderAuthContainers(null);
        if (activeSessionBanner) {
            activeSessionBanner.innerHTML =
                `Currently viewing in <strong>Guest Preview Mode</strong>. Log in above to load your personal workspace.`;
        }

        applyDashboardRoleAccess(null);
        renderAllDashboards();
        closeMobileMenu();

        showMessage("You have been logged out successfully.", "info");
    }

    /* ==================== LOGIN / QUICK LOGIN ==================== */

   
/* ==================== LOGIN / QUICK LOGIN ==================== */

const API_URL = "http://localhost:5000/api";

const loginForm = document.getElementById("loginForm");

loginForm?.addEventListener("submit", async e => {
    e.preventDefault();

    if (!validateFormInline(loginForm)) {
        showMessage("Please complete all required login fields.", "error");
        return;
    }

    const role = document.getElementById("login-role")?.value;
    const email = document.getElementById("login-email")?.value.trim();
    const password = document.getElementById("login-password")?.value;

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password, role })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        sessionStorage.setItem("legalese_token", data.token);

        const userObj = {
            name: data.user.full_name,
            email: data.user.email,
            role: data.user.role
        };

        setLoggedInUser(userObj);

        showMessage(
            `Welcome back, ${userObj.name}!`,
            "success"
        );

        document.getElementById("dashboards")
            ?.scrollIntoView({ behavior: "smooth" });

        loginForm.reset();

    } catch (error) {
        showMessage(error.message || "Could not connect to the server.", "error");
    }
});

// Quick-login buttons only fill the login form.
// They no longer bypass password verification.
document.querySelectorAll(".quick-login-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const role = btn.getAttribute("data-role") || "user";
        const email = btn.getAttribute("data-email") || "";

        const loginRoleEl = document.getElementById("login-role");
        const loginEmailEl = document.getElementById("login-email");

        if (loginRoleEl) loginRoleEl.value = role;
        if (loginEmailEl) loginEmailEl.value = email;

        showMessage(
            "Demo details filled. Enter your password and click Login.",
            "info"
        );

        document.getElementById("login-password")?.focus();
    });
});


    /* ==================== REGISTRATION ==================== */

    const registerRoleSelect = document.getElementById("register-role");
    const licenseFieldGroup = document.getElementById("licenseFieldGroup");
    const adminCodeGroup = document.getElementById("adminCodeGroup");
    const registerLicenseInput =
        document.getElementById("register-license");
    const registerAdminCodeInput =
        document.getElementById("register-admin-code");

    registerRoleSelect?.addEventListener("change", () => {
        const selectedRole = registerRoleSelect.value;

        licenseFieldGroup?.classList.toggle(
            "hidden",
            selectedRole !== "professional"
        );

        adminCodeGroup?.classList.toggle(
            "hidden",
            selectedRole !== "admin"
        );

        if (registerLicenseInput) {
            registerLicenseInput.required = selectedRole === "professional";
        }

        if (registerAdminCodeInput) {
            registerAdminCodeInput.required = selectedRole === "admin";
        }
    });

    const registerForm = document.getElementById("registerForm");

   
registerForm?.addEventListener("submit", async e => {
    e.preventDefault();

    if (!validateFormInline(registerForm)) {
        showMessage(
            "Please review the highlighted registration fields.",
            "error"
        );
        return;
    }

    const role = registerRoleSelect?.value || "user";

    const fullName =
        document.getElementById("register-name")?.value.trim();

    const email =
        document.getElementById("register-email")?.value.trim();

    const password =
        document.getElementById("register-password")?.value;

    const licenseNumber =
        registerLicenseInput?.value.trim() || "";

    if (role === "admin") {
        showMessage(
            "Administrator accounts cannot be created through public registration.",
            "error"
        );
        return;
    }

    try {
        const response = await fetch(`${API_URL}/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                full_name: fullName,
                email,
                password,
                role,
                license_number: licenseNumber
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed.");
        }

        sessionStorage.setItem("legalese_token", data.token);

        const newUser = {
            name: data.user.full_name,
            email: data.user.email,
            role: data.user.role
        };

        setLoggedInUser(newUser);

        registerForm.reset();

        licenseFieldGroup?.classList.add("hidden");
        adminCodeGroup?.classList.add("hidden");

        showMessage(
            `Account created successfully! Welcome, ${newUser.name}.`,
            "success"
        );

        document.getElementById("dashboards")
            ?.scrollIntoView({ behavior: "smooth" });

    } catch (error) {
        showMessage(
            error.message || "Could not connect to the server.",
            "error"
        );
    }
});


    /* ==================== DASHBOARD TAB SWITCHING ==================== */

    document.querySelectorAll(".dash-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const dashType = btn.getAttribute("data-dash");

            if (dashType) activateDashboard(dashType);
        });
    });

    /* ==================== DOCUMENT TEMPLATES & PREVIEW ==================== */

    let currentDocument = null;
    let activeFormId = "formAffidavit";

    const formMappings = {
        formAffidavit: {
            type: "affidavit",
            formatLabel: "Judicial Stamp Style",
            title: "GENERAL AFFIDAVIT",

            getHeaderHTML: () => `
                <div class="stamp-banner">
                    <div class="stamp-banner-title">
                        JUDICIAL STAMP PAPER — PAKISTAN
                    </div>
                    <div class="stamp-banner-value">VALUE: RS. 200/-</div>
                </div>
            `,

            getMetaHTML: vals => `
                <p><strong>Deponent:</strong>
                    ${escapeHTML(vals.fullName || "____________________")}
                </p>
                <p><strong>Father's Name:</strong>
                    ${escapeHTML(vals.fatherName || "____________________")}
                </p>
                <p><strong>CNIC No:</strong>
                    ${escapeHTML(vals.cnic || "____________________")}
                </p>
                <p><strong>Address:</strong>
                    ${escapeHTML(vals.address || "____________________")}
                </p>
                <p><strong>Date:</strong>
                    ${escapeHTML(vals.date || "____________________")}
                </p>
            `,

            getBodyHTML: vals => `
                <p>
                    I, <strong>${escapeHTML(vals.fullName || "____________________")}</strong>,
                    Son / Daughter of
                    <strong>${escapeHTML(vals.fatherName || "____________________")}</strong>,
                    holder of CNIC No.
                    <strong>${escapeHTML(vals.cnic || "____________________")}</strong>,
                    resident of
                    <strong>${escapeHTML(vals.address || "____________________")}</strong>,
                    do hereby solemnly affirm and declare on oath that the following facts
                    are true and correct to the best of my knowledge and belief:
                </p>
                <p class="doc-statement-block">
                    ${escapeHTML(vals.purpose || "[State your affidavit facts and purpose here...]")}
                </p>
            `,

            getFooterHTML: () => `
                <div class="undertaking-signatures">
                    <div class="sig-box">
                        <p>_________________________</p>
                        <p><strong>Deponent Signature</strong></p>
                    </div>
                    <div class="official-stamp-circle">
                        <span>OATH COMM.</span>
                        <span>VERIFIED</span>
                    </div>
                    <div class="sig-box">
                        <p>_________________________</p>
                        <p><strong>Notary Stamp &amp; Sign</strong></p>
                    </div>
                </div>
            `
        },

        formUndertaking: {
            type: "undertaking",
            formatLabel: "Institutional Form",
            title: "STUDENT UNDERTAKING",

            getHeaderHTML: () => `
                <div class="doc-inst-header">
                    <div>
                        <h3>UNIVERSITY / HOSTEL ADMINISTRATION</h3>
                        <p>OFFICIAL STUDENT UNDERTAKING FORM</p>
                    </div>
                </div>
            `,

            getMetaHTML: vals => `
                <p><strong>Student Name:</strong>
                    ${escapeHTML(vals.studentName || "____________________")}
                </p>
                <p><strong>Father's Name:</strong>
                    ${escapeHTML(vals.fatherName || "____________________")}
                </p>
                <p><strong>Institution:</strong>
                    ${escapeHTML(vals.institution || "____________________")}
                </p>
                <p><strong>Program / Roll No:</strong>
                    ${escapeHTML(vals.program || "____________________")}
                </p>
                <p><strong>Date:</strong>
                    ${escapeHTML(vals.date || "____________________")}
                </p>
            `,

            getBodyHTML: vals => `
                <p>
                    I, <strong>${escapeHTML(vals.studentName || "____________________")}</strong>,
                    Son / Daughter of
                    <strong>${escapeHTML(vals.fatherName || "____________________")}</strong>,
                    student of
                    <strong>${escapeHTML(vals.institution || "____________________")}</strong>
                    (${escapeHTML(vals.program || "____________________")}),
                    do hereby undertake to strictly abide by all institutional rules,
                    regulations, and code of conduct:
                </p>

                <p class="doc-statement-block">
                    <strong>Terms &amp; Purpose:</strong>
                    ${escapeHTML(vals.purpose || "[Enter undertaking purpose/terms here...]")}
                </p>

                <ol class="undertaking-clauses">
                    <li>I shall maintain required academic attendance and respect campus discipline.</li>
                    <li>I will provide verified original documents within the stipulated institutional deadline.</li>
                </ol>
            `,

            getFooterHTML: () => `
                <div class="undertaking-signatures">
                    <div class="sig-box">
                        <p>_________________________</p>
                        <p><strong>Parent / Guardian Sign</strong></p>
                    </div>
                    <div class="official-stamp-circle">
                        <span>REGISTRAR</span>
                        <span>LOGGED</span>
                    </div>
                    <div class="sig-box">
                        <p>_________________________</p>
                        <p><strong>Student Signature</strong></p>
                    </div>
                </div>
            `
        },

        formDeclaration: {
            type: "declaration",
            formatLabel: "Statutory Notice",
            title: "OFFICIAL DECLARATION",

            getHeaderHTML: () => `
                <div class="doc-decl-header">
                    <h3>ISLAMIC REPUBLIC OF PAKISTAN</h3>
                    <p>Statutory Official Declaration</p>
                </div>
            `,

            getMetaHTML: vals => `
                <p><strong>Declarant Name:</strong>
                    ${escapeHTML(vals.fullName || "____________________")}
                </p>
                <p><strong>CNIC Number:</strong>
                    ${escapeHTML(vals.cnic || "____________________")}
                </p>
                <p><strong>Address:</strong>
                    ${escapeHTML(vals.address || "____________________")}
                </p>
                <p><strong>Date:</strong>
                    ${escapeHTML(vals.date || "____________________")}
                </p>
            `,

            getBodyHTML: vals => `
                <p>
                    I, <strong>${escapeHTML(vals.fullName || "____________________")}</strong>,
                    holder of CNIC No.
                    <strong>${escapeHTML(vals.cnic || "____________________")}</strong>,
                    residing at
                    <strong>${escapeHTML(vals.address || "____________________")}</strong>,
                    hereby make this solemn statutory declaration:
                </p>

                <p class="doc-statement-block">
                    ${escapeHTML(vals.declarationDetails || "[Enter declaration details here...]")}
                </p>
            `,

            getFooterHTML: () => `
                <div class="undertaking-signatures">
                    <div class="sig-box">
                        <p>_________________________</p>
                        <p><strong>Declarant Signature</strong></p>
                    </div>
                    <div class="official-stamp-circle stamp-decl">
                        <span>ATTESTED</span>
                        <span>NOTARY</span>
                    </div>
                    <div class="sig-box">
                        <p>_________________________</p>
                        <p><strong>Officer Signature</strong></p>
                    </div>
                </div>
            `
        },

        formStudent: {
            type: "student",
            formatLabel: "Scholarship & Aid",
            title: "SCHOLARSHIP & FEE DOCUMENT",

            getHeaderHTML: () => `
                <div class="doc-inst-header">
                    <div>
                        <h3>FINANCIAL AID &amp; SCHOLARSHIP CELL</h3>
                        <p>Student Educational &amp; Financial Support Form</p>
                    </div>
                </div>
            `,

            getMetaHTML: vals => `
                <p><strong>Applicant Name:</strong>
                    ${escapeHTML(vals.fullName || "____________________")}
                </p>
                <p><strong>Father's Name:</strong>
                    ${escapeHTML(vals.fatherName || "____________________")}
                </p>
                <p><strong>Institution:</strong>
                    ${escapeHTML(vals.institution || "____________________")}
                </p>
                <p><strong>Scheme / Purpose:</strong>
                    ${escapeHTML(vals.purpose || "____________________")}
                </p>
                <p><strong>Date:</strong>
                    ${escapeHTML(vals.date || "____________________")}
                </p>
            `,

            getBodyHTML: vals => `
                <p>
                    I, <strong>${escapeHTML(vals.fullName || "____________________")}</strong>,
                    Son / Daughter of
                    <strong>${escapeHTML(vals.fatherName || "____________________")}</strong>,
                    studying at
                    <strong>${escapeHTML(vals.institution || "____________________")}</strong>,
                    hereby apply for financial support under
                    <strong>${escapeHTML(vals.purpose || "Selected Scheme")}</strong>.
                </p>

                <p class="doc-statement-block">
                    <strong>Statement:</strong><br>
                    ${escapeHTML(vals.details || "[Enter financial aid statement here...]")}
                </p>
            `,

            getFooterHTML: () => `
                <div class="undertaking-signatures">
                    <div class="sig-box">
                        <p>_________________________</p>
                        <p><strong>Student Signature</strong></p>
                    </div>
                    <div class="official-stamp-circle">
                        <span>FINANCIAL</span>
                        <span>VERIFIED</span>
                    </div>
                    <div class="sig-box">
                        <p>_________________________</p>
                        <p><strong>Director Sign</strong></p>
                    </div>
                </div>
            `
        }
    };

    function collectFormValues(formId) {
        const form = document.getElementById(formId);
        const vals = {};

        if (!form) return vals;

        new FormData(form).forEach((value, key) => {
            vals[key] = String(value).trim();
        });

        return vals;
    }

    function updatePreviewLayout(formId, providedVals) {
        const cfg = formMappings[formId];

        if (!cfg) return;

        activeFormId = formId;

        const vals = providedVals || collectFormValues(formId);
        const printable = document.getElementById("printable-document");
        const badge = document.getElementById("previewFormatBadge");

        if (badge) badge.textContent = cfg.formatLabel;

        if (printable) {
            printable.className = `legal-paper ${cfg.type}-paper`;

            printable.innerHTML = `
                ${cfg.getHeaderHTML()}
                <h4 class="doc-heading">${cfg.title}</h4>
                <div class="undertaking-meta-grid">
                    ${cfg.getMetaHTML(vals)}
                </div>
                <hr class="form-divider">
                <div class="undertaking-body-section">
                    ${cfg.getBodyHTML(vals)}
                </div>
                ${cfg.getFooterHTML()}
            `;
        }
    }

    /* ==================== ROLE-SCOPED DASHBOARD DATA ==================== */

    function getRequests() {
        const stored = readStorage(STORAGE_KEYS.requests, null);

        if (Array.isArray(stored)) return stored;

        writeStorage(STORAGE_KEYS.requests, DEFAULT_SEED_REQUESTS);
        return [...DEFAULT_SEED_REQUESTS];
    }

    function saveRequests(requests) {
        writeStorage(STORAGE_KEYS.requests, requests);
    }

    function currentEmail() {
        return String(currentUser?.email || "")
            .trim()
            .toLowerCase();
    }

    function renderUserDashboard() {
        const docsList = document.getElementById("savedDocsList");
        const requestsList = document.getElementById("userRequestsList");

        if (!currentUser || currentUser.role !== "user") {
            if (docsList) {
                docsList.innerHTML =
                    '<p class="muted-empty">Log in as a user to view your documents.</p>';
            }

            if (requestsList) {
                requestsList.innerHTML =
                    '<p class="muted-empty">Log in as a user to view your requests.</p>';
            }

            ["userSavedCount", "userRequestsCount"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = "0";
            });

            const fees = document.getElementById("userFeesTotal");
            if (fees) fees.textContent = "Rs. 0";

            return;
        }

        const email = currentEmail();

        const docs = readStorage(STORAGE_KEYS.docs, [])
            .filter(doc =>
                String(doc.ownerEmail || "").toLowerCase() === email
            );

        const requests = getRequests()
            .filter(req =>
                String(req.email || "").toLowerCase() === email
            );

        const savedCount = document.getElementById("userSavedCount");
        const requestCount = document.getElementById("userRequestsCount");
        const feesTotal = document.getElementById("userFeesTotal");

        if (savedCount) savedCount.textContent = String(docs.length);
        if (requestCount) requestCount.textContent = String(requests.length);

        if (feesTotal) {
            const total = requests.reduce(
                (sum, req) =>
                    sum +
                    Number(req.proFee || 0) +
                    Number(req.serviceFee || 0),
                0
            );

            feesTotal.textContent = `Rs. ${total.toLocaleString("en-PK")}`;
        }

        if (docsList) {
            docsList.innerHTML = docs.length
                ? ""
                : '<p class="muted-empty">No generated documents saved yet. Generate a document while logged in to save it here.</p>';

            docs.forEach(doc => {
                const item = document.createElement("div");
                item.className = "dash-list-item";

                const title = document.createElement("strong");
                title.textContent = doc.title || "Saved document";

                const date = document.createElement("span");
                date.className = "doc-date";
                date.textContent = doc.createdAt || "";

                const view = document.createElement("button");
                view.type = "button";
                view.className = "btn btn-sm btn-primary";
                view.textContent = "View";

                view.addEventListener("click", () => {
                    const ownedDoc = readStorage(STORAGE_KEYS.docs, []).find(d =>
                        d.docId === doc.docId &&
                        String(d.ownerEmail || "").toLowerCase() === email
                    );

                    if (!ownedDoc) {
                        showMessage(
                            "This document does not belong to the signed-in account.",
                            "error"
                        );
                        return;
                    }

                    updatePreviewLayout(ownedDoc.formId, ownedDoc.values);

                    document.getElementById("document-preview")
                        ?.scrollIntoView({ behavior: "smooth" });
                });

                item.append(title, date, view);
                docsList.appendChild(item);
            });
        }

        if (requestsList) {
            requestsList.innerHTML = requests.length
                ? ""
                : '<p class="muted-empty">No attestation requests submitted by this account yet.</p>';

            requests.forEach(req => {
                const item = document.createElement("div");
                item.className = "dash-list-item";

                const title = document.createElement("strong");
                title.textContent = `${req.docType || "Document"} · ${req.id}`;

                const details = document.createElement("span");
                details.textContent =
                    `${req.status || "Submitted"} · ${req.createdAt || ""}`;

                const track = document.createElement("button");
                track.type = "button";
                track.className = "btn btn-sm btn-outline";
                track.textContent = "Track";

                track.addEventListener("click", () => {
                    const input = document.getElementById("request-id");

                    if (input) input.value = req.id;

                    trackRequestById(req.id);

                    document.getElementById("request-tracking")
                        ?.scrollIntoView({ behavior: "smooth" });
                });

                item.append(title, details, track);
                requestsList.appendChild(item);
            });
        }
    }

    function normalizePersonName(value) {
        return String(value || "")
            .toLowerCase()
            .replace(/^adv\.?\s*/, "")
            .replace(/[^a-z0-9]/g, "");
    }

    function renderProfessionalDashboard() {
        const list = document.getElementById("proQueueList");

        if (!currentUser || currentUser.role !== "professional") {
            if (list) {
                list.innerHTML =
                    '<p class="muted-empty">Log in as a legal attestor to view assigned requests.</p>';
            }

            const pendingCount = document.getElementById("proPendingCount");
            const approvedCount = document.getElementById("proApprovedCount");

            if (pendingCount) pendingCount.textContent = "0";
            if (approvedCount) approvedCount.textContent = "0";

            return;
        }

        const email = currentEmail();
        const myName = normalizePersonName(currentUser.name);

        const assigned = getRequests().filter(req => {
            const assignedEmail =
                String(req.professionalEmail || "").toLowerCase();

            const assignedName = normalizePersonName(req.professional);

            return (
                (assignedEmail && assignedEmail === email) ||
                (!assignedEmail && assignedName && assignedName === myName)
            );
        });

        const pending = assigned.filter(req =>
            !["Completed", "Approved & Stamped", "Rejected"].includes(req.status)
        );

        const approved = assigned.filter(req =>
            ["Completed", "Approved & Stamped"].includes(req.status)
        );

        const pendingCount = document.getElementById("proPendingCount");
        const approvedCount = document.getElementById("proApprovedCount");

        if (pendingCount) pendingCount.textContent = String(pending.length);
        if (approvedCount) approvedCount.textContent = String(approved.length);

        if (!list) return;

        list.innerHTML = assigned.length
            ? ""
            : '<p class="muted-empty">No requests are currently assigned to this professional account.</p>';

        assigned.forEach(req => {
            const item = document.createElement("div");
            item.className = "queue-item";

            const heading = document.createElement("strong");
            heading.textContent = `${req.docType || "Document"} · ${req.id}`;

            const applicant = document.createElement("p");
            applicant.textContent =
                `Applicant: ${req.name || "Not provided"} (${req.email || "No email"})`;

            const status = document.createElement("p");
            status.textContent = `Status: ${req.status || "Submitted"}`;

            item.append(heading, applicant, status);

            if (
                !["Completed", "Approved & Stamped", "Rejected"].includes(req.status)
            ) {
                const approve = document.createElement("button");
                approve.type = "button";
                approve.className = "btn btn-sm btn-success";
                approve.textContent = "Approve";

                approve.addEventListener("click", () => {
                    updateProfessionalRequest(req.id, "Approved & Stamped");
                });

                const reject = document.createElement("button");
                reject.type = "button";
                reject.className = "btn btn-sm btn-danger";
                reject.textContent = "Request Correction";

                reject.addEventListener("click", () => {
                    updateProfessionalRequest(req.id, "Corrections Required");
                });

                item.append(approve, reject);
            }

            list.appendChild(item);
        });
    }

    function updateProfessionalRequest(requestId, newStatus) {
        if (!currentUser || currentUser.role !== "professional") {
            showMessage(
                "Only a signed-in legal attestor can update assigned requests.",
                "error"
            );
            return;
        }

        const email = currentEmail();
        const myName = normalizePersonName(currentUser.name);
        const requests = getRequests();

        const request = requests.find(req => {
            if (req.id !== requestId) return false;

            const assignedEmail =
                String(req.professionalEmail || "").toLowerCase();

            const assignedName = normalizePersonName(req.professional);

            return (
                (assignedEmail && assignedEmail === email) ||
                (!assignedEmail && assignedName && assignedName === myName)
            );
        });

        if (!request) {
            showMessage(
                "This request is not assigned to your account.",
                "error"
            );
            return;
        }

        request.status = newStatus;
        request.stageIndex =
            newStatus === "Approved & Stamped" ? 4 : 3;

        request.remarks =
            newStatus === "Approved & Stamped"
                ? "Reviewed by the assigned legal attestor."
                : "The applicant has been asked to provide corrections.";

        saveRequests(requests);

        renderProfessionalDashboard();
        renderUserDashboard();

        showMessage(
            `Request ${requestId} updated: ${newStatus}.`,
            "success"
        );
    }

    function renderAdminDashboard() {
        if (!currentUser || currentUser.role !== "admin") return;

        const requests = getRequests();

        const verifiedCount =
            document.getElementById("adminVerifiedProsCount");

        const pendingCount =
            document.getElementById("adminPendingProsCount");

        const revenueTotal =
            document.getElementById("adminRevenueTotal");

        const pendingText =
            document.getElementById("adminPendingProText");

        if (verifiedCount) verifiedCount.textContent = "2";
        if (pendingCount) pendingCount.textContent = "1";

        if (revenueTotal) {
            const revenue = requests.reduce(
                (sum, req) => sum + Number(req.serviceFee || 0),
                0
            );

            revenueTotal.textContent =
                `Rs. ${revenue.toLocaleString("en-PK")}`;
        }

        if (pendingText) {
            pendingText.textContent =
                `Platform-wide requests: ${requests.length}. This panel is visible only to administrators.`;
        }
    }

    function renderAllDashboards() {
        renderUserDashboard();
        renderProfessionalDashboard();
        renderAdminDashboard();
    }    /* ==================== PDF / PRINT ==================== */

   
/* ==================== PDF / PRINT ==================== */


document.getElementById("downloadPdfBtn")?.addEventListener("click", async () => {
    const printable = document.getElementById("printable-document");
    const cfg = formMappings[activeFormId];

    if (!printable || !cfg) {
        showMessage("Please select and preview a document first.", "error");
        return;
    }

    // Update the document with the latest form values.
    updatePreviewLayout(activeFormId);

    const exportNode = document.getElementById("printable-document");

    if (!exportNode || !exportNode.innerText.trim()) {
        showMessage("There is no document content to export.", "error");
        return;
    }

    if (typeof window.html2pdf !== "function") {
        showMessage("PDF library did not load. Check your internet connection and refresh.", "error");
        return;
    }

    const safeName = (cfg.title || "LegalEase-Document")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") + ".pdf";

    // Create a separate document copy for PDF export.
    const clone = exportNode.cloneNode(true);
    clone.removeAttribute("id");

    Object.assign(clone.style, {
        display: "block",
        visibility: "visible",
        opacity: "1",
        position: "relative",
        width: "190mm",
        maxWidth: "190mm",
        minHeight: "0",
        height: "auto",
        margin: "0 auto",
        padding: "12mm",
        boxSizing: "border-box",
        overflow: "visible",
        background: "#ffffff",
        color: "#111827",
        transform: "none"
    });

    // Keep the export copy inside the browser's rendering area.
    const wrapper = document.createElement("div");

    Object.assign(wrapper.style, {
        position: "absolute",
        left: "0",
        top: "0",
        width: "210mm",
        minHeight: "297mm",
        padding: "0",
        margin: "0",
        background: "#ffffff",
        zIndex: "-1",
        overflow: "visible"
    });

    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    try {
        // Wait until fonts are ready.
        if (document.fonts?.ready) {
            await document.fonts.ready;
        }

        // Wait for browser rendering.
        await new Promise(resolve => {
            requestAnimationFrame(() => {
                requestAnimationFrame(resolve);
            });
        });

        await window.html2pdf()
            .set({
                margin: [10, 10, 10, 10],
                filename: safeName,

                image: {
                    type: "jpeg",
                    quality: 0.98
                },

                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: "#ffffff",
                    logging: false,
                    scrollX: 0,
                    scrollY: 0
                },

                pagebreak: {
                    mode: ["css", "legacy"]
                },

                jsPDF: {
                    unit: "mm",
                    format: "a4",
                    orientation: "portrait"
                }
            })
            .from(clone)
            .save();

        showMessage("PDF downloaded successfully!", "success");

    } catch (error) {
        console.error("LegalEase PDF export error:", error);

        showMessage(
            "PDF could not be created. Please try again.",
            "error"
        );

    } finally {
        wrapper.remove();
    }
});



/* ==================== PRINT DOCUMENT ==================== */

document.getElementById("printDocBtn")?.addEventListener("click", () => {

    const printable = document.getElementById("printable-document");

    if (!printable || !printable.innerText.trim()) {
        showMessage("Please select and preview a document first.", "error");
        return;
    }

    const printWin = window.open("", "_blank");

    if (!printWin) {
        showMessage(
            "Please allow pop-ups in your browser to print.",
            "error"
        );
        return;
    }

    // Reuse the website's existing CSS files.
    const styles = Array.from(
        document.querySelectorAll('link[rel="stylesheet"]')
    )
    .map(link => `<link rel="stylesheet" href="${link.href}">`)
    .join("\n");

    printWin.document.open();

    printWin.document.write(`
        <!DOCTYPE html>
        <html lang="en">

        <head>
            <meta charset="UTF-8">

            <meta name="viewport"
                content="width=device-width, initial-scale=1.0">

            <title>
                ${escapeHTML(
                    formMappings[activeFormId]?.title || "LegalEase Document"
                )}
            </title>

            ${styles}

            <style>
                @page {
                    size: A4;
                    margin: 12mm;
                }

                html,
                body {
                    background: #ffffff !important;
                    color: #111827 !important;
                }

                body {
                    margin: 0;
                    padding: 0;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }

                #document-print-root {
                    display: block !important;
                    width: 100%;
                    margin: 0 auto;
                }

                #document-print-root * {
                    visibility: visible !important;
                }
            </style>

        </head>

        <body>

            <div
                id="document-print-root"
                class="${escapeHTML(printable.className)}">

                ${printable.innerHTML}

            </div>

        </body>
        </html>
    `);

    printWin.document.close();

    printWin.onload = () => {
        printWin.focus();
        printWin.print();
    };

});


    /* ==================== REQUEST ATTESTATION LINK ==================== */

    document.getElementById("requestAttestationLink")?.addEventListener("click", () => {
        const reqDocSel = document.getElementById("request-document");
        const reqNameIn = document.getElementById("request-name");
        const vals = collectFormValues(activeFormId);
        const mapped = FORM_TO_REQUEST_TYPE[activeFormId];

        if (reqDocSel && mapped) {
            reqDocSel.value = mapped;
        }

        if (
            reqNameIn &&
            !reqNameIn.value &&
            (vals.fullName || vals.studentName)
        ) {
            reqNameIn.value = vals.fullName || vals.studentName;
        }
    });

    /* ==================== DOCUMENT SEARCH & FILTER ==================== */

    const docSearchInput = document.getElementById("docSearchInput");
    const docFilterPills = document.querySelectorAll(".filter-pill");
    const docSearchEmpty = document.getElementById("docSearchEmpty");
    const resetDocFiltersBtn =
        document.getElementById("resetDocFiltersBtn");

    let activeDocCategory = "all";

    function applyDocFilters() {
        const query =
            (docSearchInput?.value || "").trim().toLowerCase();

        let visible = 0;

        document.querySelectorAll(".doc-card").forEach(card => {
            const cat = card.getAttribute("data-category") || "";

            const okCat =
                activeDocCategory === "all" ||
                cat === activeDocCategory;

            const okQuery =
                !query ||
                card.textContent.toLowerCase().includes(query);

            const show = okCat && okQuery;

            card.style.display = show ? "flex" : "none";

            if (show) visible++;
        });

        docSearchEmpty?.classList.toggle("hidden", visible > 0);
    }

    docSearchInput?.addEventListener("input", applyDocFilters);

    docFilterPills.forEach(pill => {
        pill.addEventListener("click", () => {
            activeDocCategory =
                pill.getAttribute("data-filter") || "all";

            docFilterPills.forEach(p => {
                p.classList.toggle("active", p === pill);
            });

            applyDocFilters();
        });
    });

    resetDocFiltersBtn?.addEventListener("click", () => {
        if (docSearchInput) docSearchInput.value = "";

        activeDocCategory = "all";

        docFilterPills.forEach(p => {
            p.classList.toggle(
                "active",
                p.getAttribute("data-filter") === "all"
            );
        });

        applyDocFilters();
    });

    /* ==================== SAMPLE / CLEAR BUTTONS ==================== */

    document.getElementById("fillSampleDocBtn")?.addEventListener("click", () => {
        const form = document.getElementById(activeFormId);
        const sample = SAMPLE_DOC_DATA[activeFormId];

        if (!form || !sample) return;

        Object.entries(sample).forEach(([key, value]) => {
            const el = form.elements.namedItem(key);

            if (el && "value" in el) {
                el.value = value;
            }
        });

        clearFormErrors(form);
        updatePreviewLayout(activeFormId);

        showMessage(
            "Sample details filled into form & live preview.",
            "info"
        );
    });

    document.getElementById("clearDocFormBtn")?.addEventListener("click", () => {
        const form = document.getElementById(activeFormId);

        if (!form) return;

        form.reset();

        const dateEl = form.querySelector('input[type="date"]');

        if (dateEl) {
            dateEl.value = getTodayISO();
        }

        clearFormErrors(form);
        updatePreviewLayout(activeFormId);

        showMessage("Active document form cleared.", "info");
    });

    /* ==================== DOCUMENT FORM SUBMISSIONS ==================== */

    Object.keys(formMappings).forEach(formId => {
        const form = document.getElementById(formId);

        if (!form) return;

        form.addEventListener("input", () => {
            updatePreviewLayout(formId);
        });

        form.addEventListener("submit", e => {
            e.preventDefault();

            if (!validateFormInline(form)) {
                showMessage(
                    "Please fill out all required fields correctly.",
                    "error"
                );
                return;
            }

            if (!currentUser || currentUser.role !== "user") {
                showMessage(
                    "Please log in with a User / Student account before saving a personal document.",
                    "error"
                );

                document.getElementById("login")
                    ?.scrollIntoView({ behavior: "smooth" });

                return;
            }

            const cfg = formMappings[formId];
            const vals = collectFormValues(formId);

            const normalized = {
                docId: `DOC-${Date.now().toString().slice(-6)}`,
                formId,
                title: cfg.title,
                applicant:
                    vals.fullName || vals.studentName || "Applicant",
                ownerEmail: currentUser.email.toLowerCase(),
                createdAt: vals.date || getTodayISO(),
                values: vals
            };

            currentDocument = normalized;

            updatePreviewLayout(formId, vals);

            const saved = readStorage(STORAGE_KEYS.docs, []);

            saved.unshift(normalized);

            writeStorage(STORAGE_KEYS.docs, saved.slice(0, 12));

            renderUserDashboard();

            showMessage(
                `${cfg.title} generated & saved to your User Dashboard!`,
                "success"
            );

            document.getElementById("document-preview")
                ?.scrollIntoView({ behavior: "smooth" });
        });
    });

    /* ==================== WORKSPACE TABS ==================== */

    document.querySelectorAll(".workspace-tabs .tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const targetId = btn.getAttribute("data-form");

            if (!targetId || !TAB_TO_FORM_ID[targetId]) return;

            document.querySelectorAll(".workspace-tabs .tab-btn").forEach(tab => {
                const isActive = tab === btn;

                tab.classList.toggle("active", isActive);
                tab.setAttribute("aria-selected", String(isActive));
            });

            document.querySelectorAll(".doc-form-panel").forEach(panel => {
                panel.classList.toggle("active", panel.id === targetId);
            });

            updatePreviewLayout(TAB_TO_FORM_ID[targetId]);
        });
    });

    document.querySelectorAll(".select-template-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const targetId = btn.getAttribute("data-target");

            if (!targetId || !TAB_TO_FORM_ID[targetId]) return;

            const tab = document.querySelector(
                `.workspace-tabs .tab-btn[data-form="${targetId}"]`
            );

            tab?.click();

            document.getElementById("workspace")
                ?.scrollIntoView({ behavior: "smooth" });
        });
    });

    /* ==================== PROFESSIONAL FEE BREAKDOWN ==================== */

    const professionalSelect =
        document.getElementById("request-professional");

    const displayProFee =
        document.getElementById("displayProFee");

    const displayServiceFee =
        document.getElementById("displayServiceFee");

    const displayTotalFee =
        document.getElementById("displayTotalFee");

    function updateFeeBreakdown() {
        const selectedOption =
            professionalSelect?.options[professionalSelect.selectedIndex];

        const proFee =
            parseInt(selectedOption?.getAttribute("data-fee") || "0", 10) || 0;

        const serviceFee =
            proFee > 0 ? FIXED_SERVICE_FEE : 0;

        const total = proFee + serviceFee;

        if (displayProFee) {
            displayProFee.textContent = `Rs. ${proFee}`;
        }

        if (displayServiceFee) {
            displayServiceFee.textContent = `Rs. ${serviceFee}`;
        }

        if (displayTotalFee) {
            displayTotalFee.textContent = `Rs. ${total}`;
        }
    }

    professionalSelect?.addEventListener("change", updateFeeBreakdown);

    function selectProfessionalByName(proName) {
        if (!professionalSelect || !proName) return;

        for (
            let i = 0;
            i < professionalSelect.options.length;
            i++
        ) {
            if (professionalSelect.options[i].value === proName) {
                professionalSelect.selectedIndex = i;
                updateFeeBreakdown();
                break;
            }
        }
    }

    document.querySelectorAll(".select-pro-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            if (btn.hasAttribute("disabled")) return;

            const proName = btn.getAttribute("data-pro");

            selectProfessionalByName(proName);

            document.getElementById("attestation-request")
                ?.scrollIntoView({ behavior: "smooth" });
        });
    });

    /* ==================== ATTESTATION REQUEST SUBMISSION ==================== */

    const attestationForm =
        document.getElementById("attestationForm");

    attestationForm?.addEventListener("submit", event => {
        event.preventDefault();

        if (!currentUser || currentUser.role !== "user") {
            showMessage(
                "Please log in with a User / Student account to submit an attestation request.",
                "error"
            );

            document.getElementById("login")
                ?.scrollIntoView({ behavior: "smooth" });

            return;
        }

        if (!validateFormInline(attestationForm)) {
            showMessage(
                "Please complete the required request fields.",
                "error"
            );
            return;
        }

        const selected =
            professionalSelect?.options[professionalSelect.selectedIndex];

        const proFee =
            Number(selected?.getAttribute("data-fee") || 0);

        const serviceFee =
            proFee > 0 ? FIXED_SERVICE_FEE : 0;

        const requests = getRequests();

        const requestId =
            `LE-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

        const request = {
            id: requestId,
            name:
                document.getElementById("request-name")?.value.trim() ||
                currentUser.name,
            email: currentEmail(),
            docType:
                document.getElementById("request-document")?.value || "",
            professional: professionalSelect?.value || "",
            proFee,
            serviceFee,
            status: "Submitted",
            stageIndex: 1,
            remarks:
                "Your request has been submitted and is awaiting professional review.",
            details:
                document.getElementById("request-details")?.value.trim() || "",
            createdAt: getTodayISO()
        };

        requests.unshift(request);
        saveRequests(requests);

        renderUserDashboard();

        attestationForm.reset();

        const nameField = document.getElementById("request-name");
        const emailField = document.getElementById("request-email");

        if (nameField) nameField.value = currentUser.name;
        if (emailField) emailField.value = currentUser.email;

        updateFeeBreakdown();

        const trackingInput = document.getElementById("request-id");

        if (trackingInput) {
            trackingInput.value = requestId;
        }

        trackRequestById(requestId, false);

        showMessage(
            `Request submitted successfully. Your Request ID is ${requestId}.`,
            "success"
        );
    });

    /* ==================== REQUEST TRACKING UI ==================== */

    function getStatusBadgeClass(status) {
        if (
            status === "Completed" ||
            status === "Approved & Stamped"
        ) {
            return "badge-verified";
        }

        if (status === "Corrections Required") {
            return "badge-correction";
        }

        if (status === "Submitted") {
            return "badge-info";
        }

        return "badge-pending";
    }

    function renderTrackingTimeline(req) {
        const summaryEl =
            document.getElementById("trackedRequestSummary");

        const timelineEl =
            document.getElementById("trackingTimeline");

        if (!summaryEl || !timelineEl || !req) return;

        const badgeClass = getStatusBadgeClass(req.status);

        const totalFee =
            Number(req.proFee || 0) + Number(req.serviceFee || 0);

        summaryEl.innerHTML = `
            <div class="tracked-summary-top">
                <span class="tracked-id-code">
                    ${escapeHTML(req.id)}
                </span>
                <span class="${badgeClass}">
                    ${escapeHTML(req.status)}
                </span>
            </div>

            <div class="tracked-summary-meta">
                <span>
                    <strong>Applicant:</strong>
                    ${escapeHTML(req.name)}
                </span>

                <span>
                    <strong>Document:</strong>
                    ${escapeHTML(req.docType)}
                </span>

                <span>
                    <strong>Attestor:</strong>
                    ${escapeHTML(req.professional)}
                </span>

                <span>
                    <strong>Total Fee:</strong>
                    Rs. ${totalFee}
                </span>
            </div>

            <div class="tracked-remark">
                <strong>Status Note:</strong>
                ${escapeHTML(req.remarks || "Awaiting next update.")}
            </div>
        `;

        const stages = [
            {
                num: 1,
                title: "1. Submitted",
                desc: "Request and payment breakdown logged."
            },
            {
                num: 2,
                title: "2. Under Professional Review",
                desc: "Authorized professional is verifying CNIC and facts."
            },
            {
                num: 3,
                title: "3. Corrections Required (If Any)",
                desc: "Returned for edits if discrepancies are flagged."
            },
            {
                num: 4,
                title: "4. Approved & Signed/Stamped",
                desc: "Verified and stamped by authorized professional."
            },
            {
                num: 5,
                title: "5. Completed",
                desc: "Ready for digital download or chamber pickup."
            }
        ];

        const activeStage = req.stageIndex || 2;
        const isCorrection = req.status === "Corrections Required";

        timelineEl.innerHTML = stages.map(stage => {
            let state = "";

            if (isCorrection && stage.num === 3) {
                state = "correction";
            } else if (
                stage.num < activeStage &&
                !(stage.num === 3 && !isCorrection)
            ) {
                state = "completed";
            } else if (stage.num === activeStage) {
                state = activeStage === 5 ? "completed" : "active";
            } else if (stage.num === 3 && activeStage > 3) {
                state = "completed";
            }

            return `
                <li class="status-step ${state}">
                    <span class="dot" aria-hidden="true"></span>
                    <div>
                        <strong>${stage.title}</strong>
                        <p>${stage.desc}</p>
                    </div>
                </li>
            `;
        }).join("");

        document.querySelectorAll(".track-chip").forEach(chip => {
            chip.classList.toggle(
                "active",
                chip.getAttribute("data-track-id")?.toLowerCase() ===
                    req.id.toLowerCase()
            );
        });
    }

    function trackRequestById(inputId, notify = true) {
        const reqs = getRequests();

        const found = reqs.find(req => {
            if (
                String(req.id || "").toLowerCase() !==
                String(inputId || "").toLowerCase()
            ) {
                return false;
            }

            if (currentUser?.role === "admin") {
                return true;
            }

            if (currentUser?.role === "user") {
                return (
                    String(req.email || "").toLowerCase() === currentEmail()
                );
            }

            if (currentUser?.role === "professional") {
                const assignedEmail =
                    String(req.professionalEmail || "").toLowerCase();

                return (
                    (assignedEmail && assignedEmail === currentEmail()) ||
                    (
                        !assignedEmail &&
                        normalizePersonName(req.professional) ===
                            normalizePersonName(currentUser.name)
                    )
                );
            }

            return false;
        });

        const trackingInput =
            document.getElementById("request-id");

        if (trackingInput && found) {
            trackingInput.value = found.id;
        }

        if (found) {
            renderTrackingTimeline(found);

            if (notify) {
                showMessage(
                    `Tracking ${found.id}: ${found.status}`,
                    "success"
                );
            }
        } else if (notify) {
            showMessage(
                "Request ID not found or you do not have permission to view it.",
                "error"
            );
        }
    }

    const trackingForm =
        document.getElementById("trackingForm");

    trackingForm?.addEventListener("submit", event => {
        event.preventDefault();

        const requestId =
            document.getElementById("request-id")?.value.trim();

        if (requestId) {
            trackRequestById(requestId, true);
        }
    });

    // Initialize demo requests if no requests have been saved yet.
    getRequests();

    document.querySelectorAll(".track-chip").forEach(chip => {
        chip.addEventListener("click", () => {
            const id = chip.getAttribute("data-track-id");

            if (id) {
                trackRequestById(id, true);
            }
        });
    });

    /* ==================== RESTORE SIGNED-IN SESSION ==================== */

    const savedSession = readStorage(STORAGE_KEYS.user, null);

   if (
    sessionStorage.getItem("legalese_token") &&
    savedSession &&
    savedSession.email &&
    ROLE_DASHBOARD_MAP[savedSession.role]
) {
        currentUser = savedSession;

        renderAuthContainers(currentUser);

        if (activeSessionBanner) {
            activeSessionBanner.textContent =
                `Logged in as ${currentUser.name} (${ROLE_LABELS[currentUser.role]}).`;
        }

        applyDashboardRoleAccess(currentUser.role);

        if (currentUser.role === "user") {
            const reqName = document.getElementById("request-name");
            const reqEmail = document.getElementById("request-email");

            if (reqName) reqName.value = currentUser.name;
            if (reqEmail) reqEmail.value = currentUser.email;
        }
    } else {
        applyDashboardRoleAccess(null);
    }

    renderAllDashboards();

});