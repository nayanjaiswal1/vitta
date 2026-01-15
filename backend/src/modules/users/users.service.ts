import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, ILike } from 'typeorm';
import { User } from '../../database/entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) { }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
      select: ['id', 'email', 'firstName', 'lastName', 'createdAt'],
    });
  }

  /**
   * Search users by email, name, or username
   */
  async searchUsers(query: string, limit: number = 10): Promise<User[]> {
    const searchTerm = `%${query}%`;

    // Search by email, firstName, or lastName
    const users = await this.userRepository
      .createQueryBuilder('user')
      .select(['user.id', 'user.email', 'user.firstName', 'user.lastName'])
      .where('user.email ILIKE :searchTerm', { searchTerm })
      .orWhere('user.firstName ILIKE :searchTerm', { searchTerm })
      .orWhere('user.lastName ILIKE :searchTerm', { searchTerm })
      .orWhere(
        "CONCAT(user.firstName, ' ', user.lastName) ILIKE :searchTerm",
        { searchTerm },
      )
      .limit(limit)
      .getMany();

    // Transform to include displayName
    return users.map(user => ({
      ...user,
      displayName: `${user.firstName} ${user.lastName}`.trim() || user.email,
    })) as any;
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }
}
