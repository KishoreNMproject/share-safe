const statusElement = document.querySelector("#application-status");

fetch("/api/status", { headers: { Accept: "application/json" } })
    .then((response) => {
        if (!response.ok) {
            throw new Error("ShareSafe status request failed.");
        }
        return response.json();
    })
    .then((status) => {
        statusElement.textContent = `${status.application} is ${status.status.toLowerCase()}.`;
    })
    .catch(() => {
        statusElement.textContent = "ShareSafe status is unavailable.";
    });
