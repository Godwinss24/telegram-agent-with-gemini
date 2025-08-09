# Telegram Todo AI Agent

AI-powered, chat-first way to manage your todos.  
Instead of clicking around, just chat naturally — create, update, delete, and mark tasks as done.  
The AI can even remind you of pending tasks.

---

## 🚀 Features
- **AI-powered todo management** using Google Gemini with function calling.
- **Natural language interface** – just type what you want, no manual clicking.
- **User-specific task retrieval** so each user sees only their own tasks.
- **Reminders** for incomplete tasks.
- **CRUD support** for todos via chat commands.
- **Microservice architecture** with NestJS and TCP transport.

---

## 🛠 Tech Stack
- **Backend:** NestJS, TypeScript, RxJS
- **AI:** Google Gemini API (function declarations)
- **Database:** PostgreSQL with TypeORM
- **Automation:** n8n
- **Architecture:** Microservices (Gateway + Workflow Service) with TCP transport

---

## 📂 Project Structure
```
/gateway        → API gateway (receives requests, forwards to AI)
/workflow       → Microservice handling todo logic (create, read, update, delete)
```
- **Gateway:** Receives API requests → sends to Gemini → Gemini decides which function to call → creates event.
- **Workflow Service:** Listens for events in `/workflow/todo/` and processes them.

---

## ⚙️ Setup
1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Create a `.env` file** with:
   ```env
   GEMINI_KEY=your_google_gemini_api_key
   DATABASE_URL=your_postgresql_connection_url
   ```
3. **Run the services**
   - Start the workflow service:
     ```bash
     nest start workflow
     ```
   - In another terminal, start the gateway (default port **4050**):
     ```bash
     nest start gateway
     ```

---

## 📡 How It Works
1. User sends a request (e.g., via Telegram bot).
2. Gateway passes the request to Gemini AI.
3. Gemini decides which **function declaration** to trigger.
4. The triggered method creates an **event**.
5. Workflow microservice listens for that event and updates the database.
6. User gets an AI-generated response confirming the action.

---

## 📌 Example Usage
- **Create a task:**
  > "Add a todo to buy milk tomorrow"
- **List my todos:**
  > "What tasks do I have left?"
- **Mark as done:**
  > "I finished buying milk"
- **Delete a task:**
  > "Remove 'buy milk' from my list"

---

## 🛡 License
MIT License
