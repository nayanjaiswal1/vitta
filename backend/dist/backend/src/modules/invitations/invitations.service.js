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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var InvitationsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvitationsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const config_1 = require("@nestjs/config");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const InvitationType = entities_1.InvitationKind;
const mail_service_1 = require("../mail/mail.service");
let InvitationsService = InvitationsService_1 = class InvitationsService {
    constructor(invitationRepository, userRepository, configService, mailService) {
        this.invitationRepository = invitationRepository;
        this.userRepository = userRepository;
        this.configService = configService;
        this.mailService = mailService;
        this.logger = new common_1.Logger(InvitationsService_1.name);
    }
    async create(invitedBy, inviteDto) {
        const existingUser = await this.userRepository.findOne({
            where: { email: inviteDto.email },
        });
        if (existingUser) {
        }
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        const invitation = this.invitationRepository.create({
            invitedByUserId: invitedBy,
            email: inviteDto.email,
            phone: inviteDto.phone,
            invitedName: inviteDto.invitedName,
            status: entities_1.InvitationStatus.PENDING,
            kind: entities_1.InvitationKind.APP,
            metadata: inviteDto.contextSnapshot || null,
            message: inviteDto.message,
            expiresAt,
            tokenHash: require('crypto').randomBytes(32).toString('hex'),
        });
        const savedInvitation = (await this.invitationRepository.save(invitation));
        await this.sendInvitationEmail(savedInvitation);
        return savedInvitation;
    }
    async findPendingByEmail(email) {
        return this.invitationRepository.find({
            where: {
                email: email.toLowerCase(),
                status: entities_1.InvitationStatus.PENDING,
            },
            relations: ['invitedByUser'],
        });
    }
    async acceptInvitation(invitationId, userId) {
        const invitation = await this.invitationRepository.findOne({
            where: { id: invitationId },
        });
        if (!invitation) {
            throw new common_1.NotFoundException('Invitation not found');
        }
        if (invitation.status !== entities_1.InvitationStatus.PENDING) {
            throw new common_1.BadRequestException('Invitation is no longer pending');
        }
        invitation.status = entities_1.InvitationStatus.ACCEPTED;
        invitation.acceptedByUserId = userId;
        invitation.acceptedAt = new Date();
        return this.invitationRepository.save(invitation);
    }
    async linkInvitationsToUser(email, userId) {
        const pendingInvitations = await this.findPendingByEmail(email);
        const updatedInvitations = [];
        for (const invitation of pendingInvitations) {
            invitation.status = entities_1.InvitationStatus.ACCEPTED;
            invitation.acceptedByUserId = userId;
            invitation.acceptedAt = new Date();
            const updated = await this.invitationRepository.save(invitation);
            updatedInvitations.push(updated);
        }
        return updatedInvitations;
    }
    async getUserInvitations(userId) {
        return this.invitationRepository.find({
            where: { invitedByUserId: userId },
            order: { createdAt: 'DESC' },
        });
    }
    async resendInvitation(invitationId, userId) {
        const invitation = await this.invitationRepository.findOne({
            where: { id: invitationId, invitedByUserId: userId },
        });
        if (!invitation) {
            throw new common_1.NotFoundException('Invitation not found');
        }
        if (invitation.status !== entities_1.InvitationStatus.PENDING) {
            throw new common_1.BadRequestException('Can only resend pending invitations');
        }
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        invitation.expiresAt = expiresAt;
        await this.invitationRepository.save(invitation);
        await this.sendInvitationEmail(invitation);
        return invitation;
    }
    async cancelInvitation(invitationId, userId) {
        const invitation = await this.invitationRepository.findOne({
            where: { id: invitationId, invitedByUserId: userId },
        });
        if (!invitation) {
            throw new common_1.NotFoundException('Invitation not found');
        }
        invitation.status = entities_1.InvitationStatus.REVOKED;
        await this.invitationRepository.save(invitation);
    }
    async sendInvitationEmail(invitation) {
        try {
            const inviter = invitation.invitedByUser;
            const inviterName = inviter ? `${inviter.firstName} ${inviter.lastName}`.trim() : 'Someone';
            let groupName;
            if (invitation.kind === InvitationType.LEDGER_GROUP &&
                invitation.metadata &&
                invitation.metadata.groupName) {
                groupName = invitation.metadata.groupName;
            }
            await this.mailService.sendInvitation(invitation.email, inviterName, {
                invitationType: invitation.kind,
                invitationToken: invitation.id,
                groupName,
                expiresAt: invitation.expiresAt,
            });
            this.logger.log(`Invitation email sent to ${invitation.email}`);
        }
        catch (error) {
            this.logger.error(`Failed to send invitation email: ${error.message}`);
        }
    }
    async checkExpiredInvitations() {
        const now = new Date();
        const expiredInvitations = await this.invitationRepository.find({
            where: {
                status: entities_1.InvitationStatus.PENDING,
            },
        });
        for (const invitation of expiredInvitations) {
            if (invitation.expiresAt && invitation.expiresAt < now) {
                invitation.status = entities_1.InvitationStatus.EXPIRED;
                await this.invitationRepository.save(invitation);
            }
        }
    }
};
exports.InvitationsService = InvitationsService;
exports.InvitationsService = InvitationsService = InvitationsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Invitation)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        config_1.ConfigService,
        mail_service_1.MailService])
], InvitationsService);
//# sourceMappingURL=invitations.service.js.map