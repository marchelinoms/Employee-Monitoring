import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { User, UserRole } from '../../database/entities/user.entity';
import { RefreshToken } from '../../database/entities/refresh-token.entity';
import { AuditLog, AuditAction } from '../../database/entities/audit-log.entity';
import { LoginDto, TokenResponseDto, UserPayloadDto } from './dto';

@Injectable()
export class AuthService {
  private readonly accessTokenSecret: string;
  private readonly refreshTokenSecret: string;
  private readonly accessTokenExpiry: number = 15 * 60; // 15 minutes
  private readonly refreshTokenExpiry: number = 7 * 24 * 60 * 60; // 7 days

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    private readonly configService: ConfigService,
  ) {
    this.accessTokenSecret = this.configService.get<string>(
      'JWT_ACCESS_SECRET',
      'default_access_secret_change_me',
    );
    this.refreshTokenSecret = this.configService.get<string>(
      'JWT_REFRESH_SECRET',
      'default_refresh_secret_change_me',
    );
  }

  async login(
    dto: LoginDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<TokenResponseDto> {
    const user = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    if (!user) {
      await this.logAudit(AuditAction.LOGIN_FAILED, 'user', undefined, undefined, undefined, ipAddress, userAgent);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is disabled');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      await this.logAudit(AuditAction.LOGIN_FAILED, 'user', user.id, undefined, undefined, ipAddress, userAgent);
      throw new UnauthorizedException('Invalid credentials');
    }

    // Update last login
    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    // Generate tokens
    const tokens = await this.generateTokens(user, ipAddress, userAgent);

    await this.logAudit(AuditAction.LOGIN, 'user', user.id, undefined, undefined, ipAddress, userAgent);

    return tokens;
  }

  async refresh(
    refreshTokenStr: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<TokenResponseDto> {
    const storedToken = await this.refreshTokenRepository.findOne({
      where: {
        token: refreshTokenStr,
        isRevoked: false,
        expiresAt: MoreThan(new Date()),
      },
      relations: ['user'],
    });

    if (!storedToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Revoke old token
    storedToken.isRevoked = true;
    await this.refreshTokenRepository.save(storedToken);

    // Generate new tokens
    return this.generateTokens(storedToken.user, ipAddress, userAgent);
  }

  async logout(userId: string, refreshTokenStr?: string): Promise<void> {
    if (refreshTokenStr) {
      await this.refreshTokenRepository.update(
        { token: refreshTokenStr, userId },
        { isRevoked: true },
      );
    } else {
      // Revoke all tokens for this user
      await this.refreshTokenRepository.update(
        { userId, isRevoked: false },
        { isRevoked: true },
      );
    }

    await this.logAudit(AuditAction.LOGOUT, 'user', userId);
  }

  async validateAccessToken(token: string): Promise<UserPayloadDto> {
    try {
      const payload = jwt.verify(token, this.accessTokenSecret) as UserPayloadDto;
      return payload;
    } catch {
      throw new UnauthorizedException('Invalid access token');
    }
  }

  async createUser(
    email: string,
    password: string,
    role: UserRole = UserRole.EMPLOYEE,
  ): Promise<User> {
    const existingUser = await this.userRepository.findOne({ where: { email } });
    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = this.userRepository.create({
      email,
      passwordHash,
      role,
    });

    const savedUser = await this.userRepository.save(user);
    await this.logAudit(AuditAction.CREATE, 'user', savedUser.id, undefined, { email, role });

    return savedUser;
  }

  private async generateTokens(
    user: User,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<TokenResponseDto> {
    const payload: UserPayloadDto = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, this.accessTokenSecret, {
      expiresIn: this.accessTokenExpiry,
    });

    const refreshTokenStr = uuidv4();
    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + this.refreshTokenExpiry);

    const refreshToken = this.refreshTokenRepository.create({
      token: refreshTokenStr,
      userId: user.id,
      expiresAt,
      ipAddress,
      userAgent,
    });

    await this.refreshTokenRepository.save(refreshToken);

    return {
      accessToken,
      refreshToken: refreshTokenStr,
      expiresIn: this.accessTokenExpiry,
    };
  }

  private async logAudit(
    action: AuditAction,
    entityType: string,
    entityId?: string,
    oldValues?: Record<string, unknown>,
    newValues?: Record<string, unknown>,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    const log = this.auditLogRepository.create({
      action,
      entityType,
      entityId,
      oldValues,
      newValues,
      ipAddress,
      userAgent,
    });
    await this.auditLogRepository.save(log);
  }
}
