import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProjectDto {
  @ApiProperty({
    description: 'Project name',
    example: 'Modern Living Room Design',
    minLength: 2,
  })
  @IsString()
  @MinLength(2)
  name: string;
}
