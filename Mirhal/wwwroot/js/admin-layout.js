(() => {
    const shell = document.querySelector(".shell");
    const sidebar = document.querySelector(".rail");
    const drawer = document.getElementById("drawer");
    const scrim = document.querySelector(".scrim");
    const close = sidebar.querySelector(".close-menu");
    const profile = document.querySelector(".profile");
    const mobile = matchMedia("(max-width:900px)");

    function setMenu(expanded) {
        const open = mobile.matches && expanded;
        shell.classList.toggle("compact", !mobile.matches && !expanded);
        sidebar.classList.toggle("drawer-open", open);
        drawer.setAttribute("aria-expanded", String(expanded));
        scrim.hidden = !open;
        document.querySelector(".workspace").inert = open;
        if (open) close.focus();
        else if (sidebar.contains(document.activeElement)) drawer.focus();
    }

    mobile.addEventListener("change", () => setMenu(!mobile.matches));
    setMenu(!mobile.matches);
    drawer.addEventListener("click", () => setMenu(drawer.getAttribute("aria-expanded") !== "true"));
    close.addEventListener("click", () => setMenu(false));
    scrim.addEventListener("click", () => setMenu(false));
    function closeAccountOutside(e) {
        if (!profile.contains(e.target)) profile.open = false;
    }
    document.addEventListener("click", closeAccountOutside);
    document.addEventListener("focusin", closeAccountOutside);
    document.addEventListener("keydown", e => {
        if (e.key !== "Escape") return;
        if (!scrim.hidden) setMenu(false);
        if (profile.open) {
            profile.open = false;
            profile.querySelector("summary").focus();
        }
    });

    document.querySelectorAll("[data-dialog]").forEach(button => {
        const dialog = document.getElementById(button.dataset.dialog);
        button.addEventListener("click", () => dialog.showModal());
        dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
        dialog.addEventListener("click", e => {
            if (e.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (e.clientX < bounds.left || e.clientX > bounds.right ||
                e.clientY < bounds.top || e.clientY > bounds.bottom) dialog.close();
        });
    });

    const quick = document.querySelector("#quick input");
    const matches = document.querySelector(".quick-matches");
    function quickSearch() {
        const term = quick.value.trim().toLowerCase();
        document.querySelectorAll(".quick-links a").forEach(link => {
            link.hidden = !link.dataset.keywords.toLowerCase().includes(term);
        });
        matches.replaceChildren();
        if (!term) return;
        document.querySelectorAll(".dashboard [data-request]").forEach(link => {
            if (link.querySelector(".row-name").textContent.toLowerCase().includes(term)) {
                matches.append(link.cloneNode(true));
            }
        });
    }
    quick.addEventListener("input", quickSearch);
    quick.closest("dialog").addEventListener("close", () => {
        quick.value = "";
        quickSearch();
    });

    const pager = document.querySelector("[data-table-pager]");
    const refreshTable = pager ? setupAdminTable(pager) : null;

    const timestamps = document.querySelectorAll(".activity time");
    function updateTimes() {
        if (!timestamps.length) return;
        const locale = document.documentElement.lang === "ar" ? "ar-JO-u-nu-latn" : "en-GB";
        const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
        const full = new Intl.DateTimeFormat(locale, { timeZone: "Asia/Amman", dateStyle: "medium", timeStyle: "short" });
        timestamps.forEach(time => {
            const date = new Date(time.dateTime);
            time.title = full.format(date);
            const minutes = Math.max(0, Math.floor((Date.now() - date) / 60000));
            if (time.dataset.relative !== "true" || minutes >= 30 * 1440) time.textContent = time.title;
            else if (minutes >= 1440) time.textContent = relative.format(-Math.floor(minutes / 1440), "day");
            else if (minutes >= 60) time.textContent = relative.format(-Math.floor(minutes / 60), "hour");
            else time.textContent = relative.format(-minutes, "minute");
        });
    }
    if (document.querySelector("time[data-relative=true]")) setInterval(updateTimes, 60000);

    setupMirhalLanguage(arabic => {
        updateTimes();
        refreshTable?.();
        // Reuse translated column titles as labels for the narrow layout.
        document.querySelectorAll(".mh-application-table, .companies-table").forEach(table => {
            const headers = table.tHead.rows[0].cells;
            table.querySelectorAll("td[data-label], [data-company-state] td:nth-child(-n+5)").forEach(cell => {
                cell.dataset.label = headers[cell.cellIndex].textContent;
                cell.removeAttribute("aria-label");
            });
        });
        document.querySelector(".lang").setAttribute("aria-label", arabic ? "English" : "العربية");
    });
})();
