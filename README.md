# Tableboard Studios AI

A fully functional AI chatbot built in pure **HTML + CSS + JavaScript** for
**Roblox Tableboard Studios**, developers of Cruise Ship Simulator, making
Project 2026 / Project 2027 (the Spirit class with its Safety Systems).

## Features

- Unlimited and fully free: keyless Pollinations text API, no account, no signup
- **Streaming replies**: answers type out live as they are generated
- **Image generation**: type `/image a giant cruise ship at sunset` for a free AI picture
- **Voice input**: tap the mic and speak your question (Chrome, Edge, Safari)
- **Voice replies**: hit the Voice button and answers are read aloud
- **Markdown**: bold, italics, links and code blocks render in answers
- **Copy button** on every reply
- **Chat history** saved in your browser, restored on your next visit
- **Export** the whole chat as a text file
- Cruise-ship themed interface, works on phones and desktops
- New chat button to start over

## Run it

Open `index.html` in any browser, or serve the folder:

```bash
python3 -m http.server 8080
```

then visit http://localhost:8080.

## How it works

`app.js` streams the conversation from Pollinations' OpenAI-compatible endpoint
(`https://text.pollinations.ai/openai`) and generates pictures from
`https://image.pollinations.ai/prompt/`. No key is required for either, so the
chatbot works for anyone, anywhere, right out of the box.

## License

MIT
