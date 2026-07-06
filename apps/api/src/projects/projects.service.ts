import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AuditAction,
  type CreateProjectInput,
  type FolderDto,
  type ProjectDto,
  type UpdateProjectInput,
  type CreateFolderInput,
  type UpdateFolderInput,
} from '@automationhub/shared';
import type { Folder, Project } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { notDeleted } from '../common/utils/query.util';

function toProjectDto(project: Project & { _count?: { workflows: number } }): ProjectDto {
  return {
    id: project.id,
    name: project.name,
    description: project.description ?? null,
    color: project.color ?? null,
    workflowCount: project._count?.workflows ?? 0,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

function toFolderDto(folder: Folder): FolderDto {
  return {
    id: folder.id,
    name: folder.name,
    projectId: folder.projectId,
    parentId: folder.parentId ?? null,
    createdAt: folder.createdAt.toISOString(),
  };
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(organizationId: string): Promise<ProjectDto[]> {
    const projects = await this.prisma.project.findMany({
      where: { organizationId, ...notDeleted },
      include: { _count: { select: { workflows: { where: notDeleted } } } },
      orderBy: { createdAt: 'desc' },
    });
    return projects.map(toProjectDto);
  }

  async get(organizationId: string, id: string): Promise<ProjectDto> {
    const project = await this.prisma.project.findFirst({
      where: { id, organizationId, ...notDeleted },
      include: { _count: { select: { workflows: { where: notDeleted } } } },
    });
    if (!project) throw new NotFoundException('Project not found');
    return toProjectDto(project);
  }

  async create(
    organizationId: string,
    actorId: string,
    input: CreateProjectInput,
  ): Promise<ProjectDto> {
    const project = await this.prisma.project.create({
      data: {
        organizationId,
        name: input.name,
        description: input.description ?? null,
        color: input.color ?? null,
      },
    });
    await this.audit.record({
      action: AuditAction.PROJECT_CREATED,
      targetType: 'Project',
      targetId: project.id,
      targetName: project.name,
      organizationId,
      actorId,
    });
    return toProjectDto(project);
  }

  async update(organizationId: string, id: string, input: UpdateProjectInput): Promise<ProjectDto> {
    await this.assertExists(organizationId, id);
    const project = await this.prisma.project.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        color: input.color,
      },
      include: { _count: { select: { workflows: { where: notDeleted } } } },
    });
    return toProjectDto(project);
  }

  async remove(organizationId: string, id: string): Promise<void> {
    await this.assertExists(organizationId, id);
    await this.prisma.project.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  // --- folders -------------------------------------------------------------

  async listFolders(organizationId: string, projectId: string): Promise<FolderDto[]> {
    await this.assertExists(organizationId, projectId);
    const folders = await this.prisma.folder.findMany({
      where: { organizationId, projectId },
      orderBy: { createdAt: 'asc' },
    });
    return folders.map(toFolderDto);
  }

  async createFolder(organizationId: string, input: CreateFolderInput): Promise<FolderDto> {
    await this.assertExists(organizationId, input.projectId);
    const folder = await this.prisma.folder.create({
      data: {
        organizationId,
        projectId: input.projectId,
        parentId: input.parentId ?? null,
        name: input.name,
      },
    });
    return toFolderDto(folder);
  }

  async updateFolder(
    organizationId: string,
    id: string,
    input: UpdateFolderInput,
  ): Promise<FolderDto> {
    const existing = await this.prisma.folder.findFirst({ where: { id, organizationId } });
    if (!existing) throw new NotFoundException('Folder not found');
    const folder = await this.prisma.folder.update({
      where: { id },
      data: { name: input.name, parentId: input.parentId ?? undefined },
    });
    return toFolderDto(folder);
  }

  async removeFolder(organizationId: string, id: string): Promise<void> {
    const existing = await this.prisma.folder.findFirst({ where: { id, organizationId } });
    if (!existing) throw new NotFoundException('Folder not found');
    await this.prisma.folder.delete({ where: { id } });
  }

  private async assertExists(organizationId: string, id: string): Promise<void> {
    const project = await this.prisma.project.findFirst({
      where: { id, organizationId, ...notDeleted },
      select: { id: true },
    });
    if (!project) throw new NotFoundException('Project not found');
  }
}
