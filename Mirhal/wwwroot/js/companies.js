function openReactivateModal(button) {
    const companyId = button.dataset.companyId;
    const companyName = button.dataset.companyName;

    document.getElementById("reactivateCompanyId").value =
        companyId;

    document.getElementById("reactivateCompanyName").textContent =
        companyName;

    document.getElementById("reactivateModal").showModal();
}

function closeReactivateModal() {
    document.getElementById("reactivateModal").close();
}


const suspendModal = document.getElementById("suspendModal");
const suspensionReason = document.getElementById("suspensionReason");
const reasonCounter = document.getElementById("reasonCounter");
const suspendConfirmBtn = document.getElementById("suspendConfirmBtn");


function updateSuspensionState() {

    const length = suspensionReason.value.length;

    reasonCounter.textContent = length;

    suspendConfirmBtn.disabled =
        suspensionReason.value.trim().length === 0 ||
        length > 1000;
}


function openSuspendModal(button) {
    const companyId = button.dataset.companyId;
    const companyName = button.dataset.companyName;

    document.getElementById("suspendCompanyId").value =
        companyId;

    document.getElementById("suspendCompanyName").textContent =
        companyName;

    suspensionReason.value = "";

    updateSuspensionState();

    suspendModal.showModal();
}


function closeSuspendModal() {
    suspendModal.close();
}


suspensionReason.addEventListener("input", updateSuspensionState);

updateSuspensionState();