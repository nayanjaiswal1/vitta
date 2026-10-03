"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadDateWindow = loadDateWindow;
exports.countedFrom = countedFrom;
exports.findCounted = findCounted;
exports.lockError = lockError;
exports.assertDatesEditable = assertDatesEditable;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const entities_1 = require("../../database/entities");
const day = (date) => new Date(date).toISOString().slice(0, 10);
async function loadDateWindow(manager, userId) {
    const settings = await manager.getRepository(entities_1.UserSetting).findOne({
        where: { userId },
        select: ['id', 'preferences'],
    });
    const prefs = (settings?.preferences ?? {});
    return { trackingStartDate: prefs.trackingStartDate, lockedUntil: prefs.lockedUntil };
}
async function countedFrom(manager, userId, from) {
    const { trackingStartDate } = await loadDateWindow(manager, userId);
    const d = day(from);
    return trackingStartDate && trackingStartDate > d ? trackingStartDate : d;
}
async function findCounted(repo, options) {
    const clauses = [options.where].flat();
    const userId = clauses[0].userId;
    const { trackingStartDate } = await loadDateWindow(repo.manager, userId);
    if (!trackingStartDate)
        return repo.find(options);
    const from = (0, typeorm_1.MoreThanOrEqual)(trackingStartDate);
    const counted = clauses.map((where) => ({
        ...where,
        date: where.date ? (0, typeorm_1.And)(where.date, from) : from,
    }));
    return repo.find({ ...options, where: Array.isArray(options.where) ? counted : counted[0] });
}
function lockError({ lockedUntil }, date) {
    if (!lockedUntil)
        return null;
    const d = day(date);
    return d <= lockedUntil
        ? `Transactions up to ${lockedUntil} are locked; unlock them in Settings to change ${d}.`
        : null;
}
async function assertDatesEditable(manager, userId, ...dates) {
    const window = await loadDateWindow(manager, userId);
    for (const date of dates) {
        const error = lockError(window, date);
        if (error)
            throw new common_1.BadRequestException(error);
    }
}
