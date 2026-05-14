import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../../database/entities/department.entity';
import {
  CreateDepartmentDto,
  UpdateDepartmentDto,
  DepartmentResponseDto,
} from './departments.dto';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
  ) {}

  async create(dto: CreateDepartmentDto): Promise<DepartmentResponseDto> {
    const existing = await this.departmentRepository.findOne({
      where: { code: dto.code },
    });
    if (existing) {
      throw new ConflictException('Department code already exists');
    }

    const department = this.departmentRepository.create(dto);
    const saved = await this.departmentRepository.save(department);
    return this.toResponseDto(saved);
  }

  async findAll(): Promise<DepartmentResponseDto[]> {
    const departments = await this.departmentRepository.find({
      relations: ['employees'],
      order: { name: 'ASC' },
    });
    return departments.map((dept) => this.toResponseDto(dept));
  }

  async findOne(id: string): Promise<DepartmentResponseDto> {
    const department = await this.departmentRepository.findOne({
      where: { id },
      relations: ['employees'],
    });
    if (!department) {
      throw new NotFoundException('Department not found');
    }
    return this.toResponseDto(department);
  }

  async update(id: string, dto: UpdateDepartmentDto): Promise<DepartmentResponseDto> {
    const department = await this.departmentRepository.findOne({ where: { id } });
    if (!department) {
      throw new NotFoundException('Department not found');
    }

    if (dto.code && dto.code !== department.code) {
      const existing = await this.departmentRepository.findOne({
        where: { code: dto.code },
      });
      if (existing) {
        throw new ConflictException('Department code already exists');
      }
    }

    Object.assign(department, dto);
    const saved = await this.departmentRepository.save(department);
    return this.toResponseDto(saved);
  }

  async deactivate(id: string): Promise<void> {
    const department = await this.departmentRepository.findOne({ where: { id } });
    if (!department) {
      throw new NotFoundException('Department not found');
    }
    department.isActive = false;
    await this.departmentRepository.save(department);
  }

  private toResponseDto(department: Department): DepartmentResponseDto {
    return {
      id: department.id,
      code: department.code,
      name: department.name,
      description: department.description,
      isActive: department.isActive,
      employeeCount: department.employees?.length ?? 0,
      createdAt: department.createdAt,
      updatedAt: department.updatedAt,
    };
  }
}
