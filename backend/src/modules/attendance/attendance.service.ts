import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Attendance, AttendanceStatus } from '../../database/entities/attendance.entity';
import { AttendancePhoto } from '../../database/entities/attendance-photo.entity';
import { Employee } from '../../database/entities/employee.entity';
import { AuditLog, AuditAction } from '../../database/entities/audit-log.entity';
import { FilesService } from '../files/files.service';
import {
  CreateAttendanceDto,
  CheckOutDto,
  AttendanceQueryDto,
  AttendanceResponseDto,
  PaginatedAttendanceDto,
  AttendanceSummaryDto,
} from './dto';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    @InjectRepository(AttendancePhoto)
    private readonly photoRepository: Repository<AttendancePhoto>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    private readonly filesService: FilesService,
  ) {}

  async checkIn(
    userId: string,
    dto: CreateAttendanceDto,
    photoFile?: Express.Multer.File,
  ): Promise<AttendanceResponseDto> {
    // Get employee by user ID
    const employee = await this.employeeRepository.findOne({
      where: { userId },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Check if already checked in today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingAttendance = await this.attendanceRepository.findOne({
      where: {
        employeeId: employee.id,
        attendanceDate: today,
      },
    });

    if (existingAttendance) {
      throw new BadRequestException('Already checked in today');
    }

    // Create attendance record
    const now = new Date();
    const attendance = this.attendanceRepository.create({
      employeeId: employee.id,
      attendanceDate: today,
      checkInAt: now,
      serverReceivedAt: now,
      status: AttendanceStatus.PRESENT,
      notes: dto.notes,
      workLocation: dto.workLocation,
    });

    const savedAttendance = await this.attendanceRepository.save(attendance);

    // Handle photo upload
    if (photoFile) {
      const fileInfo = await this.filesService.saveFile(photoFile, 'attendance');
      const photo = this.photoRepository.create({
        attendanceId: savedAttendance.id,
        originalFilename: fileInfo.originalFilename,
        storagePath: fileInfo.storagePath,
        mimeType: fileInfo.mimeType,
        fileSize: fileInfo.fileSize,
      });
      await this.photoRepository.save(photo);
    }

    await this.logAudit(AuditAction.CREATE, 'attendance', savedAttendance.id, undefined, {
      employeeId: employee.id,
      checkInAt: now.toISOString(),
    });

    return this.findOne(savedAttendance.id);
  }

  async checkOut(
    userId: string,
    dto?: CheckOutDto,
  ): Promise<AttendanceResponseDto> {
    const employee = await this.employeeRepository.findOne({
      where: { userId },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Find today's attendance
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await this.attendanceRepository.findOne({
      where: {
        employeeId: employee.id,
        attendanceDate: today,
      },
    });

    if (!attendance) {
      throw new BadRequestException('No check-in record found for today');
    }

    if (attendance.checkOutAt) {
      throw new BadRequestException('Already checked out today');
    }

    attendance.checkOutAt = new Date();
    if (dto?.notes) {
      attendance.notes = attendance.notes
        ? `${attendance.notes}\n[Check-out] ${dto.notes}`
        : dto.notes;
    }

    await this.attendanceRepository.save(attendance);

    await this.logAudit(AuditAction.UPDATE, 'attendance', attendance.id, undefined, {
      checkOutAt: attendance.checkOutAt.toISOString(),
    });

    return this.findOne(attendance.id);
  }

  async uploadPhoto(
    userId: string,
    attendanceId: string,
    photoFile: Express.Multer.File,
  ): Promise<AttendanceResponseDto> {
    const employee = await this.employeeRepository.findOne({
      where: { userId },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const attendance = await this.attendanceRepository.findOne({
      where: { id: attendanceId },
    });

    if (!attendance) {
      throw new NotFoundException('Attendance not found');
    }

    // Employees can only upload to their own attendance
    if (attendance.employeeId !== employee.id) {
      throw new ForbiddenException('Cannot upload photo to another employee\'s attendance');
    }

    const fileInfo = await this.filesService.saveFile(photoFile, 'attendance');
    const photo = this.photoRepository.create({
      attendanceId: attendance.id,
      originalFilename: fileInfo.originalFilename,
      storagePath: fileInfo.storagePath,
      mimeType: fileInfo.mimeType,
      fileSize: fileInfo.fileSize,
    });
    await this.photoRepository.save(photo);

    return this.findOne(attendanceId);
  }

  async findAll(query: AttendanceQueryDto): Promise<PaginatedAttendanceDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    let queryBuilder = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.employee', 'employee')
      .leftJoinAndSelect('attendance.photos', 'photos')
      .leftJoinAndSelect('employee.department', 'department');

    if (query.employeeId) {
      queryBuilder = queryBuilder.andWhere('attendance.employeeId = :employeeId', {
        employeeId: query.employeeId,
      });
    }

    if (query.departmentId) {
      queryBuilder = queryBuilder.andWhere('employee.departmentId = :departmentId', {
        departmentId: query.departmentId,
      });
    }

    if (query.date) {
      queryBuilder = queryBuilder.andWhere('attendance.attendanceDate = :date', {
        date: query.date,
      });
    }

    if (query.startDate && query.endDate) {
      queryBuilder = queryBuilder.andWhere(
        'attendance.attendanceDate BETWEEN :startDate AND :endDate',
        { startDate: query.startDate, endDate: query.endDate },
      );
    } else if (query.startDate) {
      queryBuilder = queryBuilder.andWhere('attendance.attendanceDate >= :startDate', {
        startDate: query.startDate,
      });
    } else if (query.endDate) {
      queryBuilder = queryBuilder.andWhere('attendance.attendanceDate <= :endDate', {
        endDate: query.endDate,
      });
    }

    if (query.status) {
      queryBuilder = queryBuilder.andWhere('attendance.status = :status', {
        status: query.status,
      });
    }

    const [attendances, total] = await queryBuilder
      .skip(skip)
      .take(limit)
      .orderBy('attendance.attendanceDate', 'DESC')
      .addOrderBy('attendance.checkInAt', 'DESC')
      .getManyAndCount();

    return {
      items: attendances.map((att) => this.toResponseDto(att)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findMyAttendance(
    userId: string,
    query: AttendanceQueryDto,
  ): Promise<PaginatedAttendanceDto> {
    const employee = await this.employeeRepository.findOne({
      where: { userId },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return this.findAll({ ...query, employeeId: employee.id });
  }

  async findOne(id: string): Promise<AttendanceResponseDto> {
    const attendance = await this.attendanceRepository.findOne({
      where: { id },
      relations: ['employee', 'photos'],
    });

    if (!attendance) {
      throw new NotFoundException('Attendance not found');
    }

    return this.toResponseDto(attendance);
  }

  async getTodayStatus(userId: string): Promise<AttendanceResponseDto | null> {
    const employee = await this.employeeRepository.findOne({
      where: { userId },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await this.attendanceRepository.findOne({
      where: {
        employeeId: employee.id,
        attendanceDate: today,
      },
      relations: ['employee', 'photos'],
    });

    return attendance ? this.toResponseDto(attendance) : null;
  }

  async getSummary(
    startDate: string,
    endDate: string,
    departmentId?: string,
  ): Promise<AttendanceSummaryDto> {
    let queryBuilder = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoin('attendance.employee', 'employee')
      .where('attendance.attendanceDate BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });

    if (departmentId) {
      queryBuilder = queryBuilder.andWhere('employee.departmentId = :departmentId', {
        departmentId,
      });
    }

    const result = await queryBuilder
      .select('attendance.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('attendance.status')
      .getRawMany();

    const summary: AttendanceSummaryDto = {
      totalPresent: 0,
      totalAbsent: 0,
      totalLeave: 0,
      totalSick: 0,
      period: `${startDate} to ${endDate}`,
    };

    result.forEach((row) => {
      const count = parseInt(row.count, 10);
      switch (row.status) {
        case AttendanceStatus.PRESENT:
          summary.totalPresent = count;
          break;
        case AttendanceStatus.ABSENT:
          summary.totalAbsent = count;
          break;
        case AttendanceStatus.LEAVE:
          summary.totalLeave = count;
          break;
        case AttendanceStatus.SICK:
          summary.totalSick = count;
          break;
      }
    });

    return summary;
  }

  private toResponseDto(attendance: Attendance): AttendanceResponseDto {
    return {
      id: attendance.id,
      employeeId: attendance.employeeId,
      employeeName: attendance.employee
        ? `${attendance.employee.firstName} ${attendance.employee.lastName}`
        : '',
      employeeCode: attendance.employee?.employeeCode ?? '',
      attendanceDate: attendance.attendanceDate,
      checkInAt: attendance.checkInAt,
      checkOutAt: attendance.checkOutAt,
      status: attendance.status,
      notes: attendance.notes,
      workLocation: attendance.workLocation,
      photos: (attendance.photos ?? []).map((photo) => ({
        id: photo.id,
        originalFilename: photo.originalFilename,
        url: this.filesService.getFileUrl(photo.storagePath),
        uploadedAt: photo.uploadedAt,
      })),
      createdAt: attendance.createdAt,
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
