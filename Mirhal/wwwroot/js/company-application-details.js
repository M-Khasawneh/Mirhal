  document.addEventListener("DOMContentLoaded", function () {

    const modal = document.getElementById("rejectCompanyModal");
    const reason = document.getElementById("rejectionReason");
    const counter = document.getElementById("rejectionCounter");

    if (!modal || !reason || !counter) {
        return;
    }

    const confirmButton = modal.querySelector(".mh-reject-confirm");

    if (!confirmButton) {
        return;
    }

    function updateRejectionState() {

        const length = reason.value.length;

        counter.textContent = `${length}/1000`;

        confirmButton.disabled =
            reason.value.trim().length === 0 ||
            length > 1000;
    }

    reason.addEventListener("input", updateRejectionState);

    modal.addEventListener("shown.bs.modal", function () {
        reason.focus();
    });

    modal.addEventListener("hidden.bs.modal", function () {
        reason.value = "";
        updateRejectionState();
    });

    updateRejectionState();
});