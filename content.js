console.log("CloudWatch TraceID Copy Extension Loaded");

let iframeDoc = null;
let attempts = 0;
const MAX_ATTEMPTS = 20;
const DELAY_MS = 500;

function addCopyButtons() {
    if (!iframeDoc) return;

    const rows = iframeDoc.querySelectorAll('tr[data-selection-item="item"]');
    if (!rows.length) return;

    rows.forEach(row => {
        if (row.dataset.traceBtnAdded === "1") return;

        const traceIdKey = Array.from(row.querySelectorAll(".logs__events__json-key"))
            .find(el => el.textContent.includes('"traceId"'));
        if (!traceIdKey) return;

        const traceValueEl = traceIdKey.nextElementSibling;
        if (!traceValueEl) return;

        const traceId = traceValueEl.textContent.replace(/"/g, "");

        const btn = iframeDoc.createElement("button");
        btn.textContent = "📋";
        btn.style.cursor = "pointer";
        btn.style.border = "none";
        btn.style.background = "transparent";
        btn.style.marginLeft = "6px";
        btn.title = "Copy traceId";

        btn.addEventListener("click", () => {
            navigator.clipboard.writeText(`"${traceId}"`);
            btn.textContent = "✔️";
            setTimeout(() => (btn.textContent = "📋"), 1200);
        });
        const redirectBtn = iframeDoc.createElement("button");
        redirectBtn.textContent = "🔗";
        redirectBtn.style.cursor = "pointer";
        redirectBtn.style.border = "none";
        redirectBtn.style.background = "transparent";
        redirectBtn.style.marginLeft = "4px";
        redirectBtn.title = "Open filtered logs";

        redirectBtn.addEventListener("click", () => {
            const url = window.location.href;

            // Encode traceId inside AWS-style double-encoded quotes
            const encodedTrace = `$2522${traceId}$2522`;

            // Detect existing filterPattern (with or without value)
            const filterRegex = /\$26filterPattern\$3D(?:\$2522.*?\$2522)?/;

            let newUrl;

            if (filterRegex.test(url)) {
                // Case 1: filterPattern already exists → replace it
                newUrl = url.replace(
                    filterRegex,
                    `$26filterPattern$3D${encodedTrace}`
                );
            } else {
                // Case 2: filterPattern does NOT exist → append correctly

                if (url.includes("$3F")) {
                    // Already has a query → use $26 ( = '&' )
                    newUrl = `${url}$26filterPattern$3D${encodedTrace}`;
                } else {
                    // No query → start with $3F ( = '?' )
                    newUrl = `${url}$3FfilterPattern$3D${encodedTrace}`;
                }
            }

            window.open(newUrl, "_blank");
        });




        traceValueEl.insertAdjacentElement("afterend", redirectBtn);
        traceValueEl.insertAdjacentElement("afterend", btn);

        row.dataset.traceBtnAdded = "1";


    });
}

function waitForRows() {
    if (!iframeDoc) return;

    const rows = iframeDoc.querySelectorAll('tr[data-selection-item="item"]');

    if (rows.length > 0) {
        addCopyButtons();
        return;
    }

    attempts++;
    if (attempts > MAX_ATTEMPTS) {
        console.log("Stopped: Max attempts reached.");
        return;
    }

    setTimeout(waitForRows, DELAY_MS);
}

function waitForIframe() {
    const iframe = document.querySelector("iframe");
    console.log("Looking for iframe:", iframe);

    if (iframe && iframe.contentDocument) {
        iframeDoc = iframe.contentDocument;

        // Reset attempts before scanning rows
        attempts = 0;

        waitForRows();

        // Also watch changes INSIDE the iframe

        let mutationScheduled = false;

        const observer = new MutationObserver(() => {
            if (!mutationScheduled) {
                mutationScheduled = true;
                requestAnimationFrame(() => {
                    addCopyButtons();
                    mutationScheduled = false;
                });
            }
        });
        observer.observe(iframeDoc, { childList: true, subtree: true });

        return;
    }

    attempts++;
    if (attempts > MAX_ATTEMPTS) {
        console.log("Stopped: No iframe found after max attempts.");
        return;
    }

    setTimeout(waitForIframe, DELAY_MS);
}

waitForIframe();
