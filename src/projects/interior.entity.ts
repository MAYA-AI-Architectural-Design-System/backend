import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { Project } from './project.entity';
import { InteriorRoom } from './interior-room.entity';

@Entity()
export class Interior {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  projectId: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Project, (project) => project.interiors)
  project: Project;

  @OneToMany(() => InteriorRoom, (room) => room.interior, { cascade: true })
  rooms: InteriorRoom[];
}
