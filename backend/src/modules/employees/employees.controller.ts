import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { EmployeesService } from './employees.service';
import {
  CreateEmployeeDto,
  UpdateEmployeeDto,
  EmployeeQueryDto,
  EmployeeResponseDto,
  PaginatedEmployeesDto,
} from './dto';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles, CurrentUser } from '../../common/decorators';
import { UserRole } from '../../database/entities/user.entity';
import { UserPayloadDto } from '../auth/dto';

@ApiTags('Employees')
@ApiBearerAuth()
@Controller('employees')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create new employee (HR/Admin only)' })
  @ApiResponse({ status: 201, description: 'Employee created', type: EmployeeResponseDto })
  @ApiResponse({ status: 409, description: 'Employee code or email already exists' })
  async create(
    @Body() dto: CreateEmployeeDto,
    @CurrentUser() user: UserPayloadDto,
  ): Promise<EmployeeResponseDto> {
    return this.employeesService.create(dto, user.id);
  }

  @Get()
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List all employees (HR/Admin only)' })
  @ApiResponse({ status: 200, description: 'Employee list', type: PaginatedEmployeesDto })
  async findAll(@Query() query: EmployeeQueryDto): Promise<PaginatedEmployeesDto> {
    return this.employeesService.findAll(query);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current employee profile' })
  @ApiResponse({ status: 200, description: 'Employee profile', type: EmployeeResponseDto })
  async getMyProfile(@CurrentUser() user: UserPayloadDto): Promise<EmployeeResponseDto> {
    return this.employeesService.findByUserId(user.id);
  }

  @Get(':id')
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get employee by ID (HR/Admin only)' })
  @ApiParam({ name: 'id', description: 'Employee UUID' })
  @ApiResponse({ status: 200, description: 'Employee details', type: EmployeeResponseDto })
  @ApiResponse({ status: 404, description: 'Employee not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<EmployeeResponseDto> {
    return this.employeesService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update employee (HR/Admin only)' })
  @ApiParam({ name: 'id', description: 'Employee UUID' })
  @ApiResponse({ status: 200, description: 'Employee updated', type: EmployeeResponseDto })
  @ApiResponse({ status: 404, description: 'Employee not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEmployeeDto,
    @CurrentUser() user: UserPayloadDto,
  ): Promise<EmployeeResponseDto> {
    return this.employeesService.update(id, dto, user.id);
  }

  @Post(':id/deactivate')
  @Roles(UserRole.HR, UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deactivate employee (HR/Admin only)' })
  @ApiParam({ name: 'id', description: 'Employee UUID' })
  @ApiResponse({ status: 204, description: 'Employee deactivated' })
  @ApiResponse({ status: 404, description: 'Employee not found' })
  async deactivate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserPayloadDto,
  ): Promise<void> {
    await this.employeesService.deactivate(id, user.id);
  }

  @Post(':id/activate')
  @Roles(UserRole.HR, UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Activate employee (HR/Admin only)' })
  @ApiParam({ name: 'id', description: 'Employee UUID' })
  @ApiResponse({ status: 204, description: 'Employee activated' })
  @ApiResponse({ status: 404, description: 'Employee not found' })
  async activate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserPayloadDto,
  ): Promise<void> {
    await this.employeesService.activate(id, user.id);
  }
}