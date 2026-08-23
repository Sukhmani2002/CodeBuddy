console.log("🔥 CodeBuddy content_script.js LOADED");

let isUIRunning = false;
let panel = null;

function injectCodeBuddy() {
    if (isUIRunning || !document.body) return;

    if (
        !location.hostname.includes("leetcode.com") ||
        !location.pathname.includes("/problems/")
    ) {
        return;
    }

    console.log("🤖 CodeBuddy: Injecting UI...");

    const old = document.getElementById("codebuddy-launcher");
    if (old) old.remove();

    const launcher = document.createElement("button");

    launcher.id = "codebuddy-launcher";
    launcher.textContent = "🤖 CodeBuddy";
    launcher.title = "Open CodeBuddy";

    Object.assign(launcher.style, {
        position: "fixed",
        top: "80px",
        right: "24px",
        zIndex: "2147483647",
        padding: "12px 20px",
        border: "0",
        borderRadius: "10px",
        background: "#1677ff",
        color: "white",
        fontSize: "16px",
        fontWeight: "700",
        cursor: "pointer",
        boxShadow: "0 4px 14px rgba(0,0,0,.35)"
    });

    document.body.appendChild(launcher);

    fetch(chrome.runtime.getURL("panel.html"))
        .then(response => {
            if (!response.ok) {
                throw new Error(`panel.html HTTP ${response.status}`);
            }

            return response.text();
        })
        .then(html => {
            document.body.insertAdjacentHTML("beforeend", html);

            panel = document.getElementById("panel");

            if (!panel) {
                throw new Error("#panel not found in panel.html");
            }

            setupPanelBtn();

            launcher.addEventListener("click", togglePanel);

            isUIRunning = true;

            console.log("✅ CodeBuddy: Panel loaded successfully.");
        })
        .catch(err => {
            console.error("❌ CodeBuddy panel error:", err);
        });
}

function togglePanel() {
    if (!panel) {
        console.warn("⚠️ CodeBuddy: Panel is not ready yet.");
        return;
    }

    panel.classList.toggle("visible");
}

function setupPanelBtn() {
    const closeBtn = document.getElementById("close-btn");

    if (closeBtn) {
        closeBtn.addEventListener("click", togglePanel);
    }

    document.querySelectorAll(".btn, .btn-retry").forEach(button => {
        button.addEventListener("click", handleRevealBtn);
    });
}

function handleRevealBtn(event) {
    const button = event.currentTarget;
    const stage = button.dataset.stage;

    console.log("📩 CodeBuddy: Requested stage:", stage);

    // ---------------------------------------------
    // Find problem title
    // ---------------------------------------------

    const titleSelectors = [
        '[data-cy="question-title"]',
        ".text-title-large",
        ".mr-2.text-label-1"
    ];

    let titleEl = null;

    for (const selector of titleSelectors) {
        titleEl = document.querySelector(selector);

        if (titleEl) break;
    }

    // ---------------------------------------------
    // Find problem description
    // ---------------------------------------------

    const descSelectors = [
        '[data-track-load="description_content"]',
        'div[class*="elfjS"]',
        ".prose",
        'div[class*="question-content"]'
    ];

    let descEl = null;

    for (const selector of descSelectors) {
        descEl = document.querySelector(selector);

        if (descEl) break;
    }

    const problemTitle =
        titleEl?.innerText?.trim() ||
        document.title
            .replace(/\s*-\s*LeetCode.*$/i, "")
            .trim();

    const problemDescription =
        descEl?.innerText?.trim() || "";

    console.log("📝 CodeBuddy problem:", {
        title: problemTitle,
        descriptionFound: !!problemDescription
    });

    // ---------------------------------------------
    // Validate problem data
    // ---------------------------------------------

    if (!problemTitle || !problemDescription) {
        console.error("❌ CodeBuddy: Could not find problem data.");

        alert(
            "CodeBuddy could not read the LeetCode problem. " +
            "Please open the Description tab and try again."
        );

        return;
    }

    // ---------------------------------------------
    // UI loading state
    // ---------------------------------------------

    const contentDiv = document.getElementById(
        `${stage}-content`
    );

    const revealBtn = document.querySelector(
        `.btn[data-stage="${stage}"]`
    );

    const retryBtn = document.querySelector(
        `.btn-retry[data-stage="${stage}"]`
    );

    if (contentDiv) {
        contentDiv.style.display = "block";

        contentDiv.innerHTML =
            "<p>🤖 CodeBuddy is thinking...</p>";
    }

    if (retryBtn) {
        retryBtn.style.display = "none";
    }

    if (revealBtn) {
        revealBtn.disabled = true;
        revealBtn.textContent = "Loading...";
    }

    // ---------------------------------------------
    // Prepare problem
    // ---------------------------------------------

    const problem = `
Title: ${problemTitle}

Description:
${problemDescription}
`;

    console.log("📤 CodeBuddy: Sending request to background.js");
    console.log("📌 Stage:", stage);

    // ---------------------------------------------
    // SEND MESSAGE
    // IMPORTANT:
    // No callback here.
    // This prevents:
    // "The message port closed before a response was received."
    // ---------------------------------------------

    chrome.runtime.sendMessage({
        type: "getAnalysis",
        stage: stage,
        problem: problem
    });

    console.log(
        "✅ CodeBuddy: Request sent to background.js"
    );
}

