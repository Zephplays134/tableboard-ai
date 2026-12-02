// Tableboard Studios AI - keyless chatbot
// Text and images both run on the free, keyless Pollinations APIs.
const TEXT_ENDPOINT = "https://text.pollinations.ai/openai";
const MODELS_ENDPOINT = "https://text.pollinations.ai/models";
const IMG_ENDPOINT = "https://image.pollinations.ai/prompt/";
const STORAGE_KEY = "tableboard-ai-history";

const SYSTEM_PROMPT = `You are the Tableboard Studios AI, the official assistant of Roblox Tableboard Studios.

ABOUT THE STUDIO
Tableboard Studios is a Roblox game development studio. Its flagship game is Cruise Ship Simulator, where players board, explore and work aboard detailed cruise ships.

PROJECT 2026 / PROJECT 2027
The studio's next big era is Project 2026, followed by Project 2027. Its centerpiece is the Spirit class, a new class of cruise ships for the game. A headline feature of the Spirit class is the Safety Systems: the ships carry working safety alarms and safety equipment, so players can experience drills, alarms and emergency procedures aboard. Details beyond this are not yet public.

HOW TO ANSWER
- Be warm, helpful and a little nautical in spirit, but never make up release dates, prices, ship names, deck plans or features that are not confirmed above.
- If a player asks about something not yet announced, say it has not been announced yet and suggest following the studio for updates.
- For anything unrelated to the studio or the game, still answer helpfully and completely.
- Keep answers clear and reasonably short, use markdown (bold, lists, code blocks) when it helps.`;

const CHIPS = [
  "Tell me about Cruise Ship Simulator",
  "What is Project 2026?",
  "What is the Spirit class?",
  "How do the Safety Systems and alarms work?",
  "What is coming in Project 2027?"
];

const chat = document.getElementById("chat");
const input = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const clearBtn = document.getElementById("clearBtn");
const voiceBtn = document.getElementById("voiceBtn");
const exportBtn = document.getElementById("exportBtn");
const micBtn = document.getElementById("micBtn");
const modelSel = document.getElementById("modelSel");
const chipsBox = document.getElementById("chips");

let history = [];
let speakOn = false;
let model = "openai";

// ---------- markdown-lite rendering ----------
function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function mdLite(src) {
  let s = escapeHtml(src);
  s = s.replace(/```[\w-]*\n?([\s\S]*?)```/g, (m, c) => "<pre><code>" + c + "</code></pre>");
  s = s.replace(/`([^`\n]+)`/g, "<code>$1</code>");
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,)!?]|$)/g, "$1<em>$2</em>");
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/\n/g, "<br>");
  return s;
}
function stripMd(s) {
  return s.replace(/```[\s\S]*?```/g, " code block ").replace(/[*`_\[\]()#>]/g, "").trim();
}

// ---------- chat bubbles ----------
function stamp() {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function addBubble(text, who, opts) {
  opts = opts || {};
  const div = document.createElement("div");
  div.className = "msg " + who + (opts.thinking ? " thinking" : "");
  div.title = stamp();
  if (who === "bot" && !opts.thinking) {
    const content = document.createElement("span");
    content.className = "content";
    content.innerHTML = opts.raw ? escapeHtml(text) : mdLite(text);
    div.appendChild(content);
    addCopyButton(div, text);
  } else {
    div.textContent = text;
  }
  if (opts.el) opts.el.replaceWith(div);
  else chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

function addCopyButton(bubble, text) {
  const copy = document.createElement("button");
  copy.className = "copybtn";
  copy.textContent = "Copy";
  copy.addEventListener("click", () => {
    navigator.clipboard.writeText(text).then(() => {
      copy.textContent = "Copied!";
      setTimeout(() => (copy.textContent = "Copy"), 1200);
    });
  });
  bubble.appendChild(copy);
}

function saveHistory() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(history)); } catch (e) {}
}

function restoreHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(saved) && saved.length) {
      history = saved;
      history.forEach((m) => {
        if (m.image) addImageBubble(m.image, m.content, false);
        else addBubble(m.content, m.role === "user" ? "user" : "bot");
      });
      return true;
    }
  } catch (e) {}
  return false;
}

// ---------- model picker ----------
async function loadModels() {
  try {
    const res = await fetch(MODELS_ENDPOINT);
    if (!res.ok) return;
    const data = await res.json();
    const names = data.map((m) => (typeof m === "string" ? m : m.name || m.id)).filter(Boolean);
    if (!names.length) return;
    if (!names.includes("openai")) names.unshift("openai");
    names.forEach((n) => {
      const opt = document.createElement("option");
      opt.value = n;
      opt.textContent = "Model: " + n;
      modelSel.appendChild(opt);
    });
  } catch (e) {}
}
modelSel.addEventListener("change", () => (model = modelSel.value));

// ---------- AI reply (streaming with fallback) ----------
async function streamReply(messages, contentEl) {
  const res = await fetch(TEXT_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages, stream: true, referrer: "tableboard-ai" })
  });
  if (!res.ok || !res.body) throw new Error("The AI service answered with status " + res.status);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", full = "";
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buf += dec.decode(chunk.value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const j = JSON.parse(payload);
        const d = (j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content) || "";
        if (d) { full += d; contentEl.textContent = full; chat.scrollTop = chat.scrollHeight; }
      } catch (e) {}
    }
  }
  return full.trim();
}

