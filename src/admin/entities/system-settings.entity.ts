import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('system_settings')
export class SystemSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: true })
  allowUserRegistration: boolean;

  @Column({ default: true })
  allowOAuthLogin: boolean;

  @Column({ default: true })
  allowEmailLogin: boolean;

  @Column({ default: true })
  allowProjectCreation: boolean;

  @Column({ default: true })
  allowChatFeatures: boolean;

  @Column({ default: 50 })
  maxProjectsPerUser: number;

  @Column({ default: 10 })
  maxFileUploadSize: number;

  @Column({ default: 100 })
  apiRateLimit: number;

  @Column({ default: false })
  maintenanceMode: boolean;

  @Column({
    type: 'text',
    default: 'System is under maintenance. Please try again later.',
  })
  maintenanceMessage: string;

  @Column({ default: false })
  showAnnouncement: boolean;

  @Column({
    type: 'text',
    default: 'Welcome to Maya AI! New features coming soon.',
  })
  systemAnnouncement: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

