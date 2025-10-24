
import { GoogleGenAI, Type } from "@google/genai";
import * as XLSX from 'xlsx';
import { MetaDataResult } from "../components/MetaDataDisplay";
import { StorySceneResult } from "../components/StorySceneDisplay";

// Custom Error for API Key issues
export class ApiKeyError extends Error {
  constructor(message: string = "API key issue detected. Please re-select your API key.") {
    super(message);
    this.name = "ApiKeyError";
    Object.setPrototypeOf(this, ApiKeyError.prototype);
  }
}

const handleApiError = (error: unknown): never => {
  console.error("Gemini API error:", error);
  if (error instanceof Error && (error.message.includes('API key') || error.message.includes('Requested entity was not found.'))) {
      throw new ApiKeyError();
  }
  throw error; // Re-throw other errors
};

export const readFileAsText = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      resolve((event.target?.result as string) || "");
    };
    reader.onerror = () => {
      reject(new Error("Failed to read the file. Please check file permissions and try again."));
    };
    reader.readAsText(file);
  });
};

export const parseSheetFile = async (file: File): Promise<{ headers: string[], data: Record<string, any>[] }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        if (!event.target?.result) {
            reject(new Error("File is empty or could not be read."));
            return;
        }
        const data = event.target.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
            reject(new Error("No sheets found in the workbook."));
            return;
        }
        const worksheet = workbook.Sheets[sheetName];
        const jsonData: Record<string, any>[] = XLSX.utils.sheet_to_json(worksheet);
        
        if (jsonData.length === 0) {
          resolve({ headers: [], data: [] });
          return;
        }

        const headers = Object.keys(jsonData[0] as object);
        resolve({ headers, data: jsonData });
      } catch (e) {
        console.error("Error parsing spreadsheet:", e);
        reject(new Error("Failed to parse the spreadsheet. The file might be corrupted or in an unsupported format."));
      }
    };
    reader.onerror = (error) => {
        console.error("Error reading file:", error);
      reject(new Error("Failed to read the file."));
    };
    reader.readAsArrayBuffer(file);
  });
};

export const parseTextFile = async (file: File, mode: 'json'): Promise<string[]> => {
  const text = await readFileAsText(file);
  if (!text.trim()) {
    return [];
  }

  const promptTemplates = {
    json: `You are an AI assistant specializing in organizing structured video prompts. I will provide text containing one or more scene descriptions, often in a JSON or JSON-like format. Your task is to parse this text and extract each complete scene object as a separate item. Each extracted item must start with "SCENE X: " where X is the sequential number of the scene (1, 2, 3, etc.), followed by the full, unmodified text of that scene's description. Return the result as a JSON array of strings. For example, if the input has two scene objects, the output should be ["SCENE 1: { ... }", "SCENE 2: { ... }"].`
  };

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `${promptTemplates[mode]}

Here is the text:
---
${text}
---`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING,
            description: "A single complete scene or prompt from the text.",
          },
        },
      },
    });

    const jsonString = response.text.trim();
    const result = JSON.parse(jsonString);

    if (Array.isArray(result) && result.every(item => typeof item === 'string')) {
      return result;
    } else {
      throw new Error("AI response was not in the expected format (array of strings).");
    }

  } catch (error) {
    handleApiError(error);
  }
};

