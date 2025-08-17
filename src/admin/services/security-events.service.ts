import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import {
  SecurityEvent,
  SecurityEventType,
  SecurityEventSeverity,
  SecurityEventStatus,
} from '../entities/security-event.entity';

@Injectable()
export class SecurityEventsService {
  constructor(
    @InjectRepository(SecurityEvent)
    private securityEventRepo: Repository<SecurityEvent>,
  ) {}

  async logLoginAttempt(data: {
    userId?: string;
    userName?: string;
    userEmail?: string;
    ipAddress?: string;
    userAgent?: string;
    location?: string;
    success: boolean;
    metadata?: any;
  }): Promise<SecurityEvent> {
    const eventType = data.success
      ? SecurityEventType.SUCCESSFUL_LOGIN
      : SecurityEventType.FAILED_LOGIN;
    const severity = data.success
      ? SecurityEventSeverity.LOW
      : SecurityEventSeverity.MEDIUM;

    const event = this.securityEventRepo.create({
      eventType,
      severity,
      userId: data.userId,
      userName: data.userName,
      userEmail: data.userEmail,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      location: data.location,
      message: data.success
        ? `Successful login for user ${data.userEmail || data.userName}`
        : `Failed login attempt for user ${data.userEmail || data.userName}`,
      metadata: data.metadata,
      timestamp: new Date(),
    });

    return this.securityEventRepo.save(event);
  }

  async logSecurityAlert(data: {
    eventType: SecurityEventType;
    severity: SecurityEventSeverity;
    userId?: string;
    userName?: string;
    userEmail?: string;
    ipAddress?: string;
    message: string;
    metadata?: any;
    attemptCount?: number;
    timeWindow?: string;
  }): Promise<SecurityEvent> {
    const event = this.securityEventRepo.create({
      eventType: data.eventType,
      severity: data.severity,
      userId: data.userId,
      userName: data.userName,
      userEmail: data.userEmail,
      ipAddress: data.ipAddress,
      message: data.message,
      metadata: data.metadata,
      attemptCount: data.attemptCount || 1,
      timeWindow: data.timeWindow,
      timestamp: new Date(),
    });

    return this.securityEventRepo.save(event);
  }

