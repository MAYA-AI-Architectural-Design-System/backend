import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual, Between } from 'typeorm';
import { Project } from './project.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { User } from '../users/user.entity';
import { Interior } from './interior.entity';
import { Exterior } from './exterior.entity';
import { Floor } from './floor.entity';
import { Room } from './room.entity';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private projectRepo: Repository<Project>,
    @InjectRepository(Interior) private interiorRepo: Repository<Interior>,
    @InjectRepository(Exterior) private exteriorRepo: Repository<Exterior>,
    @InjectRepository(Floor) private floorRepo: Repository<Floor>,
    @InjectRepository(Room) private roomRepo: Repository<Room>,
  ) {}

  async createProject(dto: CreateProjectDto, user: User): Promise<Project> {
    const project = this.projectRepo.create({
      name: dto.name,
      user,
    });
    return await this.projectRepo.save(project);
  }

  async getRecentProjects(user: User, limit = 5): Promise<Project[]> {
    return await this.projectRepo.find({
      where: { user },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  // --- ADDED: Get all image URLs for a project ---
  async getProjectImageUrls(projectId: string): Promise<string[]> {
    // Gather all interior and exterior image URLs for this project
    const interiors = await this.interiorRepo.find({
      where: { project: { id: projectId } },
      relations: ['rooms'],
    });
    const images: string[] = [];
    interiors.forEach((int) => {
      (int.rooms || []).forEach((room) => {
        if (room.image) images.push(room.image);
      });
    });
    const exteriors = await this.exteriorRepo.find({ where: { projectId } });
    exteriors.forEach((ext) => {
      if (ext.generatedImageUrl) images.push(ext.generatedImageUrl);
    });
    // Remove duplicates
    return Array.from(new Set(images));
  }

  // Admin method - enhanced for admin interface
  async getAllProjects(): Promise<any[]> {
    interface ProjectWithUserData {
      project_id: string;
      project_name: string;
      project_status: string;
      project_createdAt: Date;
      project_updatedAt: Date;
      user_id: string;
      user_name: string;
      user_email: string;
    }

    const projects = await this.projectRepo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.user', 'user')
      .select([
        'project.id',
        'project.name',
        'project.status',
        'project.createdAt',
        'project.updatedAt',
        'user.id',
        'user.name',
        'user.email',
      ])
      .orderBy('project.createdAt', 'DESC')
      .getRawMany();

    return projects.map((project: ProjectWithUserData) => ({
      id: project.project_id,
      name: project.project_name,
      status: project.project_status,
      createdAt: project.project_createdAt,
      updatedAt: project.project_updatedAt,
      user: {
        id: project.user_id,
        name: project.user_name,
        email: project.user_email,
      },
    }));
  }

  // Project management methods for admin
  async deleteProject(
    id: string,
  ): Promise<{ message: string; success: boolean }> {
    try {
      const project = await this.projectRepo.findOne({ where: { id } });
      if (!project) {
        throw new NotFoundException(
          `Project with ID ${id} not found or has been deleted`,
        );
      }

      // Delete related data in correct order to avoid foreign key constraints
      // 1. Delete interior rooms first (they reference interior)
      await this.projectRepo.query(
        'DELETE FROM interior_room WHERE "interiorId" IN (SELECT id FROM interior WHERE "projectId" = $1)',
        [id],
      );

      // 2. Delete rooms that reference floors
      await this.projectRepo.query(
        'DELETE FROM room WHERE "floorId" IN (SELECT id FROM floor WHERE "projectId" = $1)',
        [id],
      );

      // 3. Delete interiors
      await this.projectRepo.query(
        'DELETE FROM interior WHERE "projectId" = $1',
        [id],
      );

      // 4. Delete exteriors
      await this.projectRepo.query(
        'DELETE FROM exterior WHERE "projectId" = $1',
        [id],
      );

      // 5. Delete floors
      await this.projectRepo.query('DELETE FROM floor WHERE "projectId" = $1', [
        id,
      ]);

      // 6. Delete the project
      await this.projectRepo.delete(id);

      return {
        message: 'Project deleted successfully',
        success: true,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error; // Re-throw NotFoundException as-is
      }
      throw new Error(`Failed to delete project: ${error.message}`);
    }
  }

  async blockProject(
    id: string,
  ): Promise<{ message: string; success: boolean; project?: any }> {
    try {
      const project = await this.projectRepo.findOne({ where: { id } });
      if (!project) {
        throw new NotFoundException(
          `Project with ID ${id} not found or has been deleted`,
        );
      }

      project.status = 'blocked';
      const updatedProject = await this.projectRepo.save(project);

      return {
        message: 'Project blocked successfully',
        success: true,
        project: {
          id: updatedProject.id,
          name: updatedProject.name,
          status: updatedProject.status,
          updatedAt: updatedProject.updatedAt,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error; // Re-throw NotFoundException as-is
      }
      throw new Error(`Failed to block project: ${error.message}`);
    }
  }

  async unblockProject(
    id: string,
  ): Promise<{ message: string; success: boolean; project?: any }> {
    try {
      const project = await this.projectRepo.findOne({ where: { id } });
      if (!project) {
        throw new NotFoundException(
          `Project with ID ${id} not found or has been deleted`,
        );
      }

      project.status = 'active';
      const updatedProject = await this.projectRepo.save(project);

      return {
        message: 'Project unblocked successfully',
        success: true,
        project: {
          id: updatedProject.id,
          name: updatedProject.name,
          status: updatedProject.status,
          updatedAt: updatedProject.updatedAt,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error; // Re-throw NotFoundException as-is
      }
      throw new Error(`Failed to unblock project: ${error.message}`);
    }
  }

  async getProjectMetrics() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Basic counts
    const [totalProjects, activeProjects, completedProjects] =
      await Promise.all([
        this.projectRepo.count(),
        this.projectRepo.count({ where: { status: 'active' } }),
        this.projectRepo.count({ where: { status: 'completed' } }),
      ]);

    // Projects created in different time periods
    const [
      projectsCreatedToday,
      projectsCreatedThisWeek,
      projectsCreatedThisMonth,
    ] = await Promise.all([
      this.projectRepo.count({ where: { createdAt: MoreThanOrEqual(today) } }),
      this.projectRepo.count({
        where: { createdAt: MoreThanOrEqual(weekAgo) },
      }),
      this.projectRepo.count({
        where: { createdAt: MoreThanOrEqual(monthAgo) },
      }),
    ]);

    // Projects by user with user details
    const projectsByUser = await this.projectRepo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.user', 'user')
      .select([
        'user.id as userId',
        'user.name as userName',
        'COUNT(project.id) as count',
        'MAX(project.createdAt) as lastProject',
      ])
      .groupBy('user.id, user.name')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany();

    // Recent projects with user details
    const recentProjects = await this.projectRepo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.user', 'user')
      .select([
        'project.id',
        'project.name',
        'project.status',
        'project.createdAt',
        'user.id as userId',
        'user.name as userName',
      ])
      .orderBy('project.createdAt', 'DESC')
      .limit(10)
      .getRawMany();

    // Projects by type (interior, exterior, both)
    const projectsByType = await this.projectRepo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.interiors', 'interior')
      .leftJoinAndSelect('project.exteriors', 'exterior')
      .select([
        'project.id',
        'COUNT(interior.id) as interiorCount',
        'COUNT(exterior.id) as exteriorCount',
      ])
      .groupBy('project.id')
      .getRawMany();

    // Calculate project types
    let interiorProjects = 0;
    let exteriorProjects = 0;
    let bothProjects = 0;

    projectsByType.forEach((project) => {
      if (project.interiorCount > 0 && project.exteriorCount > 0) {
        bothProjects++;
      } else if (project.interiorCount > 0) {
        interiorProjects++;
      } else if (project.exteriorCount > 0) {
        exteriorProjects++;
      }
    });

    // Growth trends (last 7 days)
    const dailyGrowth: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);
      const count = await this.projectRepo.count({
        where: {
          createdAt: Between(date, nextDate),
        },
      });
      dailyGrowth.push(count);
    }

    return {
      totalProjects,
      projectsCreatedToday,
      projectsCreatedThisWeek,
      projectsCreatedThisMonth,
      activeProjects,
      completedProjects,
      projectsByUser: projectsByUser.map((user) => ({
        userId: user.userId,
        userName: user.userName,
        count: parseInt(user.count),
        lastProject: user.lastProject,
      })),
      projectsByType: {
        interior: interiorProjects,
        exterior: exteriorProjects,
        both: bothProjects,
      },
      recentProjects: recentProjects.map((project) => ({
        id: project.project_id,
        name: project.project_name,
        userId: project.userId,
        userName: project.userName,
        type:
          project.interiorCount > 0 && project.exteriorCount > 0
            ? 'both'
            : project.interiorCount > 0
              ? 'interior'
              : 'exterior',
        createdAt: project.project_createdAt,
        status: project.project_status,
      })),
      projectGrowth: {
        daily: dailyGrowth,
      },
      averageCompletionRate:
        totalProjects > 0 ? (completedProjects / totalProjects) * 100 : 0,
    };
  }

  async countProjectsCreatedAfter(date: Date): Promise<number> {
    return await this.projectRepo.count({
      where: { createdAt: date },
    });
  }
}
