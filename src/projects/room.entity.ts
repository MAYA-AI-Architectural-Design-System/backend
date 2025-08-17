import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Floor } from './floor.entity';
import { Interior } from './interior.entity';

@Entity()
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ default: 1 })
  quantity: number;

  @ManyToOne(() => Floor, (floor) => floor.rooms)
  floor: Floor;

  @Column({ nullable: true })
  color?: string;

  @Column({ nullable: true })
  style?: string;

  @ManyToOne(() => Interior, { nullable: true })
  interior?: Interior;
}