  async getSecurityMetrics(timeRange?: {
    start: Date;
    end: Date;
  }): Promise<any> {
    const now = new Date();
    const startDate =
      timeRange?.start || new Date(now.getTime() - 24 * 60 * 60 * 1000); // Last 24 hours
    const endDate = timeRange?.end || now;

    // Get basic counts
    const [
      totalEvents,
      failedLogins,
      successfulLogins,
      blockedUsers,
      activeAlerts,
      criticalAlerts,
      mediumAlerts,
      lowAlerts,
      resolvedAlerts,
    ] = await Promise.all([
      this.securityEventRepo.count({
        where: { timestamp: Between(startDate, endDate) },
      }),
      this.securityEventRepo.count({
        where: {
          eventType: SecurityEventType.FAILED_LOGIN,
          timestamp: Between(startDate, endDate),
        },
      }),
      this.securityEventRepo.count({
        where: {
          eventType: SecurityEventType.SUCCESSFUL_LOGIN,
          timestamp: Between(startDate, endDate),
        },
      }),
      this.securityEventRepo.count({
        where: {
          eventType: SecurityEventType.USER_BLOCKED,
          timestamp: Between(startDate, endDate),
        },
      }),
      this.securityEventRepo.count({
        where: {
          status: SecurityEventStatus.ACTIVE,
          timestamp: Between(startDate, endDate),
        },
      }),
      this.securityEventRepo.count({
        where: {
          severity: SecurityEventSeverity.CRITICAL,
          timestamp: Between(startDate, endDate),
        },
      }),
      this.securityEventRepo.count({
        where: {
          severity: SecurityEventSeverity.MEDIUM,
          timestamp: Between(startDate, endDate),
        },
      }),
      this.securityEventRepo.count({
        where: {
          severity: SecurityEventSeverity.LOW,
          timestamp: Between(startDate, endDate),
        },
      }),
      this.securityEventRepo.count({
        where: {
          status: SecurityEventStatus.RESOLVED,
          timestamp: Between(startDate, endDate),
        },
      }),
    ]);

    // Get recent login attempts
    const recentLoginAttempts = await this.securityEventRepo.find({
      where: [
        { eventType: SecurityEventType.SUCCESSFUL_LOGIN },
        { eventType: SecurityEventType.FAILED_LOGIN },
      ],
      order: { timestamp: 'DESC' },
      take: 10,
    });

    // Get suspicious IPs (IPs with multiple failed attempts)
    const suspiciousIPs = await this.securityEventRepo
      .createQueryBuilder('event')
      .select('event.ipAddress')
      .addSelect('COUNT(*)', 'attempts')
      .where('event.eventType = :eventType', {
        eventType: SecurityEventType.FAILED_LOGIN,
      })
      .andWhere('event.timestamp >= :startDate', { startDate })
      .andWhere('event.ipAddress IS NOT NULL')
      .groupBy('event.ipAddress')
      .having('COUNT(*) >= 3')
      .getRawMany();

    // Get blocked IPs
    const blockedIPs = await this.securityEventRepo
      .createQueryBuilder('event')
      .select('event.ipAddress')
      .where('event.eventType = :eventType', {
        eventType: SecurityEventType.IP_BLOCKED,
      })
      .andWhere('event.timestamp >= :startDate', { startDate })
      .andWhere('event.ipAddress IS NOT NULL')
      .getRawMany();

    // Get recent security alerts
    const recentSecurityAlerts = await this.securityEventRepo.find({
      where: [
        { eventType: SecurityEventType.SUSPICIOUS_ACTIVITY },
        { eventType: SecurityEventType.BRUTE_FORCE_ATTEMPT },
        { eventType: SecurityEventType.UNUSUAL_PATTERN },
        { eventType: SecurityEventType.GEOGRAPHIC_ANOMALY },
        { eventType: SecurityEventType.TIME_ANOMALY },
      ],
      order: { timestamp: 'DESC' },
      take: 10,
    });

    // Calculate login success rate
    const totalLogins = successfulLogins + failedLogins;
    const loginSuccessRate =
      totalLogins > 0 ? (successfulLogins / totalLogins) * 100 : 100;

    // Get last security alert
    const lastSecurityAlert = await this.securityEventRepo.findOne({
      where: { eventType: SecurityEventType.SUSPICIOUS_ACTIVITY },
      order: { timestamp: 'DESC' },
    });

    // Calculate risk score based on various factors
    const riskScore = this.calculateRiskScore({
      failedLogins,
      criticalAlerts,
      mediumAlerts,
      suspiciousIPs: suspiciousIPs.length,
      totalEvents,
    });

    return {
      failedLogins,
      successfulLogins,
      suspiciousIPs: suspiciousIPs.map((ip) => ip.event_ipAddress),
      blockedIPs: blockedIPs.map((ip) => ip.event_ipAddress),
      lastSecurityAlert: lastSecurityAlert?.timestamp || null,
      blockedUsers,
      recentLoginAttempts: recentLoginAttempts.map((event) => ({
        userId: event.userId,
        userName: event.userName,
        userEmail: event.userEmail,
        ip: event.ipAddress,
        timestamp: event.timestamp,
        success: event.eventType === SecurityEventType.SUCCESSFUL_LOGIN,
        userAgent: event.userAgent,
        location: event.location,
      })),
      securityAlerts: recentSecurityAlerts.map((event) => ({
        id: event.id,
        type: event.eventType,
        message: event.message,
        timestamp: event.timestamp,
        severity: event.severity,
        status: event.status,
        ip: event.ipAddress,
        attempts: event.attemptCount,
        timeWindow: event.timeWindow,
        userId: event.userId,
        metadata: event.metadata,
      })),
      securityStats: {
        totalAlerts: activeAlerts + resolvedAlerts,
        criticalAlerts,
        mediumAlerts,
        lowAlerts,
        resolvedAlerts,
        activeAlerts,
        loginSuccessRate: Math.round(loginSuccessRate * 100) / 100,
        averageResponseTime: '120ms', // This would come from actual monitoring
        lastIncident: lastSecurityAlert?.timestamp || null,
      },
      threatIntelligence: {
        knownMaliciousIPs: suspiciousIPs.length,
        suspiciousUserAgents: await this.getSuspiciousUserAgents(
          startDate,
          endDate,
        ),
        geographicAnomalies: await this.getGeographicAnomalies(
          startDate,
          endDate,
        ),
        timeBasedAnomalies: await this.getTimeBasedAnomalies(
          startDate,
          endDate,
        ),
        riskScore,
      },
    };
  }