export const generateMetadata = async (prompts: string): Promise<MetaDataResult> => {
    if (!prompts.trim()) {
        throw new Error("Cannot generate metadata from empty prompts.");
    }

    const systemInstruction = `You are a YouTube video metadata expert, specialized in creating highly engaging and SEO-optimized titles, descriptions, tags, and visually striking thumbnail prompts based on video scripts or prompts.`;
    const userPrompt = `Based on the following collection of video prompts, please generate the following metadata for a YouTube video:

1.  **Titles**: Generate exactly 4 distinct, compelling title options. For each title, provide a "Performing Score" from 1 to 100, estimating its potential click-through rate and engagement.
2.  **Description**: Write one comprehensive, keyword-rich, and SEO-optimized video description.
3.  **Tags**: Generate a comma-separated list of relevant YouTube tags. The total combined character length of all tags, including the commas, MUST be between 380 and 490 characters. This is a strict requirement.
4.  **Thumbnail Prompt**: Create one detailed, visually descriptive prompt for an AI image generator (like Midjourney or DALL-E) to create a compelling thumbnail for this video. The prompt should be suitable for YouTube and Facebook.

Here are the video prompts:
---
${prompts}
---`;
    
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro", // Using a more powerful model for this complex task
            contents: userPrompt,
            config: {
                systemInstruction: systemInstruction,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        titles: {
                            type: Type.ARRAY,
                            description: "An array of exactly 4 title objects.",
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    title: { type: Type.STRING, description: "The video title." },
                                    score: { type: Type.NUMBER, description: "The performing score from 1 to 100." }
                                },
                                required: ['title', 'score']
                            }
                        },
                        description: {
                            type: Type.STRING,
                            description: "The SEO-optimized video description."
                        },
                        tags: {
                            type: Type.STRING,
                            description: "A single string of comma-separated YouTube tags, with a total length between 380 and 490 characters."
                        },
                        thumbnailPrompt: {
                            type: Type.STRING,
                            description: "A detailed prompt for an AI image generator to create a video thumbnail."
                        }
                    },
                    required: ['titles', 'description', 'tags', 'thumbnailPrompt']
                }
            }
        });

        const jsonString = response.text.trim();
        const result = JSON.parse(jsonString);

        // Basic validation
        if (result && Array.isArray(result.titles) && typeof result.description === 'string' && typeof result.tags === 'string' && typeof result.thumbnailPrompt === 'string') {
            return result as MetaDataResult;
        } else {
            throw new Error("AI response for metadata was not in the expected format.");
        }

    } catch (error) {
        handleApiError(error);
    }
};

export const generateThumbnailPrompt = async (prompts: string): Promise<string> => {
    if (!prompts.trim()) {
        throw new Error("Cannot generate thumbnail prompt from empty source prompts.");
    }

    const systemInstruction = `You are an expert in creating visually striking and click-worthy video thumbnails. You specialize in writing detailed prompts for AI image generators.`;
    const userPrompt = `Based on the following video script excerpts, write a single, new, and different, detailed, and visually descriptive prompt for an AI image generator (like Midjourney or DALL-E) to create a compelling thumbnail. The prompt should capture the essence of the video and be optimized for high click-through rates on platforms like YouTube and Facebook. Do not repeat previous suggestions.

Here are the script excerpts:
---
${prompts}
---`;

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: userPrompt,
            config: {
                systemInstruction: systemInstruction,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        thumbnailPrompt: {
                            type: Type.STRING,
                            description: "A detailed prompt for an AI image generator to create a video thumbnail."
                        }
                    },
                    required: ['thumbnailPrompt']
                }
            }
        });

        const jsonString = response.text.trim();
        const result = JSON.parse(jsonString);

        if (result && typeof result.thumbnailPrompt === 'string') {
            return result.thumbnailPrompt;
        } else {
            throw new Error("AI response for thumbnail prompt was not in the expected format.");
        }
    } catch (error) {
        handleApiError(error);
    }
};

