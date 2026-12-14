(() => {
    const plot = document.querySelector(".plot");
    if (!plot) return;

    const source = JSON.parse(plot.dataset.weeks);
    const svg = plot.querySelector("svg");
    const tip = plot.querySelector(".chart-tip");
    const range = document.getElementById("range");
    const table = document.querySelector(".analytics tbody");
    const empty = plot.querySelector(".empty");
    let weeks, dates, left, step, selected;

    function showPoint(index) {
        if (!weeks.length || !empty.hidden) return;
        selected = Math.max(0, Math.min(index, weeks.length - 1));
        const week = weeks[selected];
        const labels = document.querySelectorAll(".legend span span");
        tip.textContent = dates[selected] + "\n" + labels[0].textContent + " · " + week.approved
            + "\n" + labels[1].textContent + " · " + week.rejected;
        tip.hidden = false;
        const x = left + selected * step;
        const marker = svg.querySelector(".marker");
        marker.setAttribute("transform", "translate(" + x + " 0)");
        marker.setAttribute("visibility", "visible");
        const position = svg.getBoundingClientRect().left - plot.getBoundingClientRect().left + x;
        const start = position + tip.offsetWidth + 12 > plot.clientWidth ? position - tip.offsetWidth - 12 : position + 12;
        tip.style.left = Math.max(6, start) + "px";
        if (document.activeElement === svg) svg.setAttribute("aria-label", tip.textContent);
    }
    function hidePoint() {
        tip.hidden = true;
        svg.querySelector(".marker")?.setAttribute("visibility", "hidden");
        svg.setAttribute("aria-label", document.getElementById("decisions").textContent);
    }
    function draw() {
        hidePoint();
        weeks = source.slice(-Number(range.value));
        const arabic = document.documentElement.lang === "ar";
        const format = new Intl.DateTimeFormat(arabic ? "ar-JO-u-nu-latn" : "en-GB", {
            timeZone: "UTC", month: "short", day: "numeric"
        });
        dates = weeks.map(week => format.format(new Date(week.start + "T00:00:00Z")));
        table.replaceChildren();
        weeks.forEach((week, i) => {
            const row = table.insertRow();
            for (const value of [dates[i], week.approved, week.rejected]) row.insertCell().textContent = value;
        });

        const peak = Math.max(...weeks.map(w => Math.max(w.approved, w.rejected)));
        empty.hidden = peak > 0;
        svg.replaceChildren();
        if (!peak) return;
        const width = svg.clientWidth;
        const height = svg.clientHeight;
        const bottom = height - 33;
        const ticks = 4;
        const unit = Math.ceil(peak / ticks);
        left = Math.max(32, String(unit * ticks).length * 8 + 12);
        const right = width - 30;
        step = (right - left) / (weeks.length - 1);
        const x = i => left + step * i;
        const y = value => bottom - value / (unit * ticks) * (bottom - 14);
        const node = (tag, attrs, parent = svg) => {
            const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
            for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
            parent.append(el);
            return el;
        };

        const gradient = node("linearGradient", { id: "fill-approved", x2: 0, y2: 1 }, node("defs", {}));
        node("stop", { offset: 0, "stop-color": "var(--red)", "stop-opacity": 0.21 }, gradient);
        node("stop", { offset: 1, "stop-color": "var(--red)", "stop-opacity": 0.015 }, gradient);
        for (let i = 0; i <= ticks; i++) {
            const axis = y(i * unit);
            node("line", { x1: left, x2: right, y1: axis, y2: axis, stroke: "var(--line)", "stroke-dasharray": "4 5" });
            node("text", { x: left - 12, y: axis + 4, "text-anchor": "end" }).textContent = i * unit;
        }
        const skip = Math.max(1, Math.ceil(65 / step));
        dates.forEach((date, i) => {
            const last = dates.length - 1;
            if (i < last && (i % skip || last - i < skip)) return;
            node("text", { x: x(i), y: height - 8, direction: arabic ? "rtl" : "ltr", "text-anchor": "middle" }).textContent = date;
        });

        // Horizontal tangents keep each segment inside its actual weekly range.
        for (const key of ["approved", "rejected"]) {
            let d = "M" + left + " " + y(weeks[0][key]);
            for (let i = 1; i < weeks.length; i++) {
                const middle = x(i) - step / 2;
                d += " C" + middle + " " + y(weeks[i-1][key]) + " " + middle + " " + y(weeks[i][key]) + " " + x(i) + " " + y(weeks[i][key]);
            }
            if (key === "approved") {
                node("path", { d: d + " V" + bottom + " H" + left + " Z", fill: "url(#fill-approved)" });
                node("path", { d, fill: "none", stroke: "var(--red)", "stroke-width": 3 });
            } else {
                node("path", { d, fill: "none", stroke: "var(--dash)", "stroke-width": 2.5, "stroke-dasharray": "6 5" });
            }
        }
        node("line", { class: "marker", visibility: "hidden", y1: 12, y2: bottom, stroke: "var(--muted)", "stroke-dasharray": "3 3" });
        weeks.forEach((week, i) => node("circle", {
            cx: x(i), cy: y(week.approved), r: 3.5, fill: "var(--panel)", stroke: "var(--red)", "stroke-width": 2
        }));
    }
    function pointAtPointer(e) {
        showPoint(Math.round((e.clientX - svg.getBoundingClientRect().left - left) / step));
    }
    svg.addEventListener("pointermove", pointAtPointer);
    svg.addEventListener("click", pointAtPointer);
    svg.addEventListener("pointerleave", hidePoint);
    svg.addEventListener("focus", () => showPoint(weeks.length - 1));
    svg.addEventListener("blur", hidePoint);
    svg.addEventListener("keydown", e => {
        if (e.key === "Escape") hidePoint();
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        showPoint(selected + (e.key === "ArrowLeft" ? -1 : 1));
    });
    range.addEventListener("change", draw);
    new ResizeObserver(draw).observe(plot);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    draw();
})();
