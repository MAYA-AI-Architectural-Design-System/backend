import { ApiProperty } from '@nestjs/swagger';

export class DownloadResponseDto {
  @ApiProperty({
    description: 'Direct download URL for the zip file',
    example:
      'https://res.cloudinary.com/your-cloud/raw/upload/v1234567890/maya-ai-exports/project-123/maya-ai-project-123-uuid.zip',
  })
  downloadUrl: string;

  @ApiProperty({
    description: 'Cloudinary URL for the zip file',
    example:
      'https://res.cloudinary.com/your-cloud/raw/upload/v1234567890/maya-ai-exports/project-123/maya-ai-project-123-uuid.zip',
  })
  cloudinaryUrl: string;

  @ApiProperty({
    description: 'Cloudinary public ID for the zip file',
    example: 'maya-ai-exports/project-123/maya-ai-project-123-uuid',
  })
  publicId: string;
}

export class SignedUrlResponseDto {
  @ApiProperty({
    description: 'Signed URL for secure file access',
    example:
      'https://res.cloudinary.com/your-cloud/raw/upload/s--signature--/maya-ai-exports/project-123/maya-ai-project-123-uuid.zip',
  })
  signedUrl: string;
}

export class DeleteResponseDto {
  @ApiProperty({
    description: 'Success message',
    example: 'Zip file deleted successfully',
  })
  message: string;
}
