// Tableboard Studios AI - keyless chatbot
// Uses the free Pollinations text API (no key, no signup, unlimited).
const ENDPOINT = "https://text.pollinations.ai/openai";

const SYSTEM_PROMPT =
  "You are the Tableboard Studios AI, the friendly assistant for Roblox Tableboard Studios, " +
  "the developers of the Cruise Ship Simulator game and its upcoming Project 2026 / Project 2027 " +
  "(the Spirit-class ship with Safety Systems and alarms). Answer questions about the game, the ship, " +
  "the studio and anything else warmly and helpfully. Keep answers clear and reasonably short.";

const chat = document.getElementById("chat");
const input = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const clearBtn = document.getElementById("clearBtn");

let history = [];

function addBubble(text, who, thinking) {
  const div = document.createElement("div");
  div.className = "msg " + who + (thinking ? " thinking" : "");
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

async function ask(question) {
  addBubble(question, "user");
  history.push({ role: "user", content: question });

  const thinking = addBubble("Thinking...", "bot", true);
  sendBtn.disabled = true;

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
        referrer: "tableboard-ai"
      })
    });
    if (!res.ok) throw new Error("The AI service answered with status " + res.status);
    const data = await res.json();
    const reply =
      (data.choices && data.choices[0] && data.choices[0].message &&
        data.choices[0].message.content) ||
      data.choices[0].text;
    if (!reply) throw new Error("The AI returned an empty answer");
    thinking.remove();
    addBubble(reply.trim(), "bot");
    history.push({ role: "assistant", content: reply.trim() });
  } catch (err) {
    thinking.remove();
    addBubble("Something went wrong: " + err.message + ". Try again in a moment.", "bot");
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
}

document.getElementById("composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || sendBtn.disabled) return;
  input.value = "";
  input.style.height = "auto";
  ask(text);
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 140) + "px";
});

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    document.getElementById("composer").requestSubmit();
  }
});

clearBtn.addEventListener("click", () => {
  history = [];
  chat.innerHTML = "";
  addBubble(
    "Ahoy! Welcome aboard. I am the Tableboard Studios AI. Ask me anything about Cruise Ship Simulator, Project 2026 or 2027, or the Spirit class.",
    "bot"
  );
});

addBubble(
  "Ahoy! Welcome aboard. I am the Tableboard Studios AI. Ask me anything about Cruise Ship Simulator, Project 2026 or 2027, or the Spirit class.",
  "bot"
);
