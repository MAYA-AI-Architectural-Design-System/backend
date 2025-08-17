import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum SecurityEventType {
  LOGIN_ATTEMPT = 'login_attempt',
  FAILED_LOGIN = 'failed_login',
  SUCCESSFUL_LOGIN = 'successful_login',
  SUSPICIOUS_ACTIVITY = 'suspicious_activity',
  BRUTE_FORCE_ATTEMPT = 'brute_force_attempt',
  IP_BLOCKED = 'ip_blocked',
  USER_BLOCKED = 'user_blocked',
  UNUSUAL_PATTERN = 'unusual_pattern',
  GEOGRAPHIC_ANOMALY = 'geographic_anomaly',
  TIME_ANOMALY = 'time_anomaly',
}

export enum SecurityEventSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum SecurityEventStatus {
  ACTIVE = 'active',
  RESOLVED = 'resolved',
  IGNORED = 'ignored',
}

@Entity('security_events')
@Index(['userId', 'timestamp'])
@Index(['ipAddress', 'timestamp'])
@Index(['eventType', 'timestamp'])
@Index(['severity', 'status'])
export class SecurityEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: SecurityEventType,
    default: SecurityEventType.LOGIN_ATTEMPT,
  })
  eventType: SecurityEventType;

  @Column({
    type: 'enum',
    enum: SecurityEventSeverity,
    default: SecurityEventSeverity.LOW,
  })
  severity: SecurityEventSeverity;

  @Column({
    type: 'enum',
    enum: SecurityEventStatus,
    default: SecurityEventStatus.ACTIVE,
  })
  status: SecurityEventStatus;

  @Column({ nullable: true })
  userId?: string;

  @Column({ nullable: true })
  userName?: string;

  @Column({ nullable: true })
  userEmail?: string;

  @Column({ nullable: true })
  ipAddress?: string;

  @Column({ nullable: true })
  userAgent?: string;

  @Column({ nullable: true })
  location?: string;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: any;

  @Column({ default: 1 })
  attemptCount: number;

  @Column({ nullable: true })
  timeWindow?: string; // e.g., "15 minutes", "1 hour"

  @CreateDateColumn()
  timestamp: Date;

  @Column({ nullable: true })
  resolvedAt?: Date;

  @Column({ nullable: true })
  resolvedBy?: string;
}