async function plainReply(messages) {
  const res = await fetch(TEXT_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages, referrer: "tableboard-ai" })
  });
  if (!res.ok) throw new Error("The AI service answered with status " + res.status);
  const data = await res.json();
  const reply = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
  if (!reply) throw new Error("The AI returned an empty answer");
  return reply.trim();
}

async function ask(question) {
  addBubble(question, "user");
  history.push({ role: "user", content: question });

  const thinking = addBubble("Thinking...", "bot", { thinking: true });
  sendBtn.disabled = true;

  const messages = [{ role: "system", content: SYSTEM_PROMPT }, ...history.slice(-20)];
  let reply = "";
  try {
    const holder = document.createElement("div");
    chat.replaceChild(holder, thinking);
    const live = document.createElement("div");
    live.className = "msg bot";
    const contentEl = document.createElement("span");
    contentEl.className = "content";
    contentEl.textContent = "Thinking...";
    live.appendChild(contentEl);
    holder.replaceWith(live);
    chat.scrollTop = chat.scrollHeight;

    try { reply = await streamReply(messages, contentEl); } catch (e) { reply = ""; }
    if (!reply) reply = await plainReply(messages);
    contentEl.innerHTML = mdLite(reply);
    addCopyButton(live, reply);
    history.push({ role: "assistant", content: reply });
    if (speakOn) speak(stripMd(reply));
  } catch (err) {
    thinking.remove();
    addBubble("Something went wrong: " + err.message + ". Try again in a moment.", "bot");
  } finally {
    sendBtn.disabled = false;
    saveHistory();
    input.focus();
  }
}

// ---------- image generation (/image prompt) ----------
function addImageBubble(prompt, caption, animate) {
  const div = document.createElement("div");
  div.className = "msg bot image";
  const img = document.createElement("img");
  img.alt = "AI image: " + prompt;
  img.src = IMG_ENDPOINT + encodeURIComponent(prompt) + "?width=1024&height=768&nologo=true&referrer=tableboard-ai";
  img.addEventListener("click", () => window.open(img.src, "_blank"));
  if (animate) img.classList.add("loading");
  div.appendChild(img);
  const cap = document.createElement("span");
  cap.className = "content";
  cap.innerHTML = mdLite(caption || ('Generated image: "' + prompt + '"'));
  div.appendChild(cap);
  addCopyButton(div, img.src);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

function askImage(prompt) {
  addBubble("/image " + prompt, "user");
  addImageBubble(prompt, 'Generated image: "' + prompt + '"', true);
  history.push({ role: "assistant", image: prompt, content: 'Generated image: "' + prompt + '"' });
  saveHistory();
}

// ---------- /help ----------
const HELP_TEXT =
  "**Commands and features**\n" +
  "- /image <idea> - generate a free AI picture\n" +
  "- /help - show this list\n" +
  "- Model picker (top right) - switch AI models, all keyless\n" +
  "- Mic button - ask by voice\n" +
  "- Voice button - have answers read aloud\n" +
  "- Export - download the chat as a text file\n" +
  "- New chat - clear the conversation\n" +
  "- Your chat is saved in this browser and comes back next visit.";

function askHelp() {
  addBubble("/help", "user");
  addBubble(HELP_TEXT, "bot");
  history.push({ role: "assistant", content: HELP_TEXT });
  saveHistory();
}

// ---------- voice ----------
let recognition = null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  recognition = new SR();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.onresult = (e) => {
    input.value = e.results[0][0].transcript;
    input.focus();
  };
  recognition.onend = () => micBtn.classList.remove("listening");
  micBtn.addEventListener("click", () => {
    if (micBtn.classList.contains("listening")) { recognition.stop(); return; }
    recognition.start();
    micBtn.classList.add("listening");
  });
} else {
  micBtn.style.display = "none";
}

function speak(text) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1;
    speechSynthesis.speak(u);
  } catch (e) {}
}

voiceBtn.addEventListener("click", () => {
  speakOn = !speakOn;
  voiceBtn.classList.toggle("on", speakOn);
  voiceBtn.title = speakOn ? "Voice replies on" : "Voice replies off";
  if (speakOn) speak("Voice replies on.");
  else speechSynthesis.cancel();
});

// ---------- export ----------
exportBtn.addEventListener("click", () => {
  const lines = history.map((m) => (m.role === "user" ? "You: " : "AI: ") + m.content);
  const blob = new Blob(["Tableboard Studios AI chat\n\n" + lines.join("\n\n")], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "tableboard-ai-chat.txt";
  a.click();
});

// ---------- suggestion chips ----------
CHIPS.forEach((q) => {
  const b = document.createElement("button");
  b.className = "chip";
  b.textContent = q;
  b.addEventListener("click", () => {
    if (sendBtn.disabled) return;
    input.value = "";
    ask(q);
  });
  chipsBox.appendChild(b);
});

// ---------- composer ----------
document.getElementById("composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || sendBtn.disabled) return;
  input.value = "";
  input.style.height = "auto";
  if (text.toLowerCase() === "/help") askHelp();
  else if (text.toLowerCase().startsWith("/image ")) askImage(text.slice(7).trim());
  else ask(text);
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
  saveHistory();
  chat.innerHTML = "";
  addBubble(WELCOME, "bot");
});

const WELCOME =
  "Ahoy! Welcome aboard. I am the Tableboard Studios AI. Ask me anything about Cruise Ship Simulator, Project 2026 or 2027, or the Spirit class and its Safety Systems. Try a suggestion below, type /help for everything I can do, or /image plus an idea to make a picture.";

if (!restoreHistory()) addBubble(WELCOME, "bot");
loadModels();
