import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, FindOptionsWhere } from 'typeorm';
import { Employee, EmployeeStatus } from '../../database/entities/employee.entity';
import { User, UserRole } from '../../database/entities/user.entity';
import { AuditLog, AuditAction } from '../../database/entities/audit-log.entity';
import { AuthService } from '../auth/auth.service';
import {
  CreateEmployeeDto,
  UpdateEmployeeDto,
  EmployeeQueryDto,
  EmployeeResponseDto,
  PaginatedEmployeesDto,
} from './dto';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    private readonly authService: AuthService,
  ) {}

  async create(dto: CreateEmployeeDto, actorId?: string): Promise<EmployeeResponseDto> {
    // Check for duplicate employee code
    const existingCode = await this.employeeRepository.findOne({
      where: { employeeCode: dto.employeeCode },
    });
    if (existingCode) {
      throw new ConflictException('Employee code already exists');
    }

    // Create user account
    const user = await this.authService.createUser(
      dto.email,
      dto.password,
      dto.role ?? UserRole.EMPLOYEE,
    );

    // Create employee
    const employee = this.employeeRepository.create({
      employeeCode: dto.employeeCode,
      firstName: dto.firstName,
      lastName: dto.lastName,
      phoneNumber: dto.phoneNumber,
      dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
      joinDate: new Date(dto.joinDate),
      position: dto.position,
      departmentId: dto.departmentId,
      userId: user.id,
    });

    const savedEmployee = await this.employeeRepository.save(employee);

    await this.logAudit(
      AuditAction.CREATE,
      'employee',
      savedEmployee.id,
      undefined,
      { ...dto, password: '[REDACTED]' },
      actorId,
    );

    return this.toResponseDto(savedEmployee, user);
  }

  async findAll(query: EmployeeQueryDto): Promise<PaginatedEmployeesDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: FindOptionsWhere<Employee> = {};

    if (query.departmentId) {
      where.departmentId = query.departmentId;
    }

    if (query.status) {
      where.status = query.status;
    }

    let queryBuilder = this.employeeRepository
      .createQueryBuilder('employee')
      .leftJoinAndSelect('employee.user', 'user')
      .leftJoinAndSelect('employee.department', 'department');

    if (query.search) {
      queryBuilder = queryBuilder.andWhere(
        '(employee.firstName LIKE :search OR employee.lastName LIKE :search OR employee.employeeCode LIKE :search OR user.email LIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query.departmentId) {
      queryBuilder = queryBuilder.andWhere('employee.departmentId = :departmentId', {
        departmentId: query.departmentId,
      });
    }

    if (query.status) {
      queryBuilder = queryBuilder.andWhere('employee.status = :status', {
        status: query.status,
      });
    }

    const [employees, total] = await queryBuilder
      .skip(skip)
      .take(limit)
      .orderBy('employee.createdAt', 'DESC')
      .getManyAndCount();

    return {
      items: employees.map((emp) => this.toResponseDto(emp, emp.user)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<EmployeeResponseDto> {
    const employee = await this.employeeRepository.findOne({
      where: { id },
      relations: ['user', 'department'],
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return this.toResponseDto(employee, employee.user);
  }

  async findByUserId(userId: string): Promise<EmployeeResponseDto> {
    const employee = await this.employeeRepository.findOne({
      where: { userId },
      relations: ['user', 'department'],
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return this.toResponseDto(employee, employee.user);
  }

  async update(
    id: string,
    dto: UpdateEmployeeDto,
    actorId?: string,
  ): Promise<EmployeeResponseDto> {
    const employee = await this.employeeRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const oldValues = { ...employee };

    // Check for duplicate employee code if changing
    if (dto.employeeCode && dto.employeeCode !== employee.employeeCode) {
      const existingCode = await this.employeeRepository.findOne({
        where: { employeeCode: dto.employeeCode },
      });
      if (existingCode) {
        throw new ConflictException('Employee code already exists');
      }
      employee.employeeCode = dto.employeeCode;
    }

    // Update employee fields
    if (dto.firstName) employee.firstName = dto.firstName;
    if (dto.lastName) employee.lastName = dto.lastName;
    if (dto.phoneNumber !== undefined) employee.phoneNumber = dto.phoneNumber;
    if (dto.dateOfBirth) employee.dateOfBirth = new Date(dto.dateOfBirth);
    if (dto.joinDate) employee.joinDate = new Date(dto.joinDate);
    if (dto.position !== undefined) employee.position = dto.position;
    if (dto.departmentId !== undefined) employee.departmentId = dto.departmentId;
    if (dto.status) employee.status = dto.status;

    // Update user role if provided
    if (dto.role && employee.user) {
      employee.user.role = dto.role;
      await this.userRepository.save(employee.user);
    }

    const savedEmployee = await this.employeeRepository.save(employee);

    await this.logAudit(
      AuditAction.UPDATE,
      'employee',
      id,
      oldValues,
      { ...dto, password: dto.password ? '[REDACTED]' : undefined },
      actorId,
    );

    return this.toResponseDto(savedEmployee, employee.user);
  }

  async deactivate(id: string, actorId?: string): Promise<void> {
    const employee = await this.employeeRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    employee.status = EmployeeStatus.INACTIVE;
    if (employee.user) {
      employee.user.isActive = false;
      await this.userRepository.save(employee.user);
    }

    await this.employeeRepository.save(employee);

    await this.logAudit(AuditAction.UPDATE, 'employee', id, { status: 'active' }, { status: 'inactive' }, actorId);
  }

  async activate(id: string, actorId?: string): Promise<void> {
    const employee = await this.employeeRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    employee.status = EmployeeStatus.ACTIVE;
    if (employee.user) {
      employee.user.isActive = true;
      await this.userRepository.save(employee.user);
    }

    await this.employeeRepository.save(employee);

    await this.logAudit(AuditAction.UPDATE, 'employee', id, { status: 'inactive' }, { status: 'active' }, actorId);
  }

  private toResponseDto(employee: Employee, user?: User): EmployeeResponseDto {
    return {
      id: employee.id,
      employeeCode: employee.employeeCode,
      firstName: employee.firstName,
      lastName: employee.lastName,
      fullName: `${employee.firstName} ${employee.lastName}`,
      email: user?.email ?? '',
      phoneNumber: employee.phoneNumber,
      dateOfBirth: employee.dateOfBirth,
      joinDate: employee.joinDate,
      status: employee.status,
      position: employee.position,
      departmentId: employee.departmentId,
      departmentName: employee.department?.name,
      role: user?.role ?? UserRole.EMPLOYEE,
      createdAt: employee.createdAt,
      updatedAt: employee.updatedAt,
    };
  }

  private async logAudit(
    action: AuditAction,
    entityType: string,
    entityId?: string,
    oldValues?: Record<string, unknown>,
    newValues?: Record<string, unknown>,
    actorId?: string,
  ): Promise<void> {
    const log = this.auditLogRepository.create({
      action,
      entityType,
      entityId,
      oldValues,
      newValues,
      actorId,
    });
    await this.auditLogRepository.save(log);
  }
}
