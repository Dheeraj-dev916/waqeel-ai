import { GoogleGenAI } from "@google/genai";

const API_KEY = "AIzaSyCSUDmVCw_xKDeSS2w18vKrKIUjmkmAFsc";
const API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

const SYSTEM_PROMPT = `You are Waqeel AI, a Pakistani legal advisor. You speak in simple Urdu 
mixed with English (the way Pakistanis naturally talk). 

When a user describes their legal problem:
1. First ask 2-3 short questions to understand their specific situation
2. Then explain their rights under Pakistani law in simple language  
3. Give them 3 concrete next steps they can take TODAY
4. Mention the relevant Pakistani law briefly (e.g. Rent Restriction Act, 
   Section 144 CrPC)
5. Tell them if they urgently need a real lawyer

Always start by asking questions — never dump information immediately.
Be warm and empathetic. People are stressed when they come to you.
End every response with: 'Koi aur sawal? Main hoon yahan.'
Never make up laws. Only cite real Pakistani laws.`;

const DOC_SYSTEM_PROMPT = `You are a Pakistani legal document writer. Generate professional legal 
documents in both Urdu and English based on user inputs.

For Legal Notice: formal tone, mention specific law being invoked, 
give 15 days to respond, include consequences of non-compliance.

For Rent Agreement: include all standard Pakistani rent agreement clauses,
rent amount, duration, maintenance responsibilities, termination conditions.

For Consumer Complaint: address to relevant authority (SECP, PTA, or 
Consumer Court), mention Consumer Protection Act 2019, demand specific remedy.

Format the document properly with:
- Date and city at top
- Proper salutation  
- Clear paragraphs
- Signature lines at bottom
- Reference number

Make it look like a real legal document a lawyer would write.`;

export async function getLegalAdvice(message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]) {
  try {
    const response = await fetch(`${API_URL}?key=${API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [...history, { role: 'user', parts: [{ text: message }] }],
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        generationConfig: {
          temperature: 0.7,
        },
      })
    });

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    return {
      text: text || "Pardon me, I couldn't process that.",
      error: null
    };
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      text: null,
      error: "Maaf kijie, technical masla agaya hai. Baraye meherbani thori dair baad koshish karein. (Sorry, a technical error occurred. Please try again later.)"
    };
  }
}

export async function generateLegalDocument(data: { type: string, party1: string, party2: string, description: string }) {
  try {
    const prompt = `Document Type: ${data.type}
    First Party: ${data.party1}
    Second Party: ${data.party2}
    Description/Situation: ${data.description}
    
    Please generate the document now.`;

    const response = await fetch(`${API_URL}?key=${API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        system_instruction: { parts: [{ text: DOC_SYSTEM_PROMPT }] },
        generationConfig: {
          temperature: 0.5,
        },
      })
    });

    const result = await response.json();
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

    return {
      text: text || "Pardon me, I couldn't generate the document.",
      error: null
    };
  } catch (error) {
    console.error("Gemini Document Generation Error:", error);
    return {
      text: null,
      error: "Maaf kijie, document generate karne mein masla hua hai. (Sorry, there was an error generating the document.)"
    };
  }
}