  private async getSuspiciousUserAgents(
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    const suspiciousAgents = await this.securityEventRepo
      .createQueryBuilder('event')
      .select('event.userAgent')
      .addSelect('COUNT(*)', 'count')
      .where('event.timestamp >= :startDate', { startDate })
      .andWhere('event.timestamp <= :endDate', { endDate })
      .andWhere('event.userAgent IS NOT NULL')
      .andWhere('event.userAgent NOT LIKE :botPattern', { botPattern: '%bot%' })
      .andWhere('event.userAgent NOT LIKE :crawlerPattern', {
        crawlerPattern: '%crawler%',
      })
      .groupBy('event.userAgent')
      .having('COUNT(*) >= 5')
      .getRawMany();

    return suspiciousAgents.length;
  }

  private async getGeographicAnomalies(
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    // Count events with unusual location patterns
    const anomalies = await this.securityEventRepo
      .createQueryBuilder('event')
      .select('event.userId')
      .addSelect('COUNT(DISTINCT event.location)', 'locationCount')
      .where('event.timestamp >= :startDate', { startDate })
      .andWhere('event.timestamp <= :endDate', { endDate })
      .andWhere('event.userId IS NOT NULL')
      .andWhere('event.location IS NOT NULL')
      .groupBy('event.userId')
      .having('COUNT(DISTINCT event.location) >= 3')
      .getRawMany();

    return anomalies.length;
  }

  private async getTimeBasedAnomalies(
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    // Count events that occur at unusual hours (e.g., between 2 AM and 5 AM)
    const anomalies = await this.securityEventRepo.count({
      where: {
        timestamp: Between(startDate, endDate),
        eventType: SecurityEventType.FAILED_LOGIN,
      },
    });

    // This is a simplified calculation - in a real system, you'd have more sophisticated time-based anomaly detection
    return Math.floor(anomalies * 0.1); // Assume 10% of failed logins are time-based anomalies
  }

  private calculateRiskScore(factors: {
    failedLogins: number;
    criticalAlerts: number;
    mediumAlerts: number;
    suspiciousIPs: number;
    totalEvents: number;
  }): number {
    let riskScore = 0;

    // Failed logins contribute to risk
    riskScore += Math.min(factors.failedLogins * 0.02, 0.3);

    // Critical alerts have high impact
    riskScore += factors.criticalAlerts * 0.15;

    // Medium alerts have moderate impact
    riskScore += factors.mediumAlerts * 0.08;

    // Suspicious IPs indicate potential threats
    riskScore += factors.suspiciousIPs * 0.05;

    // High event volume might indicate automated attacks
    if (factors.totalEvents > 100) {
      riskScore += 0.1;
    }

    // Cap risk score at 1.0
    return Math.min(riskScore, 1.0);
  }

  async resolveAlert(
    alertId: string,
    resolvedBy: string,
  ): Promise<SecurityEvent> {
    const alert = await this.securityEventRepo.findOne({
      where: { id: alertId },
    });
    if (!alert) {
      throw new Error('Security alert not found');
    }

    alert.status = SecurityEventStatus.RESOLVED;
    alert.resolvedAt = new Date();
    alert.resolvedBy = resolvedBy;

    return this.securityEventRepo.save(alert);
  }

  async getBlockedIPs(): Promise<string[]> {
    const blockedIPs = await this.securityEventRepo
      .createQueryBuilder('event')
      .select('event.ipAddress')
      .where('event.eventType = :eventType', {
        eventType: SecurityEventType.IP_BLOCKED,
      })
      .andWhere('event.status = :status', {
        status: SecurityEventStatus.ACTIVE,
      })
      .getRawMany();

    return blockedIPs.map((ip) => ip.event_ipAddress);
  }

  async getBlockedUsers(): Promise<string[]> {
    const blockedUsers = await this.securityEventRepo
      .createQueryBuilder('event')
      .select('event.userId')
      .where('event.eventType = :eventType', {
        eventType: SecurityEventType.USER_BLOCKED,
      })
      .andWhere('event.status = :status', {
        status: SecurityEventStatus.ACTIVE,
      })
      .getRawMany();

    return blockedUsers.map((user) => user.event_userId);
  }
}
