import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Project } from './project.entity';
import { Floor } from './floor.entity';
import { Room } from './room.entity';
import { Interior } from './interior.entity';
import { InteriorRoom } from './interior-room.entity';
import { Exterior } from './exterior.entity';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { FloorService } from './floor.service';
import { FloorController } from './floor.controller';
import { InteriorService } from './interior.service';
import { InteriorController } from './interior.controller';
import { ExteriorService } from './exterior.service';
import { ExteriorController } from './exterior.controller';
import { DownloadService } from './download.service';
import { DownloadController } from './download.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Project,
      Floor,
      Room,
      Interior,
      InteriorRoom,
      Exterior,
    ]),
    ConfigModule,
  ],
  providers: [
    ProjectsService,
    FloorService,
    InteriorService,
    ExteriorService,
    DownloadService,
  ],
  controllers: [
    ProjectsController,
    FloorController,
    InteriorController,
    ExteriorController,
    DownloadController,
  ],
  exports: [
    ProjectsService,
    FloorService,
    InteriorService,
    ExteriorService,
    DownloadService,
    TypeOrmModule,
  ],
})
export class ProjectsModule {}
