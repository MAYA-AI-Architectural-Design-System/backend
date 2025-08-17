import {
  Controller,
  Get,
  Param,
  InternalServerErrorException,
  Res,
  Post,
  Body,
  UseGuards,
  Delete,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Response } from 'express';
import { Interior } from './interior.entity';
import { Exterior } from './exterior.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { CurrentUser } from '../auth/decorators/user.decorator';
import { User } from '../users/user.entity';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
// For Node <18, uncomment below:
// import fetch from 'node-fetch'

@ApiTags('projects')
@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
    @InjectRepository(Interior) private interiorRepo: Repository<Interior>,
    @InjectRepository(Exterior) private exteriorRepo: Repository<Exterior>,
  ) {}

  // Get all images (interior & exterior) for a project
  @ApiOperation({ summary: 'Get all images for a project' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiResponse({
    status: 200,
    description: 'Project images retrieved successfully',
  })
  @Get(':projectId/images')
  async getProjectImages(@Param('projectId') projectId: string) {
    const interiors = await this.interiorRepo.find({
      where: { project: { id: projectId } },
      relations: ['rooms'],
    });
    const images: string[] = [];
    interiors.forEach((int) => {
      (int.rooms || []).forEach((room) => {
        if (room.image && room.image.startsWith('http')) {
          // Only include URL images, not base64
          images.push(room.image);
        }
      });
    });
    const exteriors = await this.exteriorRepo.find({ where: { projectId } });
    exteriors.forEach((ext) => {
      if (ext.generatedImageUrl && ext.generatedImageUrl.startsWith('http')) {
        // Only include URL images
        images.push(ext.generatedImageUrl);
      }
    });
    return { images: [...new Set(images)] };
  }

  // Download video generated from images via FastAPI
  @ApiOperation({ summary: 'Download video for a project' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiResponse({ status: 200, description: 'Video downloaded successfully' })
  @ApiResponse({ status: 500, description: 'Failed to generate video' })
  @Get(':projectId/video')
  async downloadVideo(
    @Param('projectId') projectId: string,
    @Res() res: Response,
  ) {
    try {
      const { images } = await this.getProjectImages(projectId);

      if (!images || images.length === 0) {
        throw new InternalServerErrorException(
          'No images found for video generation',
        );
      }

      console.log(`Generating video for ${images.length} images`);
      console.log('First image sample:', images[0]?.substring(0, 100) + '...');

      // Call local FastAPI for video generation
      const response = await fetch('http://localhost:2000/generate-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'video/mp4',
        },
        body: JSON.stringify({ urls: images }),
        signal: AbortSignal.timeout(300000), // 5 minutes timeout
      });

      console.log('FastAPI response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`FastAPI video error: ${errorText}`);
        throw new InternalServerErrorException(
          `Failed to generate video: ${errorText}`,
        );
      }

      // Get video buffer from response
      const videoBuffer = await response.arrayBuffer();
      console.log('Video buffer size:', videoBuffer.byteLength, 'bytes');

      // Set headers for video download
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="cinematic_output.mp4"',
      );
      res.send(Buffer.from(videoBuffer));
    } catch (e) {
      console.error('NestJS video endpoint error:', e);

      // Handle specific network errors
      if (e.name === 'AbortError') {
        throw new InternalServerErrorException(
          'Request timeout: Python backend took too long to respond',
        );
      }

      if (e.name === 'TypeError' && e.message.includes('fetch')) {
        throw new InternalServerErrorException(
          'Network error: Unable to connect to Python backend. Please check if the Python server is running on port 2000.',
        );
      }

      if (e.message.includes('NetworkError') || e.message.includes('fetch')) {
        throw new InternalServerErrorException(
          'Network error: Unable to reach Python backend. Please ensure the Python server is running at http://localhost:2000',
        );
      }

      if (e instanceof InternalServerErrorException) {
        throw e;
      }
      throw new InternalServerErrorException('Failed to generate video');
    }
  }

  // Create a project (JWT protected)
  @ApiOperation({ summary: 'Create a new project' })
  @ApiResponse({ status: 201, description: 'Project created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiBearerAuth()
  @Post()
  @UseGuards(JwtAuthGuard)
  async createProject(
    @Body() dto: CreateProjectDto,
    @CurrentUser() user: User,
  ) {
    return await this.projectsService.createProject(dto, user);
  }

  // Get recent projects (JWT protected)
  @ApiOperation({ summary: 'Get recent projects for the current user' })
  @ApiResponse({
    status: 200,
    description: 'Recent projects retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiBearerAuth()
  @Get('recent')
  @UseGuards(JwtAuthGuard)
  async getRecentProjects(@CurrentUser() user: User) {
    return await this.projectsService.getRecentProjects(user);
  }

  // Documentation PDF generation (calls FastAPI)
  @ApiOperation({ summary: 'Generate documentation PDF for a project' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiResponse({
    status: 200,
    description: 'Documentation generated successfully',
  })
  @ApiResponse({ status: 500, description: 'Failed to generate documentation' })
  @Get(':projectId/documentation')
  async downloadDocumentation(@Param('projectId') projectId: string) {
    try {
      const { images } = await this.getProjectImages(projectId);

      if (!images || images.length === 0) {
        throw new InternalServerErrorException(
          'No images found for documentation generation',
        );
      }

      console.log(`Generating documentation for ${images.length} images`);
      console.log('First image sample:', images[0]?.substring(0, 100) + '...');

      // Call local FastAPI for documentation analysis
      const response = await fetch('http://localhost:2000/analyze/urls/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ urls: images }),
        signal: AbortSignal.timeout(300000), // 5 minutes timeout
      });

      console.log('FastAPI documentation response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`FastAPI documentation error: ${errorText}`);
        throw new InternalServerErrorException(
          `Failed to generate documentation: ${errorText}`,
        );
      }

      const data = await response.json();
      console.log('FastAPI documentation response keys:', Object.keys(data));
      console.log('PDF URL:', data.pdf_url);

      if (data.pdf_url) {
        // Return the PDF URL and any additional info
        return {
          pdf_url: `http://localhost:2000${data.pdf_url}`,
          failed_urls: data.failed_urls || [],
          total_processed: data.total_processed || 0,
          total_failed: data.total_failed || 0,
        };
      } else {
        console.error('No PDF URL in response:', data);
        throw new InternalServerErrorException(
          'No PDF URL received from FastAPI',
        );
      }
    } catch (e) {
      console.error('NestJS documentation endpoint error:', e);

      // Handle specific network errors
      if (e.name === 'AbortError') {
        throw new InternalServerErrorException(
          'Request timeout: Python backend took too long to respond',
        );
      }

      if (e.name === 'TypeError' && e.message.includes('fetch')) {
        throw new InternalServerErrorException(
          'Network error: Unable to connect to Python backend. Please check if the Python server is running on port 2000.',
        );
      }

      if (e.message.includes('NetworkError') || e.message.includes('fetch')) {
        throw new InternalServerErrorException(
          'Network error: Unable to reach Python backend. Please ensure the Python server is running at http://localhost:2000',
        );
      }

      if (e instanceof InternalServerErrorException) {
        throw e;
      }
      throw new InternalServerErrorException(
        'Failed to generate documentation',
      );
    }
  }
}
