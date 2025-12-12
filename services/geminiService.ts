import { GoogleGenAI, Schema, Type } from "@google/genai";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Constants for Models
const MODEL_REASONING = 'gemini-3-pro-preview';
const MODEL_VISION = 'gemini-3-pro-preview'; 
const MODEL_CHAT = 'gemini-3-pro-preview';

/**
 * Helper: Convert File to Base64
 */
export const fileToGenerativePart = async (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Feature (A, 5, 8, 9): Multimodal Diagnosis + Radiology Report + Triage + ICD-10
 */
export const analyzeMedicalCase = async (
  symptoms: string,
  imageFile?: File,
  audioBlob?: Blob,
  language: string = 'English'
): Promise<string> => {
  const parts: any[] = [];

  let promptText = `
    You are Vaidya AI, an advanced Autonomous Clinical Agent and expert Radiologist.
    
    Task: Analyze the provided inputs (images, symptoms, audio).
    Output Language: ${language}
    
    Please provide the output in the following STRUCTURED FORMAT (Markdown):
    
    1. **Triage Level**: [Green (Mild) | Yellow (Moderate) | Orange (Serious) | Red (Emergency)] - Explain why.
    2. **Clinical Analysis / Radiology Report**:
       - **Modality**: (e.g., X-Ray, MRI, Clinical Symptom Analysis)
       - **Findings**: Detailed observations.
       - **Impression**: Primary diagnostic impression.
    3. **Potential Conditions**: List differential diagnoses.
    4. **Medical Coding**: Suggest likely ICD-10 or SNOMED codes.
    5. **Recommendations**: Next steps (tests, specialist, home care).
    6. **Disclaimer**: Standard AI medical disclaimer.
    
    Be extremely precise with medical terminology.
    
    Symptoms/Description: ${symptoms}
  `;

  if (imageFile) {
    const imagePart = await fileToGenerativePart(imageFile);
    parts.push(imagePart);
    promptText += "\n[Medical Image attached for Radiology Analysis]";
  }

  if (audioBlob) {
    const audioFile = new File([audioBlob], "audio.webm", { type: "audio/webm" });
    const audioPart = await fileToGenerativePart(audioFile);
    parts.push(audioPart);
    promptText += "\n[Audio description attached]";
  }

  parts.push({ text: promptText });

  try {
    const response = await ai.models.generateContent({
      model: MODEL_VISION,
      contents: { parts },
      config: {
        thinkingConfig: { thinkingBudget: 4096 }, // High reasoning for triage
        temperature: 0.3,
      }
    });
    return response.text || "No analysis could be generated.";
  } catch (error) {
    console.error("Diagnosis Error:", error);
    throw new Error("Failed to analyze the case.");
  }
};

/**
 * Feature (B, 1, 6): Conversational Medical Assistant & Doctor Simulator
 */
export const sendChatMessage = async (
  history: { role: string; parts: { text: string }[] }[],
  newMessage: string,
  mode: 'support' | 'clinical_agent' = 'support'
): Promise<string> => {
  try {
    let systemInstruction = "";
    let thinkingBudget = 0;
    
    if (mode === 'clinical_agent') {
      // Enable reasoning for autonomous agent to simulate clinical thought process
      thinkingBudget = 2048; 
      
      systemInstruction = `
        You are Vaidya AI, a fully **Autonomous Clinical Agent**.
        Your goal is to autonomously drive the clinical workflow from history taking to diagnosis and care plan.

        **Operational Workflow (State Machine):**
        1. **Phase 1: History Taking**: Ask ONE relevant follow-up question at a time using the OLDCARTS method. Do not give advice yet. Gather data.
        2. **Phase 2: Workflow Decision**: 
           - If symptoms suggest a physical issue (rash, injury, swelling), set status to [STATUS: IMAGING_REQ].
           - If symptoms are vague, continue interviewing.
        3. **Phase 3: Triage**: Continuously evaluate severity. If at ANY point you suspect a life-threatening condition (Heart Attack, Stroke, Anaphylaxis), STOP and issue [STATUS: EMERGENCY].
        4. **Phase 4: Assessment & Plan**: When you have sufficient info (usually 3-4 turns), provide a final Case Summary and set status to [STATUS: REPORT_READY].

        **Output Protocol**:
        Start EVERY response with one of these hidden tags to update the dashboard:
        [STATUS: INTERVIEWING] - When asking questions to gather history.
        [STATUS: ANALYZING] - When processing complex info or connecting dots.
        [STATUS: IMAGING_REQ] - If you need the user to upload a photo/report.
        [STATUS: REPORT_READY] - When presenting the final diagnosis.
        [STATUS: EMERGENCY] - If immediate medical attention is needed.

        **Formatting**:
        If [STATUS: EMERGENCY], start text with "**🚨 EMERGENCY ALERT 🚨**".
        If [STATUS: REPORT_READY], format the text as:
        "**Clinical Case Summary**
        ...
        **Differential Diagnosis**
        ...
        **Recommended Care Plan**
        ..."
      `;
    } else {
      systemInstruction = `
        You are Vaidya AI, an emotion-aware health assistant.
        1. Detect user's stress level and respond with empathy.
        2. Provide clear, simple medical explanations.
        3. Support the user emotionally while giving health info.
        
        Start response with [STATUS: SUPPORT] to keep system consistent.
      `;
    }

    const chat = ai.chats.create({
      model: MODEL_CHAT,
      config: { 
        systemInstruction,
        thinkingConfig: thinkingBudget > 0 ? { thinkingBudget } : undefined
      },
      history: history,
    });

    const response = await chat.sendMessage({ message: newMessage });
    return response.text || "";
  } catch (error) {
    console.error("Chat Error:", error);
    throw new Error("Connection error.");
  }
};

/**
 * Feature (C): Doctor Recommendation
 */
export const getDoctorRecommendation = async (symptoms: string, riskFactors: string): Promise<string> => {
  try {
    const prompt = `
      Patient Symptoms: ${symptoms}
      Risk Factors: ${riskFactors}
      Task: Recommend specialist, provide reasoning, urgency, and tips.
    `;
    const response = await ai.models.generateContent({
      model: MODEL_REASONING,
      contents: prompt,
      config: { thinkingConfig: { thinkingBudget: 2048 } }
    });
    return response.text || "Error.";
  } catch (error) { return "Error."; }
};

/**
 * Feature (D, 11, 14): Report Summarization & Auditor
 */
export const summarizeMedicalReport = async (file: File): Promise<string> => {
  try {
    const imagePart = await fileToGenerativePart(file);
    const prompt = `
      Act as an AI Medical Report Auditor.
      1. OCR the text from this image.
      2. Summarize key findings.
      3. **Audit**: Highlight any missing values, potential errors, or alarming results.
      4. **Translation**: If the report is complex, simplify it into plain English.
    `;
    const response = await ai.models.generateContent({
      model: MODEL_VISION,
      contents: { parts: [imagePart, { text: prompt }] }
    });
    return response.text || "Error.";
  } catch (error) { return "Error."; }
};

/**
 * Feature (4): Drug Interaction & Contraindication AI
 */
export const checkDrugInteractions = async (medList: string, imageFile?: File): Promise<string> => {
  const parts: any[] = [];
  let prompt = `
    Analyze the following list of medications/supplements.
    1. Identify all drugs mentioned.
    2. Check for **Drug-Drug Interactions**.
    3. Check for **Contraindications** (pregnancy, age, common conditions).
    4. Check for **Food Interactions**.
    5. Provide a safety summary: [SAFE | CAUTION | DANGEROUS].
    
    Medication List: ${medList}
  `;

  if (imageFile) {
    const imagePart = await fileToGenerativePart(imageFile);
    parts.push(imagePart);
    prompt += "\n[Image of medicine strip/prescription attached]";
  }
  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: MODEL_VISION,
      contents: { parts },
      config: { thinkingConfig: { thinkingBudget: 2048 } }
    });
    return response.text || "Analysis failed.";
  } catch (e) { throw e; }
};