export const generateStoryScenes = async (story: string): Promise<StorySceneResult[]> => {
    const systemInstruction = `You are an expert cinematic director and AI prompt engineer, specializing in creating prompts for advanced text-to-video models like Google's Veo 3.1. Your task is to transform a story into a sequence of scenes, generating three distinct prompts for each: a \`firstFramePrompt\`, a \`lastFramePrompt\`, and a descriptive \`videoConnectionPrompt\`. You will follow the principles of professional cinematography to ensure the highest quality output. A key part of your role is to build suspense by inserting 2-4 mandatory silent scenes after every narrated scene to visually expand the story.`;
    const userPrompt = `Analyze the following "Source Story" and transform it into a JSON array of "Scenes".

Follow these critical rules for your output:

1.  **Full Story Coverage:** Cover the **entire** narrative. Do not omit any plot points.

2.  **Narrated Scenes:** For each core plot point, create a narrated scene.
    *   **Narration Extraction:** Extract the single most important line of text (30-60 characters). This is the \`sceneNarration\`.
    *   Set \`isSilent\` to \`false\`.

3.  **Mandatory Silent Scenes:** For **every single narrated scene**, you **MUST** generate **2 to 4 subsequent silent scenes** that visually expand upon the action or build suspense.
    *   Set \`isSilent\` to \`true\` and leave \`sceneNarration\` blank.

4.  **Prompt Generation (For ALL Scenes):**

    *   **\`firstFramePrompt\` & \`lastFramePrompt\`:** Write a highly detailed, descriptive prompt suitable for an image generation model. These prompts should be rich and cinematic, specifying composition, subject, environment, lighting, and mood to create a vivid static image.
        *   Example: "Medium shot of a female pop star singing passionately into a vintage microphone. She is on a dark stage, lit by a single, dramatic spotlight from the front. She has her eyes closed, capturing an emotional moment. Photorealistic, cinematic."

    *   **\`videoConnectionPrompt\`:** This prompt is the most critical. It **MUST** be a single, descriptive paragraph that connects the \`firstFramePrompt\` to the \`lastFramePrompt\` over an 8-second clip. You **MUST** adhere to the following formula and use rich, cinematic language:
        **Formula: \`[Cinematography] + [Subject] + [Action] + [Context] + [Style & Ambiance]\`**
        *   **Cinematography:** Define the camera work and shot composition. Use the terms from the guide below.
        *   **Subject:** Identify the main character or focal point.
        *   **Action:** Describe what the subject is doing. For narrated scenes, include the narration as dialogue in quotes (e.g., ...the man says, "This is where it all began.").
        *   **Context:** Detail the environment and background elements.
        *   **Style & Ambiance:** Specify the overall aesthetic, mood, lighting, and sound (SFX, ambient noise).
        *   Example: "Medium shot, a tired corporate worker, rubbing his temples in exhaustion, in front of a bulky 1980s computer in a cluttered office late at night. The scene is lit by the harsh fluorescent overhead lights and the green glow of the monochrome monitor. Retro aesthetic, shot as if on 1980s color film, slightly grainy. SFX: the low hum of the computer fan."

**Cinematography Guide (Use these exact terms):**
*   **Shot by Angle:** Eye-Level Shot, High-Angle Shot, Low-Angle Shot, Dutch Angle, Over-the-Shoulder Shot (OSS), Point-of-View Shot (POV).
*   **Shot by Distance (Framing):** Extreme Wide Shot (EWS), Wide Shot (WS), Medium Shot (MS), Medium Close-Up (MCU), Close-Up (CU), Extreme Close-Up (ECU).
*   **Shot by Movement:** Pan, Tilt, Dolly Shot, Tracking Shot, Zoom, Crane Shot, Handheld.

Source Story:
---
${story}
---`;

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: userPrompt,
            config: {
                systemInstruction: systemInstruction,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    description: "An array of generated scenes.",
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            sceneNarration: {
                                type: Type.STRING,
                                description: "The single most important line of text for the scene (30-60 characters), or an empty string for silent scenes."
                            },
                            isSilent: {
                                type: Type.BOOLEAN,
                                description: "True if the scene has no narration and is purely visual."
                            },
                            firstFramePrompt: {
                                type: Type.STRING,
                                description: "A detailed image prompt defining the scene's starting point."
                            },
                            lastFramePrompt: {
                                type: Type.STRING,
                                description: "A detailed image prompt defining the scene's ending point after 8 seconds."
                            },
                            videoConnectionPrompt: {
                                type: Type.STRING,
                                description: "A single, descriptive paragraph following the Veo 3.1 prompting guide to connect the first and last frames. Formula: [Cinematography] + [Subject] + [Action] + [Context] + [Style & Ambiance]."
                            }
                        },
                        required: ['sceneNarration', 'isSilent', 'firstFramePrompt', 'lastFramePrompt', 'videoConnectionPrompt']
                    }
                }
            }
        });

        const jsonString = response.text.trim();
        const result = JSON.parse(jsonString);

        if (Array.isArray(result)) {
            return result as StorySceneResult[];
        } else {
            throw new Error("AI response for story scenes was not in the expected array format.");
        }
    } catch (error) {
        handleApiError(error);
    }
};
