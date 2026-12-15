import { BadRequestException, Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { In } from 'typeorm';
import { Requires } from '../core/decorators/requires.decorator.js';
import { PublicUser } from '../auth/user/me.public.controller.js';
import { CenterGroup } from './entities/center-group.entity.js';
import { GroupMember } from './entities/group-member.entity.js';
import { Assignment, AssignmentType } from './entities/assignment.entity.js';
import { Submission, SubmissionStatus } from './entities/submission.entity.js';

export class SubmitDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  content: string;
}

export class AssignmentCreateDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  title: string;

  @ApiProperty({ required: false })
  @IsString()
  @MaxLength(2000)
  @IsOptional()
  description?: string;

  @ApiProperty({ enum: AssignmentType })
  @IsEnum(AssignmentType)
  type: AssignmentType;

  @ApiProperty({ required: false })
  @IsDateString()
  @IsOptional()
  dueDate?: string;
}

export class GradeDto {
  @ApiProperty({ description: '0–10' })
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(10)
  score: number;

  @ApiProperty({ required: false })
  @IsString()
  @MaxLength(2000)
  @IsOptional()
  feedback?: string;
}

function GroupView(group: CenterGroup) {
  return {
    id: group.id,
    title: group.title,
    level: group.level,
    schedule: group.schedule,
    center: group.center ? { id: group.center.id, title: group.center.title, logo: group.center.logo, address: group.center.address, phoneNumber: group.center.phoneNumber } : null,
    teacher: group.teacher ? PublicUser(group.teacher) : null,
  };
}

async function TeachingGroup(groupId: number, userId: number) {
  const group = await CenterGroup.findOne({ where: { id: groupId, teacherId: userId }, relations: { center: true, teacher: true } });
  if (!group) {
    throw new NotFoundException('Group with given id does not exist');
  }
  return group;
}

@Controller('v1/center')
@ApiBearerAuth()
export class CenterPublicController {
  // O'quvchi: mening guruhlarim, vazifalarim va topshiriqlarim
  @Get('me')
  @Requires('center:get')
  async me(@Req() request: any) {
    const userId = request.user.id;
    const memberships = await GroupMember.find({ where: { userId: userId }, relations: { group: { center: true, teacher: true } } });
    const groupIds = memberships.map((x) => x.groupId);
    const assignments = groupIds.length
      ? await Assignment.find({ where: { groupId: In(groupIds) }, relations: { group: true }, order: { createdAt: 'DESC' } })
      : [];
    const submissions = assignments.length ? await Submission.findBy({ userId: userId, assignmentId: In(assignments.map((x) => x.id)) }) : [];
    const teaching = await CenterGroup.count({ where: { teacherId: userId } });

    return {
      groups: memberships.map((x) => GroupView(x.group)),
      isTeacher: teaching > 0,
      assignments: assignments.map((a) => {
        const submission = submissions.find((s) => s.assignmentId === a.id);
        return {
          id: a.id,
          title: a.title,
          description: a.description,
          type: a.type,
          dueDate: a.dueDate,
          group: { id: a.group.id, title: a.group.title },
          submission: submission ? { id: submission.id, content: submission.content, status: submission.status, score: submission.score, feedback: submission.feedback, createdAt: submission.createdAt } : null,
        };
      }),
    };
  }

  @Post('submit/:assignmentId')
  @Requires('center:submit')
  async submit(@Req() request: any, @Param('assignmentId', ParseIntPipe) assignmentId: number, @Body() payload: SubmitDto) {
    const userId = request.user.id;
    const assignment = await Assignment.findOneBy({ id: assignmentId });
    if (!assignment || !(await GroupMember.existsBy({ groupId: assignment.groupId, userId: userId }))) {
      throw new NotFoundException('Assignment with given id does not exist');
    }

    let submission = await Submission.findOneBy({ assignmentId: assignmentId, userId: userId });
    if (submission?.status === SubmissionStatus.Graded) {
      throw new BadRequestException('Submission is already graded');
    }
    submission = submission ?? Submission.create({ assignmentId: assignmentId, userId: userId });
    submission.content = payload.content;
    await Submission.save(submission);
    return submission;
  }

  // O'qituvchi: o'zi dars beradigan guruhlar
  @Get('teaching')
  @Requires('center:teach')
  async teaching(@Req() request: any) {
    const groups = await CenterGroup.find({ where: { teacherId: request.user.id }, relations: { center: true, teacher: true }, order: { id: 'ASC' } });
    const counts = groups.length ? await GroupMember.find({ where: { groupId: In(groups.map((x) => x.id)) } }) : [];
    return groups.map((g) => ({ ...GroupView(g), members: counts.filter((x) => x.groupId === g.id).length }));
  }

  @Get('teaching/:groupId')
  @Requires('center:teach')
  async group(@Req() request: any, @Param('groupId', ParseIntPipe) groupId: number) {
    const group = await TeachingGroup(groupId, request.user.id);
    const members = await GroupMember.find({ where: { groupId: groupId }, relations: { user: true }, order: { joinedAt: 'ASC' } });
    const assignments = await Assignment.find({ where: { groupId: groupId }, order: { createdAt: 'DESC' } });
    const submissions = assignments.length
      ? await Submission.find({ where: { assignmentId: In(assignments.map((x) => x.id)) }, relations: { user: true }, order: { createdAt: 'DESC' } })
      : [];

    return {
      group: GroupView(group),
      members: members.map((x) => ({ ...PublicUser(x.user), joinedAt: x.joinedAt })),
      assignments: assignments.map((a) => ({
        id: a.id,
        title: a.title,
        description: a.description,
        type: a.type,
        dueDate: a.dueDate,
        submissions: submissions
          .filter((s) => s.assignmentId === a.id)
          .map((s) => ({ id: s.id, user: PublicUser(s.user), content: s.content, status: s.status, score: s.score, feedback: s.feedback, createdAt: s.createdAt })),
      })),
    };
  }

  @Post('teaching/:groupId/assignments')
  @Requires('center:teach')
  async createAssignment(@Req() request: any, @Param('groupId', ParseIntPipe) groupId: number, @Body() payload: AssignmentCreateDto) {
    await TeachingGroup(groupId, request.user.id);
    return Assignment.save(
      Assignment.create({ groupId: groupId, title: payload.title, description: payload.description ?? null, type: payload.type, dueDate: payload.dueDate ? new Date(payload.dueDate) : null }),
    );
  }

  @Patch('grade/:submissionId')
  @Requires('center:teach')
  async grade(@Req() request: any, @Param('submissionId', ParseIntPipe) submissionId: number, @Body() payload: GradeDto) {
    const submission = await Submission.findOne({ where: { id: submissionId }, relations: { assignment: { group: true } } });
    if (!submission || submission.assignment.group.teacherId !== request.user.id) {
      throw new NotFoundException('Submission with given id does not exist');
    }

    submission.score = payload.score.toFixed(1);
    submission.feedback = payload.feedback ?? submission.feedback;
    submission.status = SubmissionStatus.Graded;
    await Submission.save(submission);
    return submission;
  }
}
