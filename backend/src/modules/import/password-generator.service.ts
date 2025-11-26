import { Injectable, Logger } from '@nestjs/common';
import { User } from '@/database/entities/user.entity';

export interface PasswordCandidate {
  password: string;
  likelihood: number; // 0-100, higher = more likely
  source: string; // Description of how it was generated
}

@Injectable()
export class PasswordGeneratorService {
  private readonly logger = new Logger(PasswordGeneratorService.name);

  /**
   * Generate common password combinations from user data
   * Returns passwords sorted by likelihood (most common first)
   */
  generateCommonPasswords(
    user: User,
    accountName?: string,
    dateOfBirth?: Date,
  ): PasswordCandidate[] {
    const candidates: PasswordCandidate[] = [];

    // Extract user data
    const firstName = user.firstName?.trim() || '';
    const lastName = user.lastName?.trim() || '';
    const fullName = `${firstName}${lastName}`;

    // Account holder name variations
    const accountHolderName = accountName?.replace(/[^a-zA-Z0-9]/g, '') || '';

    // Date of birth variations
    const dobVariations = dateOfBirth ? this.generateDobVariations(dateOfBirth) : [];

    // 1. Most common: DOB only (high likelihood)
    dobVariations.forEach((dob, index) => {
      candidates.push({
        password: dob,
        likelihood: 95 - index * 5,
        source: `Date of birth format: ${dob}`,
      });
    });

    // 2. Name variations (moderate-high likelihood)
    if (firstName) {
      candidates.push(
        {
          password: firstName.toLowerCase(),
          likelihood: 80,
          source: 'First name (lowercase)',
        },
        {
          password: firstName,
          likelihood: 75,
          source: 'First name (original case)',
        },
        {
          password: this.capitalize(firstName),
          likelihood: 70,
          source: 'First name (capitalized)',
        },
      );
    }

    if (lastName) {
      candidates.push(
        {
          password: lastName.toLowerCase(),
          likelihood: 75,
          source: 'Last name (lowercase)',
        },
        {
          password: lastName,
          likelihood: 70,
          source: 'Last name (original case)',
        },
        {
          password: this.capitalize(lastName),
          likelihood: 65,
          source: 'Last name (capitalized)',
        },
      );
    }

    if (fullName) {
      candidates.push(
        {
          password: fullName.toLowerCase(),
          likelihood: 85,
          source: 'Full name (lowercase, no space)',
        },
        {
          password: fullName,
          likelihood: 75,
          source: 'Full name (original case, no space)',
        },
        {
          password: this.capitalize(firstName) + this.capitalize(lastName),
          likelihood: 70,
          source: 'Full name (capitalized)',
        },
      );
    }

    // 3. Name + DOB combinations (moderate likelihood)
    dobVariations.forEach((dob, index) => {
      if (firstName) {
        candidates.push(
          {
            password: `${firstName.toLowerCase()}${dob}`,
            likelihood: 65 - index * 5,
            source: `First name + DOB: ${firstName.toLowerCase()}${dob}`,
          },
          {
            password: `${this.capitalize(firstName)}${dob}`,
            likelihood: 60 - index * 5,
            source: `First name (capitalized) + DOB`,
          },
          {
            password: `${dob}${firstName.toLowerCase()}`,
            likelihood: 55 - index * 5,
            source: `DOB + First name`,
          },
        );
      }

      if (lastName) {
        candidates.push(
          {
            password: `${lastName.toLowerCase()}${dob}`,
            likelihood: 60 - index * 5,
            source: `Last name + DOB`,
          },
          {
            password: `${this.capitalize(lastName)}${dob}`,
            likelihood: 55 - index * 5,
            source: `Last name (capitalized) + DOB`,
          },
        );
      }

      if (fullName) {
        candidates.push(
          {
            password: `${fullName.toLowerCase()}${dob}`,
            likelihood: 55 - index * 5,
            source: `Full name + DOB`,
          },
          {
            password: `${dob}${fullName.toLowerCase()}`,
            likelihood: 50 - index * 5,
            source: `DOB + Full name`,
          },
        );
      }
    });

    // 4. Account name variations (if provided)
    if (accountHolderName) {
      candidates.push(
        {
          password: accountHolderName.toLowerCase(),
          likelihood: 70,
          source: `Account holder name (lowercase)`,
        },
        {
          password: accountHolderName,
          likelihood: 65,
          source: `Account holder name (original)`,
        },
      );

      dobVariations.forEach((dob, index) => {
        candidates.push(
          {
            password: `${accountHolderName.toLowerCase()}${dob}`,
            likelihood: 60 - index * 5,
            source: `Account name + DOB`,
          },
          {
            password: `${dob}${accountHolderName.toLowerCase()}`,
            likelihood: 55 - index * 5,
            source: `DOB + Account name`,
          },
        );
      });
    }

    // 5. Common separators (low-moderate likelihood)
    if (dateOfBirth) {
      const separators = ['_', '-', '.'];
      separators.forEach((sep) => {
        dobVariations.slice(0, 2).forEach((dob, index) => {
          if (firstName) {
            candidates.push({
              password: `${firstName.toLowerCase()}${sep}${dob}`,
              likelihood: 45 - index * 5,
              source: `First name ${sep} DOB`,
            });
          }
          if (lastName) {
            candidates.push({
              password: `${lastName.toLowerCase()}${sep}${dob}`,
              likelihood: 40 - index * 5,
              source: `Last name ${sep} DOB`,
            });
          }
        });
      });
    }

    // 6. Common generic passwords (very low likelihood, but worth trying)
    const genericPasswords = ['123456', 'password', '12345678', 'qwerty', 'abc123'];
    genericPasswords.forEach((pwd, index) => {
      candidates.push({
        password: pwd,
        likelihood: 20 - index * 2,
        source: `Common generic password: ${pwd}`,
      });
    });

    // Remove duplicates and sort by likelihood
    const uniquePasswords = new Map<string, PasswordCandidate>();
    candidates.forEach((candidate) => {
      // Filter out empty or invalid passwords
      if (candidate.password && candidate.password.trim().length > 0) {
        if (!uniquePasswords.has(candidate.password) ||
            uniquePasswords.get(candidate.password)!.likelihood < candidate.likelihood) {
          uniquePasswords.set(candidate.password, candidate);
        }
      }
    });

    const sortedCandidates = Array.from(uniquePasswords.values())
      .sort((a, b) => b.likelihood - a.likelihood)
      .slice(0, 50); // Limit to top 50 candidates

    this.logger.log(
      `Generated ${sortedCandidates.length} password candidates for user ${user.id}`,
    );

    return sortedCandidates;
  }

