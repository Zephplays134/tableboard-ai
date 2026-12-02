# Tableboard Studios AI

A fully functional AI chatbot built in pure **HTML + CSS + JavaScript** for
**Roblox Tableboard Studios**, developers of Cruise Ship Simulator, making
Project 2026 / Project 2027 (the Spirit class with its Safety Systems).

## Features

- Unlimited and fully free: powered by the keyless Pollinations text API
- No API key, no account, no signup of any kind
- Remembers the conversation while the tab is open
- Cruise-ship themed interface, works on phones and desktops
- New chat button to start over

## Run it

Open `index.html` in any browser, or serve the folder:

```bash
python3 -m http.server 8080
```

then visit http://localhost:8080.

## How it works

`app.js` sends the conversation to Pollinations' OpenAI-compatible endpoint
(`https://text.pollinations.ai/openai`). No key is required, so the chatbot
works for anyone, anywhere, right out of the box.

## License

MIT
