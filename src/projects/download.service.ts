import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './project.entity';
import { Interior } from './interior.entity';
import { InteriorRoom } from './interior-room.entity';
import { Exterior } from './exterior.entity';
import * as archiver from 'archiver';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';

const DOWNLOAD_BASE_PATH = path.join(
  process.cwd(),
  'public',
  'project-exports',
);
const PUBLIC_DOWNLOAD_BASE_URL = '/project-exports';

@Injectable()
export class DownloadService {
  constructor(
    @InjectRepository(Project) private projectRepo: Repository<Project>,
    @InjectRepository(Interior) private interiorRepo: Repository<Interior>,
    @InjectRepository(InteriorRoom) private roomRepo: Repository<InteriorRoom>,
    @InjectRepository(Exterior) private exteriorRepo: Repository<Exterior>,
  ) {}

  async generateImagesDownloadForProject(
    projectId: string,
  ): Promise<{ downloadUrl: string }> {
    const project = await this.projectRepo.findOne({
      where: { id: projectId },
    });
    if (!project) throw new NotFoundException('Project not found');

    // Gather ALL interior designs and their rooms
    const interiors = await this.interiorRepo.find({
      where: { projectId },
      relations: ['rooms'],
    });

    // Collect all interior room images from all interior designs
    const interiorRooms: InteriorRoom[] = [];
    interiors.forEach((interior) => {
      if (interior.rooms && interior.rooms.length > 0) {
        interiorRooms.push(...interior.rooms);
      }
    });

    // Gather ALL exterior designs
    const exteriors = await this.exteriorRepo.find({ where: { projectId } });
    const exteriorImages: { imageUrl: string; meta: string }[] = exteriors.map(
      (e) => ({
        imageUrl: e.generatedImageUrl,
        meta: `${e.facadeStyle || 'Exterior'}-${e.exteriorMaterial || ''}-${e.landSize || ''}`.replace(
          /[\s/\\]+/g,
          '_',
        ),
      }),
    );

    // Ensure export directory exists
    if (!fs.existsSync(DOWNLOAD_BASE_PATH)) {
      fs.mkdirSync(DOWNLOAD_BASE_PATH, { recursive: true });
    }

    // Create unique zip ID
    const zipId = uuidv4();
    const tempDir = path.join(DOWNLOAD_BASE_PATH, zipId);
    const zipPath = path.join(DOWNLOAD_BASE_PATH, `${zipId}.zip`);

    try {
      // Create temp directory
      fs.mkdirSync(tempDir, { recursive: true });

      const imagePaths: { filePath: string; displayName: string }[] = [];

      // Handle interior room images (URLs)
      for (const room of interiorRooms) {
        if (room.image && room.image.startsWith('http')) {
          const filename = `interior_${room.name.replace(/[\s/\\]+/g, '_')}.png`;
          const filePath = path.join(tempDir, filename);
          await this.downloadImageFromUrl(room.image, filePath);
          imagePaths.push({ filePath, displayName: `interior/${filename}` });
          console.log(`Downloaded interior image: ${filename}`);
        } else if (room.image && room.image.startsWith('data:image')) {
          // Handle legacy base64 images
          const filename = `interior_${room.name.replace(/[\s/\\]+/g, '_')}.png`;
          const filePath = path.join(tempDir, filename);
          this.saveBase64Image(room.image, filePath);
          imagePaths.push({ filePath, displayName: `interior/${filename}` });
          console.log(`Saved legacy base64 interior image: ${filename}`);
        }
      }

      // Handle exterior images (URLs)
      for (const [i, ext] of exteriorImages.entries()) {
        if (ext.imageUrl && ext.imageUrl.startsWith('http')) {
          const filename = `exterior_${ext.meta || i}.png`;
          const filePath = path.join(tempDir, filename);
          await this.downloadImageFromUrl(ext.imageUrl, filePath);
          imagePaths.push({ filePath, displayName: `exterior/${filename}` });
          console.log(`Downloaded exterior image: ${filename}`);
        }
      }

      // Create zip file
      if (imagePaths.length > 0) {
        await this.zipFiles(imagePaths, zipPath);
        console.log(`Created zip file: ${zipPath}`);
      } else {
        throw new Error('No images found to download');
      }

      return { downloadUrl: `${PUBLIC_DOWNLOAD_BASE_URL}/${zipId}.zip` };
    } catch (error) {
      console.error('Error creating download:', error);
      // Clean up on error
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
      if (fs.existsSync(zipPath)) {
        fs.unlinkSync(zipPath);
      }
      throw error;
    } finally {
      // Clean up temp directory
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  }

  private async downloadImageFromUrl(imageUrl: string, outPath: string) {
    try {
      console.log(`Downloading image from: ${imageUrl}`);

      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 30000, // 30 seconds timeout
        headers: {
          'User-Agent': 'MayaAI-Download-Service/1.0',
        },
      });

      const buffer = Buffer.from(response.data);
      fs.writeFileSync(outPath, buffer);
      console.log(`Downloaded image to: ${outPath} (${buffer.length} bytes)`);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      console.error(`Error downloading image from ${imageUrl}:`, errorMessage);
      throw new Error(
        `Failed to download image from ${imageUrl}: ${errorMessage}`,
      );
    }
  }

  private saveBase64Image(base64Data: string, outPath: string) {
    try {
      // Remove data URL prefix if present
      const base64WithoutPrefix = base64Data.replace(
        /^data:image\/[a-z]+;base64,/,
        '',
      );

      // Convert base64 to buffer and save
      const buffer = Buffer.from(base64WithoutPrefix, 'base64');
      fs.writeFileSync(outPath, buffer);
      console.log(`Saved base64 image to: ${outPath} (${buffer.length} bytes)`);
    } catch (error) {
      console.error('Error saving base64 image:', error);
      throw error;
    }
  }

  private async zipFiles(
    files: { filePath: string; displayName: string }[],
    zipPath: string,
  ) {
    return new Promise<void>((resolve, reject) => {
      const output = fs.createWriteStream(zipPath);
      const archive = archiver('zip', { zlib: { level: 9 } });

      output.on('close', () => {
        console.log(
          `Zip file created: ${zipPath} (${archive.pointer()} bytes)`,
        );
        resolve();
      });

      archive.on('error', (err) => {
        console.error('Zip creation error:', err);
        reject(err);
      });

      archive.pipe(output);

      for (const file of files) {
        if (fs.existsSync(file.filePath)) {
          archive.file(file.filePath, { name: file.displayName });
          console.log(`Added to zip: ${file.displayName}`);
        } else {
          console.warn(`File not found: ${file.filePath}`);
        }
      }

      archive.finalize();
    });
  }
}
