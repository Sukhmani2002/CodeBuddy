🤖 CodeBuddy

CodeBuddy is a Chrome extension that uses Google Gemini AI to help students understand and solve LeetCode problems without immediately giving away the answer.

It provides a step-by-step learning flow directly on LeetCode:

Hints → Optimal Approach → Pseudo-code → Java Solution → Complexity Analysis

✨ Features

🤖 AI-powered LeetCode problem analysis

💡 Beginner-friendly hints without revealing the full solution

🧠 Optimal algorithmic approach

📋 Simple pseudo-code

☕ Optimal Java solution

⏱ Time and space complexity analysis

🎨 Integrated CodeBuddy panel on LeetCode problem pages

🔑 Gemini API key stored using Chrome Storage

⚡ Chrome Manifest V3 extension

🛠️ Tech Stack

JavaScript

HTML5

CSS3

Chrome Extensions Manifest V3

Google Gemini API

Chrome Storage API

LeetCode

📁 Project Structure

LeetCode-Buddy-main/
├── manifest.json       # Chrome extension configuration
├── background.js       # Gemini API and background service worker
├── content_script.js   # Injects CodeBuddy into LeetCode
├── panel.html          # CodeBuddy assistant panel
├── popup.html          # Extension settings UI
├── popup.js            # Popup/API-key handling
├── styles.css          # Extension styling
├── icons/
│   └── logo5.png       # CodeBuddy icon
└── README.md           # Project documentation

🚀 Installation

1. Download the project

Clone the repository or download the project files.

2. Open Chrome Extensions

Open:

chrome://extensions

Turn Developer mode ON.

3. Load CodeBuddy

Click Load unpacked and select the folder that directly contains:

manifest.json
background.js
content_script.js
popup.html

4. Add your Gemini API key

Open the CodeBuddy extension and enter your Gemini API key in the settings popup.

The key is stored with Chrome Storage and is used by the extension to communicate with the Gemini API.

5. Use CodeBuddy

Open any LeetCode problem page such as:

https://leetcode.com/problems/two-sum/

Click 🤖 CodeBuddy, then choose the learning stage you want.

🔐 Permissions

CodeBuddy uses the following permissions:

storage — stores the Gemini API key.

activeTab — interacts with the active LeetCode tab.

LeetCode host permission — allows the extension to work on LeetCode problem pages.

Gemini API host permission — allows the background service worker to call the Gemini API.

🧠 How It Works

LeetCode Problem
       ↓
CodeBuddy Content Script
       ↓
Extract Problem Title + Description
       ↓
Background Service Worker
       ↓
Google Gemini API
       ↓
AI Analysis
       ↓
CodeBuddy Panel

⚠️ Notes

A valid Gemini API key is required.

API availability, quotas, and model access depend on your Google AI account and current Gemini API policies.

Do not share your Gemini API key publicly or commit it to GitHub.

CodeBuddy is designed as a learning assistant; students should understand the approach instead of blindly copying solutions.

👨‍💻 Author

Sukhmani

Made with ❤️ for learning DSA and LeetCode.

📌 Future Improvements

Support for more programming languages

Better Markdown/code formatting

Difficulty-based learning modes

User progress tracking

AI-powered personalized practice plans

More LeetCode page/layout compatibility
