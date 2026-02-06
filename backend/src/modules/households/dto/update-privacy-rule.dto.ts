import { PartialType } from '@nestjs/swagger';
import { CreatePrivacyRuleDto } from './create-privacy-rule.dto';

export class UpdatePrivacyRuleDto extends PartialType(CreatePrivacyRuleDto) {}
