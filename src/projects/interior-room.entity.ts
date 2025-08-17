import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Interior } from './interior.entity';

@Entity()
export class InteriorRoom {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  color?: string;

  @Column({ nullable: true })
  style?: string;

  @Column({ nullable: true, type: 'text' })
  image?: string; // base64 encoded image

  @Column({ nullable: true, type: 'text' })
  prompt?: string;

  @Column({ nullable: true })
  drivePath?: string;

  @ManyToOne(() => Interior, (interior) => interior.rooms)
  interior: Interior;
}
