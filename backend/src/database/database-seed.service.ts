import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import {
  AuditAction,
  AuditLog,
  Department,
  Employee,
  User,
  UserRole,
} from './entities';

@Injectable()
export class DatabaseSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseSeedService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.isSeedingEnabled()) {
      return;
    }

    await this.seedDefaults();
  }

  private isSeedingEnabled(): boolean {
    const configured = this.configService.get<string>('seed.enabled');

    if (configured === undefined) {
      return this.configService.get<string>('app.nodeEnv', 'development') === 'development';
    }

    return configured.toLowerCase() === 'true';
  }

  private async seedDefaults(): Promise<void> {
    const department = await this.ensureDepartment();
    const adminUser = await this.ensureUser({
      email: this.configService.get<string>('seed.adminEmail', 'admin@local.test'),
      password: this.configService.get<string>('seed.adminPassword', 'Admin123!'),
      role: UserRole.ADMIN,
    });

    const employeeUser = await this.ensureUser({
      email: this.configService.get<string>('seed.employeeEmail', 'employee@local.test'),
      password: this.configService.get<string>('seed.employeePassword', 'Employee123!'),
      role: UserRole.EMPLOYEE,
    });

    await this.ensureEmployee({
      user: employeeUser,
      departmentId: department.id,
      employeeCode: this.configService.get<string>('seed.employeeCode', 'EMP-001'),
      firstName: this.configService.get<string>('seed.employeeFirstName', 'John'),
      lastName: this.configService.get<string>('seed.employeeLastName', 'Doe'),
      phoneNumber: this.configService.get<string>('seed.employeePhoneNumber', '+62-811-0000-0001'),
      joinDate: this.configService.get<string>('seed.employeeJoinDate', '2025-01-02'),
      position: this.configService.get<string>('seed.employeePosition', 'Software Engineer'),
    });

    this.logger.log(`Seed data ready. Admin login: ${adminUser.email}, employee login: ${employeeUser.email}`);
  }

  private async ensureDepartment(): Promise<Department> {
    const code = this.configService.get<string>('seed.departmentCode', 'ENG');
    const existingDepartment = await this.departmentRepository.findOne({
      where: { code },
    });

    if (existingDepartment) {
      return existingDepartment;
    }

    const department = this.departmentRepository.create({
      code,
      name: this.configService.get<string>('seed.departmentName', 'Engineering'),
      description: this.configService.get<string>('seed.departmentDescription', 'Default seeded department for local development'),
      isActive: true,
    });

    const savedDepartment = await this.departmentRepository.save(department);
    await this.writeAuditLog(AuditAction.CREATE, 'department', savedDepartment.id, {
      code: savedDepartment.code,
      name: savedDepartment.name,
    });

    return savedDepartment;
  }

  private async ensureUser(input: {
    email: string;
    password: string;
    role: UserRole;
  }): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { email: input.email },
    });

    if (existingUser) {
      return existingUser;
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = this.userRepository.create({
      email: input.email,
      passwordHash,
      role: input.role,
      isActive: true,
    });

    const savedUser = await this.userRepository.save(user);
    await this.writeAuditLog(AuditAction.CREATE, 'user', savedUser.id, {
      email: savedUser.email,
      role: savedUser.role,
      seeded: true,
    });

    return savedUser;
  }

  private async ensureEmployee(input: {
    user: User;
    departmentId: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    joinDate: string;
    position: string;
  }): Promise<Employee> {
    const existingEmployee = await this.employeeRepository.findOne({
      where: [
        { employeeCode: input.employeeCode },
        { userId: input.user.id },
      ],
    });

    if (existingEmployee) {
      return existingEmployee;
    }

    const employee = this.employeeRepository.create({
      employeeCode: input.employeeCode,
      firstName: input.firstName,
      lastName: input.lastName,
      phoneNumber: input.phoneNumber,
      joinDate: new Date(input.joinDate),
      position: input.position,
      departmentId: input.departmentId,
      userId: input.user.id,
    });

    const savedEmployee = await this.employeeRepository.save(employee);
    await this.writeAuditLog(AuditAction.CREATE, 'employee', savedEmployee.id, {
      employeeCode: savedEmployee.employeeCode,
      userId: savedEmployee.userId,
      seeded: true,
    });

    return savedEmployee;
  }

  private async writeAuditLog(
    action: AuditAction,
    entityType: string,
    entityId: string,
    newValues: Record<string, unknown>,
  ): Promise<void> {
    const log = this.auditLogRepository.create({
      action,
      entityType,
      entityId,
      newValues,
    });

    await this.auditLogRepository.save(log);
  }
}