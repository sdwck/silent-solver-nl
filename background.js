const API_KEY = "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";

const MODELS = [
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "llama-3.1-8b-instant",
];
let currentModelIndex = 0;

chrome.commands.onCommand.addListener((command) => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]?.id) return;
    const tabId = tabs[0].id;

    if (command === "switch_model") {
      currentModelIndex = (currentModelIndex + 1) % MODELS.length;
      const newModel = MODELS[currentModelIndex];
      chrome.tabs.sendMessage(tabId, { action: "show_answer", text: `Model: ${newModel}` });
      return;
    }

    if (command === "toggle_view") {
      chrome.tabs.sendMessage(tabId, { action: "toggle" });
      return;
    }

    if (command === "solve_selection") {
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: () => {
          const sel = window.getSelection().toString();
          if (sel && sel.trim().length > 0) return sel;
          
          const hovered = document.querySelectorAll(':hover');
          return hovered.length > 0 ? hovered[hovered.length - 1].innerText : "";
        }
      }, (results) => {
        if (results && results[0] && results[0].result) {
          handleTextRequest(tabId, results[0].result);
        }
      });
      return;
    }

    chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: () => document.body.innerText
    }, (results) => {
      if (!results || !results[0]) return;
      const content = results[0].result;

      if (command === "solve_click") {
        handleClickRequest(tabId, content);
      } else if (command === "solve_show") {
        handleTextRequest(tabId, content);
      }
    });
  });
});

async function handleClickRequest(tabId, content) {
  try {
    const model = MODELS[currentModelIndex];
    console.log("Using model:", model);

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: model,
        messages: [
          {
            role: "system",
            content: "You are a quiz solver. Analyze the text and find the correct option. Return a JSON object with a 'targets' array containing the EXACT text of the correct answer. Example format: { \"targets\": [\"London\"] }. Do not hallucinate. IGNORE navigation menus."
          },
          { role: "user", content: content.substring(0, 15000) }
        ],
        response_format: { type: "json_object" }
      })
    });

    const data = await response.json();
    if (data.choices && data.choices[0]) {
      const targets = JSON.parse(data.choices[0].message.content).targets;
      chrome.tabs.sendMessage(tabId, { action: "click_targets", targets: targets });
    }
  } catch (e) {
    console.error(e);
  }
}

async function handleTextRequest(tabId, content) {
  try {
    const model = MODELS[currentModelIndex];
    console.log("Using model:", model);

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: model,
        messages: [
          {
            role: "system",
            content: "Solve the quiz question found in the text. Return ONLY the answer. Be extremely concise."
          },
          { role: "user", content: content.substring(0, 15000) }
        ]
      })
    });

    const data = await response.json();
    if (data.choices && data.choices[0]) {
      const answer = data.choices[0].message.content;
      chrome.tabs.sendMessage(tabId, { action: "show_answer", text: answer });
    }
  } catch (e) {
    console.error(e);
  }
}