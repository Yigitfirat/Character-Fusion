import { Injectable } from '@angular/core';
import { GoogleGenAI } from '@google/genai';

type Gender = 'Male' | 'Female' | 'Unspecified';
type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

interface FineTuneDetails {
  hair: string;
  outfit: string;
  physique: string;
  face: string;
  eyes: string;
}

@Injectable({
  providedIn: 'root',
})
export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  private getGenderString(gender: Gender): string {
    if (gender === 'Unspecified') {
      return 'person';
    }
    return gender.toLowerCase();
  }

  private buildModificationString(details: FineTuneDetails): string {
    const modifications: string[] = [];
    if (details.hair) modifications.push(`Hair should be specifically: ${details.hair}.`);
    if (details.outfit) modifications.push(`Outfit should be specifically: ${details.outfit}.`);
    if (details.physique) modifications.push(`Physique should be specifically: ${details.physique}.`);
    if (details.face) modifications.push(`Facial features should be specifically: ${details.face}.`);
    if (details.eyes) modifications.push(`Eyes should be specifically: ${details.eyes}.`);
    
    return modifications.length > 0 ? ` Prioritize these specific modifications: ${modifications.join(' ')}` : '';
  }

  async combineCharacters(
    baseCharacterImage64: string,
    styleCharacterImage64: string,
    scenePrompt: string,
    baseCharacterGender: Gender,
    styleCharacterGender: Gender,
    aspectRatio: AspectRatio
  ): Promise<string> {
    const baseGender = this.getGenderString(baseCharacterGender);
    const styleGender = this.getGenderString(styleCharacterGender);
    
    const descriptionPrompt = `Analyze the two images provided. The first image is the "base character", a ${baseGender}. The second image is the "style character", a ${styleGender}. Create a single, detailed text prompt for an image generation AI. This prompt must describe a scene featuring **both** of these distinct characters together, based on their appearances in the images. **Do not merge or fuse them.** The scene should adhere to the following user request for their interaction or setting: "${scenePrompt}". The final prompt should vividly describe both characters, their appearances based on their respective images, their positions relative to each other, and the overall environment. The art style should be a cohesive blend, like a 3D blender animation.`;

    const baseImagePart = {
        inlineData: {
            mimeType: 'image/png',
            data: baseCharacterImage64,
        },
    };
    const styleImagePart = {
        inlineData: {
            mimeType: 'image/png',
            data: styleCharacterImage64,
        },
    };

    const descriptionResponse = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [
            { text: descriptionPrompt },
            baseImagePart,
            styleImagePart,
        ]},
    });
    
    const imageGenPrompt = descriptionResponse.text.trim();

    if (!imageGenPrompt) {
        throw new Error('Could not generate a description for the combined scene.');
    }

    const imageResponse = await this.ai.models.generateImages({
        model: 'imagen-3.0-generate-002',
        prompt: imageGenPrompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: aspectRatio,
        },
    });

    if (!imageResponse.generatedImages || imageResponse.generatedImages.length === 0) {
        throw new Error('Image generation for the scene failed.');
    }
    const base64ImageBytes = imageResponse.generatedImages[0].image.imageBytes;
    return `data:image/png;base64,${base64ImageBytes}`;
  }

  async remixCharacter(
    baseCharacterImage64: string,
    styleCharacterImage64: string,
    posePrompt: string,
    baseCharacterGender: Gender,
    styleCharacterGender: Gender,
    finalCharacterGender: Gender,
    fineTuneDetails: FineTuneDetails,
    aspectRatio: AspectRatio
  ): Promise<string> {
    const baseGender = this.getGenderString(baseCharacterGender);
    const styleGender = this.getGenderString(styleCharacterGender);
    const finalGender = this.getGenderString(finalCharacterGender);
    const modificationString = this.buildModificationString(fineTuneDetails);

    const descriptionPrompt = `Analyze the two images provided. The first is a "base character", a ${baseGender}. The second is a "style reference", a ${styleGender}. Create a detailed text description for a 3D blender-style image generation AI. The description should be of a new character, who is a ${finalGender}. This new character is a "remix" that keeps the core facial features, facial structure, and physique of the base character, but adopts the clothing, hair, and overall art style (color palette, textures) of the style reference. The character should be in the following pose or setting: "${posePrompt}".${modificationString} Do not describe the original characters, only the final remixed character. The description must be detailed and clear.`;

    const baseImagePart = {
        inlineData: {
            mimeType: 'image/png',
            data: baseCharacterImage64,
        },
    };
    const styleImagePart = {
        inlineData: {
            mimeType: 'image/png',
            data: styleCharacterImage64,
        },
    };

    const descriptionResponse = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [
            { text: descriptionPrompt },
            baseImagePart,
            styleImagePart,
        ]},
    });
    
    const imageGenPrompt = descriptionResponse.text.trim();

    if (!imageGenPrompt) {
        throw new Error('Could not generate a description for the remixed character.');
    }

    const imageResponse = await this.ai.models.generateImages({
        model: 'imagen-3.0-generate-002',
        prompt: imageGenPrompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: aspectRatio,
        },
    });

    if (!imageResponse.generatedImages || imageResponse.generatedImages.length === 0) {
        throw new Error('Remixed image generation failed.');
    }
    const base64ImageBytes = imageResponse.generatedImages[0].image.imageBytes;
    return `data:image/png;base64,${base64ImageBytes}`;
  }

  async remixCharacterVideo(
    baseCharacterImage64: string,
    styleCharacterImage64: string,
    actionPrompt: string,
    dialogue: string,
    baseCharacterGender: Gender,
    styleCharacterGender: Gender,
    finalCharacterGender: Gender,
    fineTuneDetails: FineTuneDetails
): Promise<string> {
    const baseGender = this.getGenderString(baseCharacterGender);
    const styleGender = this.getGenderString(styleCharacterGender);
    const finalGender = this.getGenderString(finalCharacterGender);
    const modificationString = this.buildModificationString(fineTuneDetails);

    const descriptionPrompt = `Analyze the two images provided. The first image is a base character to be animated, a ${baseGender}. The second image provides an art style reference, a ${styleGender}. Your task is to create a video prompt for a text-to-video generation model. The video should feature a new character, who is a ${finalGender}. This character is a "remix" that keeps the core facial features and physique of the base character, but adopts the clothing, hair, and overall art style (color palette, textures) of the style reference. The character should perform this action: "${actionPrompt}".${modificationString} ${dialogue ? `While doing the action, the character should appear to be saying: "${dialogue}".` : ''} The prompt should be concise, descriptive, and clearly instruct an AI to generate the described video.`;
    
    const baseImagePart = {
      inlineData: {
        mimeType: 'image/png',
        data: baseCharacterImage64,
      },
    };
    const styleImagePart = {
        inlineData: {
            mimeType: 'image/png',
            data: styleCharacterImage64,
        },
    };

    const descriptionResponse = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [
            { text: descriptionPrompt },
            baseImagePart,
            styleImagePart
        ]},
    });
    
    const videoGenPrompt = descriptionResponse.text.trim();

    if (!videoGenPrompt) {
        throw new Error('Could not generate a prompt for the video.');
    }

    let operation = await this.ai.models.generateVideos({
        model: 'veo-2.0-generate-001',
        prompt: videoGenPrompt,
        image: {
          imageBytes: baseCharacterImage64,
          mimeType: 'image/png',
        },
        config: {
          numberOfVideos: 1
        }
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await this.ai.operations.getVideosOperation({operation: operation});
    }
    
    if (operation.error) {
        throw new Error(`Video generation failed: ${operation.error.message}`);
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;

    if (!downloadLink) {
        throw new Error('Video generation succeeded but no download link was provided.');
    }
    
    const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    if (!videoResponse.ok) {
        throw new Error(`Failed to download video: ${videoResponse.statusText}`);
    }
    const videoBlob = await videoResponse.blob();
    
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            resolve(reader.result as string);
        };
        reader.onerror = reject;
        reader.readAsDataURL(videoBlob);
    });
  }
}
