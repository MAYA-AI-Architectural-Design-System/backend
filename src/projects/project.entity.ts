import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Floor } from './floor.entity';
import { Interior } from './interior.entity';
import { Exterior } from './exterior.entity';

@Entity()
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ default: 'active' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.projects, { eager: false })
  user: User;

  @OneToMany(() => Floor, (floor) => floor.project)
  floors: Floor[];

  @OneToMany(() => Interior, (interior) => interior.project)
  interiors: Interior[];

  @OneToMany(() => Exterior, (exterior) => exterior.project)
  exteriors: Exterior[];
}
