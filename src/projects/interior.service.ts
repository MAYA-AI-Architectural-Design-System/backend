import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Interior } from './interior.entity';
import { InteriorRoom } from './interior-room.entity';
import { Project } from './project.entity';
import axios from 'axios';

@Injectable()
export class InteriorService {
  constructor(
    @InjectRepository(Interior)
    private interiorRepo: Repository<Interior>,
    @InjectRepository(InteriorRoom)
    private roomRepo: Repository<InteriorRoom>,
    @InjectRepository(Project)
    private projectRepo: Repository<Project>,
    private configService: ConfigService,
  ) {}

  async createInterior(name: string, projectId: string): Promise<Interior> {
    const project = await this.projectRepo.findOne({
      where: { id: projectId },
    });
    if (!project) throw new NotFoundException('Project not found');

    const interior = this.interiorRepo.create({
      name,
      projectId,
      project,
    });
    return await this.interiorRepo.save(interior);
  }

  async getByProject(projectId: string): Promise<Interior[]> {
    return await this.interiorRepo.find({
      where: { projectId },
      relations: ['rooms'],
    });
  }

  async getLatestInteriorByProject(
    projectId: string,
  ): Promise<Interior | null> {
    return await this.interiorRepo.findOne({
      where: { projectId },
      relations: ['rooms'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAllInteriorsByProject(projectId: string): Promise<Interior[]> {
    return await this.interiorRepo.find({
      where: { projectId },
      relations: ['rooms'],
      order: { createdAt: 'DESC' },
    });
  }

  async getRooms(interiorId: string): Promise<InteriorRoom[]> {
    return await this.roomRepo.find({
      where: { interior: { id: interiorId } },
      order: { name: 'ASC' },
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

  private async repromptGemini(room: {
    name: string;
    color?: string;
    style?: string;
  }): Promise<string> {
    try {
      const geminiApiKey = this.configService.get<string>('gemini.apiKey');
      if (!geminiApiKey) {
        console.error('GEMINI_API_KEY not configured');
        return '';
      }

      const prompt = `Generate a detailed architectural design prompt for a ${room.name} room. 
      ${room.color ? `The room should have a ${room.color} color scheme.` : ''}
      ${room.style ? `The design style should be ${room.style}.` : ''}
      
      Please create a comprehensive, detailed prompt that would be used for AI image generation. 
      Include specific details about lighting, furniture, materials, textures, and overall ambiance. 
      Make it descriptive and professional for architectural visualization.`;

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

      const responseData = response.data;
      if (responseData?.candidates?.[0]?.content?.parts?.[0]?.text) {
        return (
          responseData.candidates[0].content.parts[0].text as string
        ).trim();
      }

      return '';
    } catch (e: unknown) {
      console.error('Gemini reprompt failed:', e);
      return '';
    }
  }

  /**
   * Save or update only the rooms specified in the input array.
   * Other rooms/images are left untouched.
   * If a room is new, create it; if it exists, update only the fields provided (color/style/image).
   * If generateImagesAndPrompts is true, will generate new image and prompt for the updated rooms.
   */
  async saveRooms(
    interiorId: string,
    rooms: { name: string; color?: string; style?: string }[],
    {
      generateImagesAndPrompts = true,
    }: { generateImagesAndPrompts?: boolean } = {},
  ): Promise<{ rooms: InteriorRoom[] }> {
    const interior = await this.interiorRepo.findOne({
      where: { id: interiorId },
      relations: ['rooms'],
    });
    if (!interior) throw new NotFoundException('Interior not found');

    // Make a map of existing rooms by name (case-insensitive)
    const existingRoomsMap = new Map<string, InteriorRoom>();
    for (const r of interior.rooms || []) {
      existingRoomsMap.set(r.name.toLowerCase(), r);
    }

    for (const r of rooms) {
      const key = r.name.toLowerCase();
      let room = existingRoomsMap.get(key);
      if (!room) {
        // New room
        room = this.roomRepo.create({ name: r.name, interior });
      }

      // Always update color and style if provided (even if they're empty strings)
      if (r.color !== undefined) room.color = r.color;
      if (r.style !== undefined) room.style = r.style;

      if (generateImagesAndPrompts) {
        const aiPrompt = await this.repromptGemini(r);
        const imageUrl = await this.generateImage(aiPrompt);
        if (imageUrl) {
          room.image = imageUrl;
          room.prompt = aiPrompt;
        }
      }

      await this.roomRepo.save(room);
      existingRoomsMap.set(key, room); // in case it was just created
    }

    // Return all rooms (including ones that weren't updated, so frontend can always display all)
    return { rooms: await this.getRooms(interiorId) };
  }
}