// ---------------------------------------------
// Receive Gemini response
// ---------------------------------------------

chrome.runtime.onMessage.addListener((message) => {

    if (!message || message.type !== "analysisResult") {
        return;
    }

    const stage = message.stage;
    const content = message.content || "";

    console.log(
        "📥 CodeBuddy: Analysis result received:",
        stage
    );

    const contentDiv = document.getElementById(
        `${stage}-content`
    );

    const button = document.querySelector(
        `.btn[data-stage="${stage}"]`
    );

    const retryBtn = document.querySelector(
        `.btn-retry[data-stage="${stage}"]`
    );

    if (!contentDiv) {
        console.error(
            "❌ CodeBuddy: Content div not found:",
            `${stage}-content`
        );

        return;
    }

    const isError = content.startsWith("Error:");

    if (isError) {
        contentDiv.innerHTML =
            `<p class="error-message">${escapeHtml(content)}</p>`;
    } else {
        contentDiv.innerHTML =
            formatMarkdown(content);
    }

    contentDiv.style.display = "block";

    if (button) {
        button.style.display = "none";
    }

    if (retryBtn) {
        retryBtn.style.display =
            isError ? "inline-block" : "none";

        retryBtn.disabled = false;
        retryBtn.textContent = "Retry";
    }

    console.log(
        "✅ CodeBuddy: Result displayed for:",
        stage
    );
});

// ---------------------------------------------
// Escape HTML
// ---------------------------------------------

function escapeHtml(text) {
    return text.replace(
        /[&<>"']/g,
        c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[c])
    );
}

// ---------------------------------------------
// Markdown formatter
// ---------------------------------------------

function formatMarkdown(text) {

    let out = escapeHtml(text);

    // Code blocks
    out = out.replace(
        /```(\w*)\n([\s\S]*?)```/g,
        (_, lang, code) => {
            return `
                <pre>
                    <code class="language-${lang || "plaintext"}">
                        ${code.trim()}
                    </code>
                </pre>
            `;
        }
    );

    // Headings
    out = out.replace(
        /^### (.*)$/gim,
        "<h3>$1</h3>"
    );

    out = out.replace(
        /^## (.*)$/gim,
        "<h2>$1</h2>"
    );

    out = out.replace(
        /^# (.*)$/gim,
        "<h1>$1</h1>"
    );

    // Bold
    out = out.replace(
        /\*\*(.*?)\*\*/g,
        "<strong>$1</strong>"
    );

    // Bullet points
    out = out.replace(
        /(?:^|\n)[*-] (.*?)(?=\n|$)/g,
        "<li>$1</li>"
    );

    // Wrap consecutive list items
    out = out.replace(
        /(<li>.*?<\/li>)/gs,
        "<ul>$1</ul>"
    );

    // New lines
    out = out.replace(
        /\n/g,
        "<br>"
    );

    return out;
}

// ---------------------------------------------
// Boot
// ---------------------------------------------

function boot() {

    setTimeout(injectCodeBuddy, 1000);
    setTimeout(injectCodeBuddy, 2500);
    setTimeout(injectCodeBuddy, 5000);
}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        boot
    );

} else {

    boot();
}

// ---------------------------------------------
// Detect LeetCode SPA/page changes
// ---------------------------------------------

const observer = new MutationObserver(() => {

    if (
        !document.getElementById("codebuddy-launcher") &&
        location.pathname.includes("/problems/")
    ) {
        isUIRunning = false;
        panel = null;

        injectCodeBuddy();
    }
});

if (document.body) {

    observer.observe(
        document.body,
        {
            childList: true,
            subtree: true
        }
    );
}