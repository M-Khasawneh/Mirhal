(() => {
    const sidebar = document.getElementById("mh-admin-sidebar");
    const sidebarToggle = document.querySelector(".mh-admin-sidebar-toggle");

    sidebar.addEventListener("show.bs.offcanvas", () => {
        sidebarToggle.setAttribute("aria-expanded", "true");
    });

    sidebar.addEventListener("hidden.bs.offcanvas", () => {
        sidebarToggle.setAttribute("aria-expanded", "false");
    });

    const account = document.querySelector("[data-admin-account]");
    if (!account) {
        return;
    }

    const closeAccountOutside = (event) => {
        if (account.open && !account.contains(event.target)) {
            account.open = false;
        }
    };

    document.addEventListener("click", closeAccountOutside);
    document.addEventListener("focusin", closeAccountOutside);

    account.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && account.open) {
            event.preventDefault();
            account.open = false;
            account.querySelector("summary").focus();
        }
    });
})();
