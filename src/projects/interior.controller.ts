import {
  Controller,
  Get,
  Param,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { InteriorService } from './interior.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('interiors')
export class InteriorController {
  constructor(private readonly interiorService: InteriorService) {}

  @Get('by-project/:projectId')
  @UseGuards(JwtAuthGuard)
  async getByProject(@Param('projectId') projectId: string) {
    return await this.interiorService.getByProject(projectId);
  }

  @Get('latest-by-project/:projectId')
  @UseGuards(JwtAuthGuard)
  async getLatestInterior(@Param('projectId') projectId: string) {
    return await this.interiorService.getLatestInteriorByProject(projectId);
  }

  @Get('all-by-project/:projectId')
  @UseGuards(JwtAuthGuard)
  async getAllInteriors(@Param('projectId') projectId: string) {
    return await this.interiorService.getAllInteriorsByProject(projectId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async createInterior(@Body() body: { name: string; projectId: string }) {
    return await this.interiorService.createInterior(body.name, body.projectId);
  }

  @Get(':interiorId/rooms')
  @UseGuards(JwtAuthGuard)
  async getRooms(@Param('interiorId') interiorId: string) {
    return await this.interiorService.getRooms(interiorId);
  }

  @Post(':interiorId/save-rooms')
  @UseGuards(JwtAuthGuard)
  async saveRooms(
    @Param('interiorId') interiorId: string,
    @Body() body: { rooms: { name: string; color?: string; style?: string }[] },
    @Query('generate') generate?: string,
  ) {
    const generateImagesAndPrompts = generate !== 'false';
    return await this.interiorService.saveRooms(interiorId, body.rooms, {
      generateImagesAndPrompts,
    });
  }
}
