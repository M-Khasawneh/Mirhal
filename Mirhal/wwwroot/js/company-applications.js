(() => {
    const queue = document.querySelector("[data-application-queue]");
    const search = queue?.querySelector("[data-application-search]");
    if (!search) {
        return;
    }

    const applications = [...queue.querySelectorAll("[data-application-row]")].map((row) => ({
        row,
        text: [...row.cells].slice(0, 4).map((cell) => cell.textContent.trim()).join(" ").toLowerCase()
    }));
    const noResults = queue.querySelector("[data-application-no-results]");
    const resultCount = queue.querySelector("[data-application-count]");
    const table = queue.querySelector(".mh-application-table-wrap");
    const label = applications.length === 1 ? "application" : "applications";

    function filterApplications() {
        const terms = search.value.trim().toLowerCase().split(/\s+/);
        let visibleCount = 0;
        for (const { row, text } of applications) {
            const matches = terms.every((term) => text.includes(term));
            row.hidden = !matches;
            visibleCount += Number(matches);
        }
        table.hidden = visibleCount === 0;
        noResults.hidden = visibleCount > 0;
        resultCount.textContent = `Showing ${visibleCount} of ${applications.length} pending ${label}`;
    }

    search.closest("label").hidden = false;
    search.addEventListener("input", filterApplications);
    filterApplications();
})();