  /**
   * Generate date of birth variations in common formats
   */
  private generateDobVariations(dateOfBirth: Date): string[] {
    const variations: string[] = [];

    const day = String(dateOfBirth.getDate()).padStart(2, '0');
    const month = String(dateOfBirth.getMonth() + 1).padStart(2, '0');
    const year = String(dateOfBirth.getFullYear());
    const shortYear = year.slice(-2);

    // Most common formats (order matters - most common first)
    variations.push(
      `${day}${month}${year}`,     // DDMMYYYY - most common in many countries
      `${month}${day}${year}`,     // MMDDYYYY - common in US
      `${day}${month}${shortYear}`, // DDMMYY
      `${month}${day}${shortYear}`, // MMDDYY
      `${year}${month}${day}`,     // YYYYMMDD - ISO format
      `${day}${month}`,            // DDMM
      `${month}${day}`,            // MMDD
      year,                        // YYYY - just year
      shortYear,                   // YY - just short year
      `${year}`,                   // Year as string
    );

    return variations;
  }

  /**
   * Capitalize first letter of string
   */
  private capitalize(str: string): string {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  /**
   * Validate if a password meets minimum criteria
   */
  isValidPassword(password: string): boolean {
    return password && password.length > 0 && password.length <= 128;
  }
}
