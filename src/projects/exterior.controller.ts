import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { ExteriorService } from './exterior.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('exteriors')
export class ExteriorController {
  constructor(private readonly exteriorService: ExteriorService) {}

  // Create and save a generated exterior (prompt is enhanced by Gemini, no image generation)
  @Post()
  @UseGuards(JwtAuthGuard)
  async createExterior(
    @Body()
    dto: {
      projectId: string;
      prompt: string; // Frontend sends the prompt
      facadeStyle?: string;
      exteriorMaterial?: string;
      landSize?: string;
    },
  ) {
    return await this.exteriorService.createExterior(dto);
  }

  // Get the latest exterior for a project (for auto-refresh/display)
  @Get('latest-by-project/:projectId')
  @UseGuards(JwtAuthGuard)
  async getLatestExterior(@Param('projectId') projectId: string) {
    return await this.exteriorService.getLatestExteriorByProject(projectId);
  }

  // Get all exteriors for a project (history/gallery)
  @Get('all-by-project/:projectId')
  @UseGuards(JwtAuthGuard)
  async getAllExteriors(@Param('projectId') projectId: string) {
    return await this.exteriorService.getAllExteriorsByProject(projectId);
  }

  // Regenerate exterior for a previous record, saves as new row (enhances existing prompt)
  @Post(':id/regenerate')
  @UseGuards(JwtAuthGuard)
  async regenerateExterior(@Param('id') id: string) {
    return await this.exteriorService.regenerateExterior(id);
  }
}
