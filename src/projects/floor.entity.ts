import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { Project } from './project.entity';
import { Room } from './room.entity';

@Entity()
export class Floor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @ManyToOne(() => Project, (project) => project.floors)
  project: Project;

  @OneToMany(() => Room, (room) => room.floor, { cascade: true })
  rooms: Room[];
}
