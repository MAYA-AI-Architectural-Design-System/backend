import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { Project } from './project.entity';

@Entity()
export class Exterior {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  projectId: string;

  @ManyToOne(() => Project, (project) => project.exteriors)
  project: Project;

  @Column({ nullable: true })
  prompt: string;

  @Column({ nullable: true })
  translatedPrompt: string;

  @Column({ nullable: true })
  facadeStyle: string;

  @Column({ nullable: true })
  exteriorMaterial: string;

  @Column({ nullable: true })
  landSize: string;

  @Column({ nullable: true })
  inputImageUrl: string;

  @Column({ nullable: true })
  generatedImageUrl: string;

  @CreateDateColumn()
  createdAt: Date;
}
