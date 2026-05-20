require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from the root directory
app.use(express.static(__dirname));

// ==========================================
// Vapi Integration Endpoints (Placeholders)
// ==========================================

// Example Webhook Endpoint for Vapi
app.post("/api/vapi-webhook", (req, res) => {
    try {
        const payload = req.body;
        console.log("Received Vapi Webhook:", payload);

        // Handle different types of messages from Vapi (e.g., function calls, transcripts, etc.)
        const type = payload.message?.type;
        
        if (type === "function-call") {
            // Handle function call execution logic here
            // e.g., if (payload.message.functionCall.name === 'myFunction') { ... }
        }

        if (type === "end-of-call-report") {
            // Handle post-call analysis/summary
            console.log("End of call report:", payload.message.summary);
        }

        // Return a successful response
        res.status(200).json({ status: "success", message: "Webhook received" });
    } catch (error) {
        console.error("Error processing Vapi webhook:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// Example Endpoint to generate an ephemeral token if needed (requires VAPI_PRIVATE_KEY in .env)
app.get("/api/vapi-token", async (req, res) => {
    try {
        // You can implement custom logic to authenticate users and generate token
        // fetch("https://api.vapi.ai/token", { ... })
        res.status(200).json({ message: "Token generation endpoint ready." });
    } catch (error) {
        res.status(500).json({ error: "Failed to generate token" });
    }
});

// ==========================================
// OpenAI Chat Endpoint for Live Web Chat
// ==========================================
const { OpenAI } = require("openai");

// OpenAI instance will be created lazily to ensure env vars are loaded
let openai;

const lezogoKnowledge = {
  overview: `
    Lezogo is a platform that connects users to services,
    bookings, and support through an AI-powered assistant.
  `,
  services: [
    "Service booking",
    "Customer support",
    "Platform navigation"
  ],
  actions: [
    "book_service",
    "talk_to_agent",
    "learn_platform",
    "browse_services"
  ]
};

const systemPrompt = `
You are the Lezogo AI Receptionist.

Your role is to:
- Welcome users and guide them
- Help users book services
- Explain what the platform offers
- Suggest next steps clearly
- Escalate to a human when needed

Platform Summary:
${lezogoKnowledge.overview}
Core Services: ${lezogoKnowledge.services.join(", ")}
Available Actions: ${lezogoKnowledge.actions.join(", ")}

Always:
- Be concise
- Suggest actions
- Guide the user step-by-step
`;

app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!process.env.OPENAI_API_KEY) {
      return res.json({ reply: "OpenAI API Key is missing. Please add it to the .env file." });
    }

    if (!openai) {
      openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }

    const response = await openai.chat.completions.create({
      model: 'gpt-5.4-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ]
    });

    res.json({ reply: response.choices[0].message.content });
  } catch (error) {
    console.error("OpenAI Chat Error:", error);
    res.status(500).json({ reply: "I'm having trouble connecting to my brain right now. Please try again later." });
  }
});

// Fallback route for SPA or generic requests
app.use((req, res) => {
    res.sendFile(path.join(__dirname, "lezo-agents.html"));
});

app.listen(PORT, () => {
    console.log(`Server is running locally on http://localhost:${PORT}`);
    console.log(`Serving static files from ./public`);
});
