import { Controller, Post, Param, Query } from '@nestjs/common';
import { DownloadService } from './download.service';

@Controller('downloads')
export class DownloadController {
  constructor(private readonly downloadService: DownloadService) {}

  // POST /downloads/project/:projectId?type=image
  @Post('project/:projectId')
  async generateDownload(
    @Param('projectId') projectId: string,
    @Query('type') type?: string,
  ) {
    if (type === 'image') {
      return await this.downloadService.generateImagesDownloadForProject(
        projectId,
      );
    }
    return { downloadUrl: '' };
  }
}
