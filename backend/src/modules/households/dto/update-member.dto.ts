import { PartialType } from '@nestjs/swagger';
import { UpdateMemberRoleDto } from './update-member-role.dto';

export class UpdateMemberDto extends PartialType(UpdateMemberRoleDto) {}
