console.log("🔥 CodeBuddy background.js LOADED");

// ======================================================
// MESSAGE LISTENER
// ======================================================

chrome.runtime.onMessage.addListener((request, sender) => {

    if (request?.type !== "getAnalysis") {
        return;
    }

    const tabId = sender?.tab?.id;

    if (tabId == null) {
        console.error("❌ No valid sender tab.");
        return;
    }

    console.log("📩 CodeBuddy request received");
    console.log("📌 Stage:", request.stage);

    chrome.storage.sync.get(["geminiApiKey"], async (result) => {

        const apiKey = result?.geminiApiKey?.trim();

        if (!apiKey) {

            console.error("❌ Gemini API key not found.");

            sendResult(
                tabId,
                request.stage,
                "Error: Gemini API key is not set. Open CodeBuddy settings and save your API key."
            );

            return;
        }

        console.log("✅ Gemini API key found.");

        await callGeminiAPI(
            request.problem,
            request.stage,
            apiKey,
            tabId
        );
    });
});


// ======================================================
// GEMINI API
// ======================================================

async function callGeminiAPI(problem, stage, apiKey, tabId) {

    // Current stable Gemini model
    const model = "gemini-3.5-flash-lite";

    // IMPORTANT:
    // This MUST be a real URL.
    // Do NOT use Markdown syntax here.
    const apiUrl =
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const prompt = generatePrompt(problem, stage);

    console.log("🤖 CodeBuddy: Calling Gemini...");
    console.log("🧠 Model:", model);
    console.log("📌 Stage:", stage);
    console.log("🌐 API URL:", apiUrl);

    try {

        const response = await fetch(apiUrl, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey
            },

            body: JSON.stringify({

                contents: [
                    {
                        parts: [
                            {
                                text: prompt
                            }
                        ]
                    }
                ],

                // Keep response concise for CodeBuddy
                generationConfig: {
                    maxOutputTokens: 2048
                }
            })
        });

        console.log(
            "🌐 Gemini HTTP status:",
            response.status
        );

        const data = await response.json().catch(() => ({}));

        console.log(
            "📦 Gemini response:",
            data
        );

        // ==================================================
        // API ERROR
        // ==================================================

        if (!response.ok) {

            const errorMessage =
                data?.error?.message ||
                `Gemini API request failed with status ${response.status}`;

            console.error(
                "❌ Gemini API error:",
                errorMessage
            );

            sendResult(
                tabId,
                stage,
                `Error: ${errorMessage}`
            );

            return;
        }

        // ==================================================
        // GET RESPONSE TEXT
        // ==================================================

        const candidates = data?.candidates;

        if (!candidates || candidates.length === 0) {

            console.error(
                "❌ Gemini returned no candidates.",
                data
            );

            sendResult(
                tabId,
                stage,
                "Error: Gemini returned no candidates."
            );

            return;
        }

        const content =
            candidates?.[0]?.content?.parts
                ?.map(part => part.text || "")
                .join("")
                .trim();

        if (!content) {

            const reason =
                candidates?.[0]?.finishReason ||
                "unknown";

            console.error(
                "❌ Gemini returned no text.",
                data
            );

            sendResult(
                tabId,
                stage,
                `Error: Gemini returned no text. Finish reason: ${reason}`
            );

            return;
        }

        // ==================================================
        // SUCCESS
        // ==================================================

        console.log(
            "✅ Gemini response received successfully."
        );

        console.log(
            "📤 Sending result to LeetCode..."
        );

        sendResult(
            tabId,
            stage,
            content
        );

    } catch (error) {

        console.error(
            "🔥 Gemini request failed:",
            error
        );

        sendResult(
            tabId,
            stage,
            `Error: ${error?.message || "Unknown network error"}`
        );
    }
}


// ======================================================
// SEND RESULT TO CONTENT SCRIPT
// ======================================================

function sendResult(tabId, stage, content) {

    chrome.tabs.sendMessage(
        tabId,
        {
            type: "analysisResult",
            stage: stage,
            content: content
        },
        () => {

            if (chrome.runtime.lastError) {

                console.warn(
                    "⚠️ Could not send result to LeetCode tab:",
                    chrome.runtime.lastError.message
                );

                return;
            }

            console.log(
                "✅ Result sent to content_script.js"
            );
        }
    );
}


// ======================================================
// PROMPT GENERATOR
// ======================================================

function generatePrompt(problem, stage) {

    const base = `
You are CodeBuddy, an expert DSA teacher helping a beginner solve a LeetCode problem.

Rules:
- Be beginner-friendly.
- Be concise and clear.
- Focus on the optimal approach.
- Use Markdown.
- Do not add unnecessary stories.
- Do not unnecessarily repeat the problem.

LeetCode Problem:

${problem}
`;

    // ==================================================
    // HINTS
    // ==================================================

    if (stage === "hints") {

        return base + `

### 💡 Quick Hints

Give exactly 2-3 short hints.

Rules:
- Do NOT give code.
- Do NOT reveal the complete solution.
- Do NOT directly reveal the algorithm name.
- Do NOT directly reveal the data structure.
- Help the student think in the correct direction.
- Each hint should be one short sentence.
`;
    }


    // ==================================================
    // APPROACH
    // ==================================================

    if (stage === "approach") {

        return base + `

### 🧠 Optimal Approach

Explain the optimal algorithm in maximum 4 bullet points.

Include:
1. Main idea.
2. How the algorithm works.
3. Technique or data structure used.
4. Why it is efficient.

Do NOT provide code.
`;
    }


    // ==================================================
    // PSEUDOCODE
    // ==================================================

    if (stage === "pseudo") {

        return base + `

### 📋 Pseudo-code

Write simple beginner-friendly pseudocode.

Use a code block.

Keep it under approximately 10 lines.

Use simple structures such as:

function()
if condition:
for each element:
return result

Do NOT provide the actual Java solution.
`;
    }


    // ==================================================
    // SOLUTION
    // ==================================================

    if (stage === "solution") {

        return base + `

### ✅ Optimal Java Solution

Provide the optimal Java solution for this exact LeetCode problem.

Requirements:
- Use Java.
- Match the exact LeetCode method signature.
- Use the optimal approach.
- Use meaningful variable names.
- Keep code reasonably short.
- Add only important comments.

Format:

### Java Code

\`\`\`java
code here
\`\`\`

### Explanation

- Point 1
- Point 2
- Point 3
`;
    }


    // ==================================================
    // COMPLEXITY
    // ==================================================

    if (stage === "complexity") {

        return base + `

### ⏱ Complexity Analysis

Give only:

**Time Complexity:** O(...)

Short reason.

**Space Complexity:** O(...)

Short reason.

Keep it concise.
`;
    }


    // ==================================================
    // DEFAULT
    // ==================================================

    return base + `

Give a short and helpful explanation of the problem.
`;
}