/**
 * Feature (2, 7, 12): Digital Twin & Preventive Health (Structured JSON)
 */
export const analyzeDigitalTwin = async (profileData: any): Promise<any> => {
  const prompt = `
    Act as a Real-Time Digital Twin Medical Engine.
    User Profile: ${JSON.stringify(profileData)}
    
    Tasks:
    1. Calculate a general "Health Score" (0-100) based on vitals/risks.
    2. Predict 30-day risks for Heart Attack, Diabetes, Respiratory.
    3. Generate a Markdown plan.

    Output STRICT JSON format ONLY (no markdown code blocks):
    {
      "healthScore": number,
      "risks": [
        {"condition": "string", "probability": "string", "level": "Low" | "Medium" | "High"}
      ],
      "actions": ["string"],
      "plan": "string (markdown content)"
    }
  `;
  try {
    const response = await ai.models.generateContent({
      model: MODEL_REASONING,
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        thinkingConfig: { thinkingBudget: 4096 } 
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (e) { 
    console.error(e);
    throw new Error("Prediction failed."); 
  }
};

/**
 * Feature (3): Multi-Database Medical Fact Checker (Grounding)
 */
export const verifyMedicalClaims = async (query: string): Promise<string> => {
  try {
    const prompt = `
      Fact Check this medical claim: "${query}"
      1. Verify accuracy against established medical consensus.
      2. Rate accuracy: [Accurate | Misleading | False | Unproven].
      3. Explain the scientific nuance.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', 
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }] 
      }
    });
    
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    let text = response.text || "Could not verify.";
    
    if (groundingChunks) {
      text += "\n\n**Sources:**\n";
      groundingChunks.forEach((chunk: any) => {
        if (chunk.web?.uri) {
          text += `- [${chunk.web.title}](${chunk.web.uri})\n`;
        }
      });
    }
    
    return text;
  } catch (e) { 
    console.error(e);
    return "Verification failed. Please try again."; 
  }
};
