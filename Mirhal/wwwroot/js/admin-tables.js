// Both MVC views already contain every row. Filter that list before selecting the visible page.
function setupAdminTable(pager) {
    const pageSize = 25;
    const queue = document.querySelector("[data-application-queue]");
    const table = document.querySelector(".mh-application-table, .companies-table");
    const search = document.querySelector("[data-application-search], [data-company-search]");
    const filters = document.querySelectorAll(".filters [data-status]");
    const empty = document.querySelector("[data-application-no-results], [data-company-empty]");
    const count = queue?.querySelector("[data-application-count]");
    const numbers = pager.querySelectorAll("[data-page]");
    const previous = pager.querySelector('[data-step="-1"]');
    const next = pager.querySelector('[data-step="1"]');
    const params = new URLSearchParams(location.search);
    const rows = [...table.tBodies[0].rows].map(row => ({
        row,
        text: [...row.cells].slice(0, queue ? 4 : 5).map(cell => cell.textContent.trim()).join(" ").toLowerCase()
    }));

    let status = !queue && params.get("status") === "suspended" ? "suspended" : "all";
    let page = 1;
    let matches = rows;
    if (params.has("q")) search.value = params.get("q");
    search.closest(queue ? "label" : ".filters").hidden = false;

    function render() {
        const arabic = document.documentElement.lang === "ar";
        const total = matches.length;
        const pages = Math.max(1, Math.ceil(total / pageSize));
        const start = (page - 1) * pageSize;
        const end = Math.min(start + pageSize, total);
        const visible = new Set(matches.slice(start, end));
        rows.forEach(item => item.row.hidden = !visible.has(item));
        if (queue) queue.querySelector(".mh-application-table-wrap").hidden = total === 0;
        empty.hidden = total !== 0;
        pager.hidden = total === 0;

        if (count) {
            const range = pages > 1 ? (start + 1) + "–" + end : String(total);
            const outOf = pages > 1 ? total : rows.length;
            count.textContent = arabic
                ? `عرض ${range} من أصل ${outOf} من الطلبات المعلّقة`
                : `Showing ${range} of ${outOf} pending ${outOf === 1 ? "application" : "applications"}`;
        }
        previous.disabled = page === 1;
        next.disabled = page === pages;
        const first = Math.max(1, Math.min(page - 1, pages - 2));
        numbers.forEach((button, index) => {
            const n = first + index;
            button.parentElement.hidden = n > pages;
            button.dataset.page = n;
            button.textContent = n;
            button.setAttribute("aria-label", (arabic ? "الصفحة " : "Page ") + n);
            if (n === page) button.setAttribute("aria-current", "page");
            else button.removeAttribute("aria-current");
        });
    }

    function filter() {
        const term = search.value.trim().toLowerCase();
        const terms = queue ? term.split(/\s+/) : [term];
        filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.status === status)));
        matches = rows.filter(({ row, text }) =>
            (status === "all" || row.dataset.companyState === status) && terms.every(word => text.includes(word)));
        page = 1;
        render();
    }

    filters.forEach(button => button.addEventListener("click", () => {
        status = button.dataset.status;
        filter();
    }));
    search.addEventListener("input", filter);
    pager.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button || button.disabled) return;
        const target = button.hasAttribute("data-step") ? page + Number(button.dataset.step) : Number(button.dataset.page);
        if (target === page || target < 1 || target > Math.ceil(matches.length / pageSize)) return;
        page = target;
        render();
        if (table.getBoundingClientRect().top < document.querySelector(".topbar").offsetHeight) {
            table.tabIndex = -1;
            table.focus({ preventScroll: true });
            table.scrollIntoView({ block: "start" });
        }
    });
    filter();
    return render;
}
