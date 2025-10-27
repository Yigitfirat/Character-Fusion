import { Component, ChangeDetectionStrategy, signal, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GeminiService } from './services/gemini.service';

type Gender = 'Male' | 'Female' | 'Unspecified';
type GenerationType = 'image' | 'video';
type GenerationMode = 'remix' | 'combine';
type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule]
})
export class AppComponent {
  private geminiService = inject(GeminiService);
  private cdr = inject(ChangeDetectorRef);

  baseCharacterImage = signal<string | null>(null);
  styleCharacterImage = signal<string | null>(null);

  baseCharacterGender = signal<Gender>('Unspecified');
  styleCharacterGender = signal<Gender>('Unspecified');
  finalCharacterGender = signal<Gender>('Unspecified');

  imagePosePrompt = signal<string>('');
  videoActionPrompt = signal<string>('');
  videoDialogue = signal<string>('');
  
  // Fine-tuning signals
  hairPrompt = signal<string>('');
  outfitPrompt = signal<string>('');
  physiquePrompt = signal<string>('');
  facePrompt = signal<string>('');
  eyesPrompt = signal<string>('');

  generationType = signal<GenerationType>('image');
  generationMode = signal<GenerationMode>('remix');
  aspectRatio = signal<AspectRatio>('3:4');
  
  generatedImage = signal<string | null>(null);
  generatedVideo = signal<string | null>(null);
  isLoading = signal<boolean>(false);
  error = signal<string | null>(null);
  loadingMessage = signal<string>('Initializing neural link...');

  private readonly imageLoadingMessages = [
    'Parsing character matrices...',
    'Fusing aesthetic data streams...',
    'Rendering neural model...',
    'Applying holographic lighting...',
    'Calibrating texture shaders...',
    'Finalizing quantum state...'
  ];

  private readonly videoLoadingMessages = [
    'Dispatching to render farm...',
    'Engaging 3D synthesis engine...',
    'Animating character rig...',
    'Rendering cinematic frames (this may take a moment)...',
    'Syncing dialogue phonemes...',
    'Applying cybernetic post-processing...',
    'Finalizing video stream...'
  ];
   private readonly combineLoadingMessages = [
    'Analyzing character signatures...',
    'Constructing shared reality...',
    'Positioning entities in dataspace...',
    'Rendering high-fidelity diorama...',
    'Casting volumetric light...',
    'Finalizing composition...'
  ];

  onFileSelected(event: Event, imageType: 'base' | 'style'): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (imageType === 'base') {
          this.baseCharacterImage.set(result);
        } else {
          this.styleCharacterImage.set(result);
        }
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  // Generic handler for optional prompts
  onInputChange(event: Event, stateSignal: ReturnType<typeof signal<string>>): void {
    stateSignal.set((event.target as HTMLTextAreaElement).value);
  }

  setBaseCharacterGender(gender: Gender): void {
    this.baseCharacterGender.set(gender);
  }

  setStyleCharacterGender(gender: Gender): void {
    this.styleCharacterGender.set(gender);
  }

  setFinalCharacterGender(gender: Gender): void {
    this.finalCharacterGender.set(gender);
  }

  setGenerationType(type: GenerationType): void {
    this.generationType.set(type);
  }
  
  setAspectRatio(ratio: AspectRatio): void {
    this.aspectRatio.set(ratio);
  }

  setGenerationMode(mode: GenerationMode): void {
    this.generationMode.set(mode);
    if (mode === 'combine') {
      this.generationType.set('image');
      this.aspectRatio.set('16:9');
    } else {
      this.aspectRatio.set('3:4');
    }
  }

  async handleRemix(): Promise<void> {
    if (!this.baseCharacterImage() || !this.styleCharacterImage()) {
      this.error.set('Please select both a base character and a style image.');
      return;
    }

    this.isLoading.set(true);
    this.generatedImage.set(null);
    this.generatedVideo.set(null);
    this.error.set(null);
    
    const messages = this.generationMode() === 'combine' 
      ? this.combineLoadingMessages 
      : (this.generationType() === 'image' ? this.imageLoadingMessages : this.videoLoadingMessages);
      
    let messageIndex = 0;
    this.loadingMessage.set(messages[messageIndex]);
    const interval = setInterval(() => {
      messageIndex = (messageIndex + 1) % messages.length;
      this.loadingMessage.set(messages[messageIndex]);
      this.cdr.detectChanges();
    }, 4000);

    try {
      const base64Data = this.baseCharacterImage()!.split(',')[1];
      const style64Data = this.styleCharacterImage()!.split(',')[1];
      
      if (this.generationMode() === 'combine') {
        const result = await this.geminiService.combineCharacters(
          base64Data,
          style64Data,
          this.imagePosePrompt(),
          this.baseCharacterGender(),
          this.styleCharacterGender(),
          this.aspectRatio()
        );
        this.generatedImage.set(result);
      } else { // Remix mode
        if (this.generationType() === 'image') {
          const result = await this.geminiService.remixCharacter(
            base64Data, 
            style64Data, 
            this.imagePosePrompt(), 
            this.baseCharacterGender(),
            this.styleCharacterGender(),
            this.finalCharacterGender(),
            {
              hair: this.hairPrompt(),
              outfit: this.outfitPrompt(),
              physique: this.physiquePrompt(),
              face: this.facePrompt(),
              eyes: this.eyesPrompt()
            },
            this.aspectRatio()
          );
          this.generatedImage.set(result);
        } else {
          const result = await this.geminiService.remixCharacterVideo(
            base64Data, 
            style64Data, 
            this.videoActionPrompt(),
            this.videoDialogue(),
            this.baseCharacterGender(),
            this.styleCharacterGender(),
            this.finalCharacterGender(),
             {
              hair: this.hairPrompt(),
              outfit: this.outfitPrompt(),
              physique: this.physiquePrompt(),
              face: this.facePrompt(),
              eyes: this.eyesPrompt()
            }
          );
          this.generatedVideo.set(result);
        }
      }
    } catch (e: any) {
      this.error.set(e.message || 'An unknown error occurred during generation.');
    } finally {
      clearInterval(interval);
      this.isLoading.set(false);
      this.cdr.detectChanges();
    }
  }
}
