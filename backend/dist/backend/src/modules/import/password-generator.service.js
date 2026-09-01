"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var PasswordGeneratorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PasswordGeneratorService = void 0;
const common_1 = require("@nestjs/common");
let PasswordGeneratorService = PasswordGeneratorService_1 = class PasswordGeneratorService {
    constructor() {
        this.logger = new common_1.Logger(PasswordGeneratorService_1.name);
    }
    generateCommonPasswords(user, accountName, dateOfBirth) {
        const candidates = [];
        const firstName = user.firstName?.trim() || '';
        const lastName = user.lastName?.trim() || '';
        const fullName = `${firstName}${lastName}`;
        const accountHolderName = accountName?.replace(/[^a-zA-Z0-9]/g, '') || '';
        const dobVariations = dateOfBirth ? this.generateDobVariations(dateOfBirth) : [];
        dobVariations.forEach((dob, index) => {
            candidates.push({
                password: dob,
                likelihood: 95 - index * 5,
                source: `Date of birth format: ${dob}`,
            });
        });
        if (firstName) {
            candidates.push({
                password: firstName.toLowerCase(),
                likelihood: 80,
                source: 'First name (lowercase)',
            }, {
                password: firstName,
                likelihood: 75,
                source: 'First name (original case)',
            }, {
                password: this.capitalize(firstName),
                likelihood: 70,
                source: 'First name (capitalized)',
            });
        }
        if (lastName) {
            candidates.push({
                password: lastName.toLowerCase(),
                likelihood: 75,
                source: 'Last name (lowercase)',
            }, {
                password: lastName,
                likelihood: 70,
                source: 'Last name (original case)',
            }, {
                password: this.capitalize(lastName),
                likelihood: 65,
                source: 'Last name (capitalized)',
            });
        }
        if (fullName) {
            candidates.push({
                password: fullName.toLowerCase(),
                likelihood: 85,
                source: 'Full name (lowercase, no space)',
            }, {
                password: fullName,
                likelihood: 75,
                source: 'Full name (original case, no space)',
            }, {
                password: this.capitalize(firstName) + this.capitalize(lastName),
                likelihood: 70,
                source: 'Full name (capitalized)',
            });
        }
        dobVariations.forEach((dob, index) => {
            if (firstName) {
                candidates.push({
                    password: `{firstName.toLowerCase()}${dob}`,
                    likelihood: 65 - index * 5,
                    source: `First name + DOB: ${firstName.toLowerCase()}${dob}`,
                }, {
                    password: `{this.capitalize(firstName)}${dob}`,
                    likelihood: 60 - index * 5,
                    source: `First name (capitalized) + DOB`,
                }, {
                    password: `{dob}${firstName.toLowerCase()}`,
                    likelihood: 55 - index * 5,
                    source: `DOB + First name`,
                });
            }
            if (lastName) {
                candidates.push({
                    password: `{lastName.toLowerCase()}${dob}`,
                    likelihood: 60 - index * 5,
                    source: `Last name + DOB`,
                }, {
                    password: `{this.capitalize(lastName)}${dob}`,
                    likelihood: 55 - index * 5,
                    source: `Last name (capitalized) + DOB`,
                });
            }
            if (fullName) {
                candidates.push({
                    password: `{fullName.toLowerCase()}${dob}`,
                    likelihood: 55 - index * 5,
                    source: `Full name + DOB`,
                }, {
                    password: `{dob}${fullName.toLowerCase()}`,
                    likelihood: 50 - index * 5,
                    source: `DOB + Full name`,
                });
            }
        });
        if (accountHolderName) {
            candidates.push({
                password: accountHolderName.toLowerCase(),
                likelihood: 70,
                source: `Account holder name (lowercase)`,
            }, {
                password: accountHolderName,
                likelihood: 65,
                source: `Account holder name (original)`,
            });
            dobVariations.forEach((dob, index) => {
                candidates.push({
                    password: `{accountHolderName.toLowerCase()}${dob}`,
                    likelihood: 60 - index * 5,
                    source: `Account name + DOB`,
                }, {
                    password: `{dob}${accountHolderName.toLowerCase()}`,
                    likelihood: 55 - index * 5,
                    source: `DOB + Account name`,
                });
            });
        }
        if (dateOfBirth) {
            const separators = ['_', '-', '.'];
            separators.forEach((sep) => {
                dobVariations.slice(0, 2).forEach((dob, index) => {
                    if (firstName) {
                        candidates.push({
                            password: `{firstName.toLowerCase()}${sep}${dob}`,
                            likelihood: 45 - index * 5,
                            source: `First name ${sep} DOB`,
                        });
                    }
                    if (lastName) {
                        candidates.push({
                            password: `{lastName.toLowerCase()}${sep}${dob}`,
                            likelihood: 40 - index * 5,
                            source: `Last name ${sep} DOB`,
                        });
                    }
                });
            });
        }
        const genericPasswords = ['123456', 'password', '12345678', 'qwerty', 'abc123'];
        genericPasswords.forEach((pwd, index) => {
            candidates.push({
                password: pwd,
                likelihood: 20 - index * 2,
                source: `Common generic password: ${pwd}`,
            });
        });
        const uniquePasswords = new Map();
        candidates.forEach((candidate) => {
            if (candidate.password && candidate.password.trim().length > 0) {
                if (!uniquePasswords.has(candidate.password) ||
                    uniquePasswords.get(candidate.password).likelihood < candidate.likelihood) {
                    uniquePasswords.set(candidate.password, candidate);
                }
            }
        });
        const sortedCandidates = Array.from(uniquePasswords.values())
            .sort((a, b) => b.likelihood - a.likelihood)
            .slice(0, 50);
        this.logger.log(`Generated ${sortedCandidates.length} password candidates for user ${user.id}`);
        return sortedCandidates;
    }
    generateDobVariations(dateOfBirth) {
        const variations = [];
        const day = String(dateOfBirth.getDate()).padStart(2, '0');
        const month = String(dateOfBirth.getMonth() + 1).padStart(2, '0');
        const year = String(dateOfBirth.getFullYear());
        const shortYear = year.slice(-2);
        variations.push(`${day}${month}${year}`, `${month}${day}${year}`, `${day}${month}${shortYear}`, `${month}${day}${shortYear}`, `${year}${month}${day}`, `${day}${month}`, `${month}${day}`, year, shortYear, `${year}`);
        return variations;
    }
    capitalize(str) {
        if (!str)
            return '';
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }
    isValidPassword(password) {
        return password && password.length > 0 && password.length <= 128;
    }
};
exports.PasswordGeneratorService = PasswordGeneratorService;
exports.PasswordGeneratorService = PasswordGeneratorService = PasswordGeneratorService_1 = __decorate([
    (0, common_1.Injectable)()
], PasswordGeneratorService);
//# sourceMappingURL=password-generator.service.js.map