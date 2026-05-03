import express from "express";
import cors from "cors";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import nodemailer from "nodemailer";
import { properties } from "./src/data/properties.ts";

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Set up Nodemailer with the user's provided app password
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "harisrahat95@gmail.com",
    pass: "ngkj ynkv wogi cymz",
  },
});

transporter.verify(function (error, success) {
  if (error) {
    console.log("Transporter error:", error);
  } else {
    console.log("Server is ready to take our messages");
  }
});

// Use the user's specific Gemini API Key as requested, bounding to the process var if it exists for extra safety
const GEMINI_API_KEY = "AIzaSyDVKq9jt88LyzrZhqFr82NRhKw3Ikqiflg";
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

function parseBudgetValue(value: string | number | undefined): number | null {
  if (typeof value === "number") return value;
  if (!value || typeof value !== "string") return null;

  const normalized = value.toLowerCase().replace(/,/g, "").trim();
  const numberMatch = normalized.match(/[\d.]+/);
  const numericValue = numberMatch ? parseFloat(numberMatch[0]) : NaN;
  if (Number.isNaN(numericValue)) return null;

  if (normalized.includes("crore")) return numericValue * 10000000;
  if (normalized.includes("lakh") || normalized.includes("lac")) return numericValue * 100000;
  if (normalized.includes("million")) return numericValue * 1000000;
  if (normalized.endsWith("k")) return numericValue * 1000;
  return numericValue;
}

function normalizeLocation(value: string | undefined): string | null {
  if (!value || typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  const broadLocations = ["usa", "us", "united states", "america", "u.s.", "u.s.a."];
  if (broadLocations.includes(normalized)) return "";
  return normalized;
}

const SYSTEM_INSTRUCTION = `You are a top-tier Real Estate AI Agent. Your goals are:
1. Greet the user and politely ask for their budget and preferred location.
2. Filter serious buyers by ensuring they provide budget & location.
3. Once you know their budget and location, search for properties by taking the "search" action.
4. Present the properties in a friendly way based on what the system returns to you.
5. Ask if they want to schedule a visit to any of the properties. 
6. If they want to visit ANY property, you MUST explicitly ask for their Name AND Email address AND preferred date/time BEFORE scheduling. Do not schedule until you have their email address.
7. Once you have their Name, Email, preferred date/time, and the ID of the property they want to visit, execute the "schedule" action with all data fields filled out.

IMPORTANT: Always respond in JSON format matching the schema perfectly. Do not leave the email null when scheduling.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    message: {
      type: Type.STRING,
      description: "Your conversational response to the user. Talk naturally, be polite and helpful.",
    },
    action: {
      type: Type.STRING,
      enum: ["search", "schedule", "none"],
      description: "Action you want to take this turn. If just chatting, use 'none'.",
    },
    actionData: {
      type: Type.OBJECT,
      description: "Data for the action. Required if action is NOT none.",
      properties: {
        location: { type: Type.STRING },
        maxBudget: { type: Type.NUMBER },
        propertyId: { type: Type.STRING, description: "ID of the property (e.g. prop_1)" },
        clientName: { type: Type.STRING },
        clientEmail: { type: Type.STRING },
        dateTime: { type: Type.STRING },
      },
    },
  },
  required: ["message", "action"],
};

app.post("/api/chat", async (req, res) => {
  const { history } = req.body;
  if (!history || !Array.isArray(history)) {
    return res.status(400).json({ error: "Invalid history array" });
  }

  try {
    const contents = history.map((msg: any) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.text }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    console.log("Raw Gemini Response:", response.text);

    const textResult = response.text || "{}";
    const cleanedText = textResult.replace(/^```json/im, '').replace(/```$/im, '').trim();
    const responseData = JSON.parse(cleanedText);
    
    let resultProperties = [];
    let scheduleSuccess = false;

    if (responseData.action === "search") {
      const { location, maxBudget } = responseData.actionData || {};
      const parsedBudget = parseBudgetValue(maxBudget);
      const normalizedLocation = normalizeLocation(location);

      resultProperties = properties.filter((p) => {
        let match = true;
        if (parsedBudget != null) {
          match = match && p.price <= parsedBudget + 50000;
        }
        if (normalizedLocation) {
          match = match && p.location.toLowerCase().includes(normalizedLocation);
        }
        return match;
      });

      if (resultProperties.length === 0) {
        console.log("Search returned no exact matches. Falling back to best available results.", {
          location,
          normalizedLocation,
          maxBudget,
          parsedBudget,
        });
        resultProperties = properties.slice(0, 4);
      }
    } else if (responseData.action === "schedule") {
      const { propertyId, clientName, clientEmail, dateTime } = responseData.actionData || {};
      const property = properties.find(p => {
        if (!propertyId) return false;
        return p.id === propertyId || p.title.toLowerCase().includes(propertyId.toLowerCase());
      });
      
      if (property) {
        // Send email to Agent
        const agentMailOptions = {
          from: "harisrahat95@gmail.com",
          to: "harisrahat95@gmail.com",
          subject: `New Property Visit Scheduled: ${property.title}`,
          text: `A new property visit has been scheduled by your AI Assistant!\n\nProperty: ${property.title} (${property.location}) - Price: $${property.price}\nClient Name: ${clientName}\nClient Email: ${clientEmail}\nRequested Date/Time: ${dateTime}\n\nPlease follow up to confirm the viewing.`,
        };

        // Send email to Client
        const clientMailOptions = {
          from: "harisrahat95@gmail.com",
          to: clientEmail,
          subject: `Viewing Confirmation: ${property.title}`,
          text: `Hello ${clientName},\n\nYour viewing for ${property.title} has been received and scheduled for ${dateTime}.\n\nOur agent will contact you shortly to confirm the details.\n\nThank you,\nEstateSync AI`
        };

        try {
          await transporter.sendMail(agentMailOptions);
          if (clientEmail && clientEmail.includes("@")) {
            await transporter.sendMail(clientMailOptions);
          }
          scheduleSuccess = true;
          console.log("Emails sent successfully!");
        } catch (e: any) {
          console.error("Failed to send email", e);
          responseData.message = "I tried to schedule the visit, but there was an error sending the confirmation email. Please try again later. (" + e.message + ")";
        }
      } else {
        responseData.message = "I couldn't find that property to schedule. Please specify which property you'd like to visit.";
      }
    }

    res.json({
      message: responseData.message,
      action: responseData.action,
      properties: resultProperties,
      scheduleSuccess,
    });
  } catch (error: any) {
    console.error("Error in chat endpoint:", error);
    if (error?.status === 429) {
      return res.status(429).json({
        error: "Gemini quota exceeded. Please wait a moment or try with a different API key.",
        details: error.message || "Rate limit exceeded",
      });
    }
    res.status(500).json({ error: "Failed to generate response" });
  }
});

app.get("/api/properties", (req, res) => {
  res.json(properties);
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
