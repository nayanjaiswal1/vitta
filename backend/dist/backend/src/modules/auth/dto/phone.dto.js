"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VerifyPhoneSetupDto = exports.PhoneRegisterDto = exports.PhoneLoginDto = exports.VerifyPhoneCodeDto = exports.SendPhoneVerificationDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class SendPhoneVerificationDto {
}
exports.SendPhoneVerificationDto = SendPhoneVerificationDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '+1234567890', description: 'Phone number in E.164 format' }),
    (0, class_validator_1.IsPhoneNumber)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], SendPhoneVerificationDto.prototype, "phone", void 0);
class VerifyPhoneCodeDto {
}
exports.VerifyPhoneCodeDto = VerifyPhoneCodeDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '+1234567890', description: 'Phone number in E.164 format' }),
    (0, class_validator_1.IsPhoneNumber)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], VerifyPhoneCodeDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '123456', description: '6-digit verification code' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MinLength)(6),
    __metadata("design:type", String)
], VerifyPhoneCodeDto.prototype, "code", void 0);
class PhoneLoginDto {
}
exports.PhoneLoginDto = PhoneLoginDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '+1234567890', description: 'Phone number in E.164 format' }),
    (0, class_validator_1.IsPhoneNumber)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], PhoneLoginDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '123456', description: '6-digit verification code' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MinLength)(6),
    __metadata("design:type", String)
], PhoneLoginDto.prototype, "code", void 0);
class PhoneRegisterDto {
}
exports.PhoneRegisterDto = PhoneRegisterDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '+1234567890', description: 'Phone number in E.164 format' }),
    (0, class_validator_1.IsPhoneNumber)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], PhoneRegisterDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '123456', description: '6-digit verification code' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MinLength)(6),
    __metadata("design:type", String)
], PhoneRegisterDto.prototype, "code", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'John', description: 'First name' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], PhoneRegisterDto.prototype, "firstName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Doe', description: 'Last name' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], PhoneRegisterDto.prototype, "lastName", void 0);
class VerifyPhoneSetupDto {
}
exports.VerifyPhoneSetupDto = VerifyPhoneSetupDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '123456', description: '6-digit verification code sent to phone' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MinLength)(6),
    __metadata("design:type", String)
], VerifyPhoneSetupDto.prototype, "code", void 0);
//# sourceMappingURL=phone.dto.js.map