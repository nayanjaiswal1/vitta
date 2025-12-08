import { IsString, IsEnum, MinLength, IsOptional, IsEmail } from 'class-validator';

export enum SearchType {
  EMAIL = 'email',
  PHONE = 'phone',
  NAME = 'name',
}

export class UserSearchDto {
  @IsString()
  @MinLength(3, { message: 'Search term must be at least 3 characters' })
  searchTerm: string;

  @IsEnum(SearchType)
  searchType: SearchType;
}

export class UserSearchResultDto {
  status:
    | 'EXISTING_FRIEND'
    | 'USER_EXISTS_NOT_FRIEND'
    | 'USER_NOT_FOUND_INVITED'
    | 'USER_INACTIVE';
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    photo?: string;
    isVerified: boolean;
  };
  connection?: {
    id: string;
    type: string;
    status: string;
    since: Date;
  };
  canAddDirectly: boolean;
  requiresInvitation?: boolean;
  canAddAsPlaceholder?: boolean;
  sharedHistory?: {
    totalExpenses: number;
    totalAmount: number;
    lastExpense?: Date;
  };
}

export class InviteUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  invitedName?: string;

  @IsEnum(['lend_borrow', 'group_expense', 'app_invite'])
  type: 'lend_borrow' | 'group_expense' | 'app_invite';

  @IsOptional()
  metadata?: any;

  @IsString()
  @IsOptional()
  message?: string;
}
