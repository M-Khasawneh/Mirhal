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
        tabList.classList.toggle("on-company", selected.dataset.accountType === "business");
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
            indicators[number].querySelector(".stage").textContent = number < index ? "✓" : number + 1;
        }
        back.hidden = index === 0;
        submitLabel.firstElementChild.hidden = index !== lastStep;
        submitLabel.lastElementChild.hidden = index === lastStep;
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

(() => {
  const registration = document.querySelector('[data-registration]')
  if (!registration) return
  const $ = (selector, scope = document) => scope.querySelector(selector)
  const all = (selector, scope) => Array.from(scope.querySelectorAll(selector))
  const preview = $('#file-view')
  const copy = (en, ar) => document.documentElement.lang === 'ar' ? ar : en
  const uploads = new Map()
  let previewOpener

  function dismiss(dialog) {
    $('.auth-close', dialog).onclick = () => dialog.close()
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return
      const r = dialog.getBoundingClientRect()
      if (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) dialog.close()
    })
  }
  dismiss(preview)

  function setError(input, message) {
    input.setAttribute('aria-invalid',String(Boolean(message)))
    $('#'+input.id+'-message').textContent = message
  }
  // Use only temporary in-memory object URLs for local previews.
  function clearFile(input, clearSelection = true) {
    const old = uploads.get(input)
    if (old) URL.revokeObjectURL(old.url)
    uploads.delete(input)
    if (clearSelection) input.value = ''
    const row = input.parentElement
    $('.thumbnail',row).replaceChildren()
    $('.file-info > bdi',row).textContent = ''
    $('.selection',row).hidden = true
    $('.empty-drop',row).hidden = false
    input.hidden = false
    setError(input,'')
  }

  function acceptFile(input,files) {
    if (!files.length) return
    const file = files[0]
    const pdf = /\.pdf$/i.test(file.name)
    const type = pdf ? 'application/pdf' : /\.png$/i.test(file.name) ? 'image/png' : /\.jpe?g$/i.test(file.name) ? 'image/jpeg' : ''
    let message = ''
    if (files.length > 1) message = copy('Choose one file per document.','اختر ملفًا واحدًا لكل مستند.')
    else if (!type || (file.type && file.type !== type)) message = copy('Choose a PDF, JPG, or PNG file.', 'اختر ملف PDF أو JPG أو PNG.')
    else if (!file.size) message = copy('Choose a file that isn’t empty.','اختر ملفًا غير فارغ.')
    else if (file.size > 5*1024*1024) message = copy('Choose a file up to 5 MB.', 'اختر ملفًا لا يتجاوز 5 ميغابايت.')
    const row = input.parentElement
    if (message) {
      clearFile(input)
      setError(input,message)
      return
    }
    // Keep the selected file on the named input for the MVC multipart POST.
    clearFile(input, false)
    window.jQuery?.(input.form).data('validator')?.element(input)
    const url = URL.createObjectURL(file)
    uploads.set(input,{url,name:file.name,pdf})
    const thumb = $('.thumbnail',row)
    if (pdf) {
      thumb.textContent = 'PDF'
      file.slice(0,5).text().then(header=>{
        if(uploads.get(input)?.url !== url || header === '%PDF-') return
        rejectPreview()
      },rejectPreview)
    }
    else {
      const image = document.createElement('img')
      image.alt = ''
      image.onerror = rejectPreview
      image.src = url
      thumb.append(image)
    }
    function rejectPreview(){
      if(uploads.get(input)?.url !== url) return
      const restore = row.contains(document.activeElement)
      clearFile(input)
      setError(input,copy('This file cannot be opened. Choose another file.', 'تعذّر فتح الملف. اختر ملفًا آخر.'))
      if(restore) input.focus({preventScroll:true})
    }
    $('.file-info > bdi',row).textContent = file.name
    $('.file-info small bdi',row).textContent = file.size >= 1048576 ?
      (file.size/1048576).toFixed(2)+' MB' : Math.ceil(file.size/1024)+' KB'
    input.hidden = true
    $('.empty-drop',row).hidden = true
    $('.selection',row).hidden = false
    $('.preview-file',row).focus({preventScroll:true})
  }
  all('.drop',registration).forEach(row => {
    const input = $('input',row)
    input.onchange = () => acceptFile(input,Array.from(input.files))
    row.ondragover = e => {
      e.preventDefault()
      row.classList.add('dragging')
      e.dataTransfer.dropEffect = 'copy'
    }
    row.ondragleave = e => { if (!row.contains(e.relatedTarget)) row.classList.remove('dragging') }
    row.ondrop = e => {
      e.preventDefault()
      row.classList.remove('dragging')
      if (!e.dataTransfer.files.length) return
      input.files = e.dataTransfer.files
      input.dispatchEvent(new Event('change', {bubbles:true}))
    }
    $('.remove-file',row).onclick = () => {
      clearFile(input)
      input.focus({preventScroll:true})
    }
    $('.preview-file',row).onclick = () => {
      const file = uploads.get(input)
      if (!file) return
      previewOpener = $('.preview-file',row)
      $('#file-title').textContent = file.name
      const el = document.createElement(file.pdf ? 'object' : 'img')
      if(file.pdf) {
        el.type = 'application/pdf'
        el.data = file.url + '#toolbar=0&navpanes=0'
        el.setAttribute('aria-label', file.name)
        el.textContent = copy('This browser cannot display a PDF preview.', 'لا يدعم هذا المتصفح معاينة ملفات PDF.')
      } else {
        el.src = file.url
        el.alt = file.name
      }
      $('.file-body').replaceChildren(el)
      preview.showModal()
    }
  })
  preview.addEventListener('close', () => {
    if(preview.open) return
    previewOpener?.focus({preventScroll:true})
    previewOpener = null
    $('.file-body').replaceChildren()
    $('#file-title').textContent = ''
  })
  // Keep a missed drop from navigating the browser away from an open form.
  for(const type of ['drop','dragover']) {
    document.addEventListener(type, e => {
      if(e.dataTransfer.types.includes('Files')) e.preventDefault()
    })
  }
})()
