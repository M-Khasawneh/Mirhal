(() => {
    const registration = document.querySelector("[data-registration]");
    if (!registration) {
        return;
    }

    const tabList = registration.querySelector("[data-register-tabs]");
    const tabs = [...tabList.querySelectorAll("[data-account-type]")];
    tabList.setAttribute("role", "tablist");

    function selectAccount(selected, focus = false) {
        for (const tab of tabs) {
            const active = tab === selected;
            const panel = document.getElementById(tab.hash.slice(1));
            tab.setAttribute("role", "tab");
            tab.setAttribute("aria-controls", panel.id);
            tab.setAttribute("aria-selected", String(active));
            tab.tabIndex = active ? 0 : -1;
            panel.setAttribute("role", "tabpanel");
            panel.removeAttribute("aria-label");
            panel.setAttribute("aria-labelledby", tab.id);
            panel.hidden = !active;
        }
        if (focus) {
            selected.focus();
        }
    }

    for (const [index, tab] of tabs.entries()) {
        tab.addEventListener("click", (event) => {
            event.preventDefault();
            selectAccount(tab, true);
        });
        tab.addEventListener("keydown", (event) => {
            if (event.key === " ") {
                event.preventDefault();
                selectAccount(tab, true);
                return;
            }
            const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
            if (!keys.includes(event.key)) {
                return;
            }
            event.preventDefault();
            const target = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs.at(-1) : tabs[1 - index];
            selectAccount(target, true);
        });
    }
    selectAccount(tabs.find((tab) => tab.dataset.accountType === registration.dataset.initialAccount) ?? tabs[0]);
    registration.querySelector("[data-register-fallback-heading]").hidden = true;

    for (const button of registration.querySelectorAll("[data-register-password]")) {
        const input = document.getElementById(button.getAttribute("aria-controls"));
        button.hidden = false;
        input.closest(".password").classList.add("has-toggle");
        button.addEventListener("click", () => {
            const show = input.type === "password";
            const action = show ? "Hide" : "Show";
            input.type = show ? "text" : "password";
            button.textContent = action;
            button.setAttribute("aria-label", action + " " + button.dataset.passwordLabel);
        });
    }

    const form = registration.querySelector("[data-company-registration]");
    const steps = [...form.querySelectorAll("[data-register-step]")];
    const stepper = registration.querySelector("[data-register-stepper]");
    const indicators = [...stepper.children];
    const back = form.querySelector("[data-register-back]");
    const submitLabel = form.querySelector("[data-register-submit-label]");
    const lastStep = steps.length - 1;
    let activeStep = 0;

    function showStep(index, focus = false) {
        activeStep = index;
        for (const [number, step] of steps.entries()) {
            const active = number === index;
            step.hidden = !active;
            indicators[number].classList.toggle("complete", number < index);
            if (active) {
                indicators[number].setAttribute("aria-current", "step");
            } else {
                indicators[number].removeAttribute("aria-current");
            }
            indicators[number].querySelector(".step-number").textContent = number < index ? "✓" : number + 1;
        }
        back.hidden = index === 0;
        submitLabel.textContent = index === lastStep ? "Register company" : "Continue";
        if (focus) {
            steps[index].querySelector("legend").focus();
        }
    }

    function currentStepIsValid() {
        const validator = window.jQuery?.(form).data("validator");
        if (validator) {
            const valid = validator.form();
            if (!valid) {
                validator.focusInvalid();
            }
            return valid;
        }

        const confirm = steps[activeStep].querySelector('[name="BusinessOwner.ConfirmPassword"]');
        if (confirm) {
            const password = steps[activeStep].querySelector('[name="BusinessOwner.Password"]');
            confirm.setCustomValidity(!confirm.value || confirm.value === password.value ? "" : "The passwords do not match.");
        }
        return [...steps[activeStep].querySelectorAll("input, select")].every((input) => input.reportValidity());
    }

    form.noValidate = true;
    form.addEventListener("submit", (event) => {
        const valid = currentStepIsValid();
        if (valid && activeStep === lastStep) {
            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();
        if (valid) {
            showStep(activeStep + 1, true);
        }
    }, true);
    back.addEventListener("click", () => showStep(activeStep - 1, true));
    stepper.hidden = false;
    showStep(0);
})();
