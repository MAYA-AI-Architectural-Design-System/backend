import { Controller, Get, Param, Post, Body, UseGuards } from '@nestjs/common';
import { FloorService } from './floor.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('floors')
export class FloorController {
  constructor(private readonly floorService: FloorService) {}

  @Get('by-project/:projectId')
  @UseGuards(JwtAuthGuard)
  async getByProject(@Param('projectId') projectId: string) {
    return await this.floorService.getByProject(projectId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async createFloor(@Body() body: { name: string; projectId: string }) {
    return await this.floorService.createFloor(body.name, body.projectId);
  }

  @Get(':floorId/rooms')
  @UseGuards(JwtAuthGuard)
  async getRooms(@Param('floorId') floorId: string) {
    return await this.floorService.getRooms(floorId);
  }

  @Post('save-rooms')
  @UseGuards(JwtAuthGuard)
  async saveRooms(
    @Body()
    body: {
      floorId: string;
      rooms: { name: string; quantity: number }[];
    },
  ) {
    return await this.floorService.saveRooms(body.floorId, body.rooms);
  }
}
