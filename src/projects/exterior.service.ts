import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Exterior } from './exterior.entity';
import { Project } from './project.entity';
import axios from 'axios';

@Injectable()
export class ExteriorService {
  constructor(
    @InjectRepository(Exterior)
    private exteriorRepo: Repository<Exterior>,
    @InjectRepository(Project)
    private projectRepo: Repository<Project>,
    private configService: ConfigService,
  ) {}

  async createExterior(data: {
    projectId: string;
    prompt: string; // Frontend sends the prompt
    facadeStyle?: string;
    exteriorMaterial?: string;
    landSize?: string;
  }): Promise<Exterior> {
    const project = await this.projectRepo.findOne({
      where: { id: data.projectId },
    });
    if (!project) throw new NotFoundException('Project not found');

    const facadeStyle = data.facadeStyle || '';
    const exteriorMaterial = data.exteriorMaterial || '';
    const landSize = data.landSize || '';

    // Use Gemini to enhance the prompt from frontend
    const enhancedPrompt = await this.repromptGemini(data.prompt, {
      facadeStyle,
      exteriorMaterial,
      landSize,
    });

    const finalPrompt = enhancedPrompt || data.prompt;

    // Generate image using Maya AI
    const imageUrl = await this.generateImage(finalPrompt);

    const exterior = this.exteriorRepo.create({
      project,
      projectId: data.projectId,
      facadeStyle,
      exteriorMaterial,
      landSize,
      prompt: finalPrompt,
      generatedImageUrl: imageUrl || '',
    });
    return await this.exteriorRepo.save(exterior);
  }

  async regenerateExterior(id: string): Promise<Exterior> {
    const existing = await this.exteriorRepo.findOne({
      where: { id },
      relations: ['project'],
    });
    if (!existing) throw new NotFoundException('Exterior not found');

    // Use Gemini to enhance the existing prompt
    const enhancedPrompt = await this.repromptGemini(existing.prompt || '', {
      facadeStyle: existing.facadeStyle,
      exteriorMaterial: existing.exteriorMaterial,
      landSize: existing.landSize,
    });

    const finalPrompt = enhancedPrompt || existing.prompt;

    // Generate new image using Maya AI
    const imageUrl = await this.generateImage(finalPrompt);

    const newExterior = this.exteriorRepo.create({
      project: existing.project,
      projectId: existing.projectId,
      facadeStyle: existing.facadeStyle,
      exteriorMaterial: existing.exteriorMaterial,
      landSize: existing.landSize,
      prompt: finalPrompt,
      generatedImageUrl: imageUrl || '',
    });
    return await this.exteriorRepo.save(newExterior);
  }

  async getLatestExteriorByProject(
    projectId: string,
  ): Promise<Exterior | null> {
    return await this.exteriorRepo.findOne({
      where: { projectId },
      order: { createdAt: 'DESC' },
    });
  }

  async getAllExteriorsByProject(projectId: string): Promise<Exterior[]> {
    return await this.exteriorRepo.find({
      where: { projectId },
      order: { createdAt: 'DESC' },
    });
  }

  async generateImage(prompt: string): Promise<string> {
    try {
      const resp = await axios.post<{ image_url?: string }>(
        'https://project.mayaai.online/generate-image/',
        {
          prompt,
          height: 768,
          width: 768,
          guidance_scale: 7.5,
          num_inference_steps: 30,
        },
        {
          timeout: 200000,
        },
      );
      if (resp.data && typeof resp.data.image_url === 'string') {
        // Return the direct image URL from Maya AI
        return resp.data.image_url;
      }
      return '';
    } catch (e: unknown) {
      console.error('Image generation failed:', e);
      return '';
    }
  }

  private async repromptGemini(
    frontendPrompt: string,
    data: {
      facadeStyle: string;
      exteriorMaterial: string;
      landSize: string;
    },
  ): Promise<string> {
    try {
      const geminiApiKey = this.configService.get<string>('gemini.apiKey');
      if (!geminiApiKey) {
        console.error('GEMINI_API_KEY not configured');
        return '';
      }

      const prompt = `Enhance the following architectural design prompt for a house exterior. 
      
      Original prompt: "${frontendPrompt}"
      
      Additional context:
      - Facade style: ${data.facadeStyle}
      - Exterior material: ${data.exteriorMaterial}
      - Land size: ${data.landSize}
      
      Please enhance this prompt to be more detailed and comprehensive for AI image generation. 
      Include specific details about the architectural style, materials, landscaping, lighting, and overall aesthetic. 
      Make it descriptive and professional for architectural visualization.
      Keep the core concept from the original prompt but add more architectural details.`;

      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`,
        {
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        },
      );

      const responseData = response.data as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              text?: string;
            }>;
          };
        }>;
      };

      const text = responseData?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return text.trim();
      }

      return '';
    } catch (e: unknown) {
      console.error('Gemini reprompt failed:', e);
      return '';
    }
  }
}
