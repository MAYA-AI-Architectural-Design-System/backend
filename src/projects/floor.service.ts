import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Floor } from './floor.entity';
import { Room } from './room.entity';
import { Project } from './project.entity';

@Injectable()
export class FloorService {
  constructor(
    @InjectRepository(Floor) private floorRepo: Repository<Floor>,
    @InjectRepository(Room) private roomRepo: Repository<Room>,
    @InjectRepository(Project) private projectRepo: Repository<Project>,
  ) {}

  async getByProject(projectId: string): Promise<Floor | null> {
    return this.floorRepo.findOne({
      where: { project: { id: projectId } },
      relations: ['rooms'],
    });
  }

  async createFloor(name: string, projectId: string): Promise<Floor> {
    const project = await this.projectRepo.findOne({
      where: { id: projectId },
    });
    if (!project) throw new NotFoundException('Project not found');
    const floor = this.floorRepo.create({ name, project });
    return this.floorRepo.save(floor);
  }

  async getRooms(floorId: string): Promise<Room[]> {
    return this.roomRepo.find({ where: { floor: { id: floorId } } });
  }

  async saveRooms(
    floorId: string,
    rooms: { name: string; quantity: number }[],
  ): Promise<{ rooms: Room[] }> {
    const floor = await this.floorRepo.findOne({
      where: { id: floorId },
      relations: ['rooms'],
    });
    if (!floor) throw new NotFoundException('Floor not found');

    // Remove rooms not present anymore
    const incomingNames = rooms.map((r) => r.name.toLowerCase());
    floor.rooms = floor.rooms.filter((r) =>
      incomingNames.includes(r.name.toLowerCase()),
    );

    // Update or create rooms
    for (const r of rooms) {
      let room = floor.rooms.find(
        (room) => room.name.toLowerCase() === r.name.toLowerCase(),
      );
      if (room) {
        room.quantity = r.quantity;
      } else {
        room = this.roomRepo.create({
          name: r.name,
          quantity: r.quantity,
          floor,
        });
        floor.rooms.push(room);
      }
    }
    await this.floorRepo.save(floor);
    return { rooms: await this.getRooms(floorId) };
  }
}
