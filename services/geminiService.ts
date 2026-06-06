
import { GoogleGenAI, Modality } from "@google/genai";
import { getSystemInstruction } from "../constants";

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Robustly extracts English and Regional explanations from a combined Markdown response.
 */
const parseDualResponse = (text: string): { english: string, regional: string } => {
  // Regex to find sections regardless of exact header level or extra text
  const englishMatch = text.match(/(?:English|Standard)\s*Explanation:?\s*([\s\S]*?)(?=Regional|##|$)/i);
  const regionalMatch = text.match(/Regional\s*Explanation:?\s*([\s\S]*?)(?=$)/i);

  let english = englishMatch ? englishMatch[1].trim() : "";
  let regional = regionalMatch ? regionalMatch[1].trim() : "";

  // Fallback: If parsing fails, try to split by some delimiter or just use the whole text
  if (!english && !regional) {
    const fallbackParts = text.split(/#{1,3}/);
    if (fallbackParts.length >= 3) {
      english = fallbackParts[1].trim();
      regional = fallbackParts[2].trim();
    } else {
      regional = text;
      english = "Explanation provided in regional language.";
    }
  }

  return { english, regional };
};

export const getTechExplanation = async (term: string, profileId: string): Promise<{ english: string, regional: string }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Explain the technology term "${term}" deeply and comprehensively. Include analogies and real-world examples.`,
      config: {
        systemInstruction: getSystemInstruction(profileId),
        temperature: 0.7,
      },
    });

    return parseDualResponse(response.text || "");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Mentor is temporarily offline. Please try again.");
  }
};

export const analyzeImage = async (base64Image: string, profileId: string): Promise<{ english: string, regional: string }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
        { text: "Identify the main tech concept in this image and explain it comprehensively in both English and the regional style." }
      ],
      config: { systemInstruction: getSystemInstruction(profileId) },
    });
    return parseDualResponse(response.text || "");
  } catch (error) {
    throw new Error("Image analysis failed.");
  }
};

/**
 * Generates speech for the full topic.
 * Increased limit to 3000 chars to cover full explanations.
 */
export const generateSpeech = async (text: string, retries = 2): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });
  
  // Clean text: Remove markdown formatting to ensure natural narration
  const sanitizedText = text
    .replace(/[#*`_~]/g, '')
    .replace(/\[.*?\]\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3000); // Increased from 500 to 3000 for "Full Explanation"

  for (let i = 0; i <= retries; i++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Speak this explanation clearly and naturally: ${sanitizedText}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
        },
      });
      const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (data) return data;
    } catch (e: any) {
      console.warn(`TTS Attempt ${i} failed:`, e.message);
      if (i === retries) throw e;
      await sleep(1000 * Math.pow(2, i));
    }
  }
  return "";
};

/**
 * Adds a WAV header to raw PCM data so it can be played/downloaded as a standard file.
 */
export function addWavHeader(pcmBase64: string, sampleRate: number = 24000): string {
  const pcmData = decodeBase64(pcmBase64);
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * bitsPerSample / 8;
  const blockAlign = numChannels * bitsPerSample / 8;
  const dataSize = pcmData.length;
  const chunkSize = 36 + dataSize;

  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, chunkSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size
  view.setUint16(20, 1, true); // AudioFormat (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const blob = new Blob([header, pcmData], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(data: Uint8Array, ctx: AudioContext): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < dataInt16.length; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
}
