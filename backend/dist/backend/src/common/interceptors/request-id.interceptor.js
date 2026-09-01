"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var RequestIdInterceptor_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestIdInterceptor = exports.CORRELATION_ID_HEADER = exports.REQUEST_ID_HEADER = void 0;
const common_1 = require("@nestjs/common");
const operators_1 = require("rxjs/operators");
const uuid_1 = require("uuid");
exports.REQUEST_ID_HEADER = 'x-request-id';
exports.CORRELATION_ID_HEADER = 'x-correlation-id';
let RequestIdInterceptor = RequestIdInterceptor_1 = class RequestIdInterceptor {
    constructor() {
        this.logger = new common_1.Logger(RequestIdInterceptor_1.name);
    }
    intercept(context, next) {
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse();
        let requestId = request.headers[exports.REQUEST_ID_HEADER];
        let correlationId = request.headers[exports.CORRELATION_ID_HEADER];
        if (!requestId) {
            requestId = (0, uuid_1.v4)();
        }
        if (!correlationId) {
            correlationId = requestId;
        }
        request.requestId = requestId;
        request.correlationId = correlationId;
        response.setHeader(exports.REQUEST_ID_HEADER, requestId);
        response.setHeader(exports.CORRELATION_ID_HEADER, correlationId);
        const startTime = Date.now();
        return next.handle().pipe((0, operators_1.tap)({
            next: () => {
                const duration = Date.now() - startTime;
                this.logger.log({
                    requestId,
                    correlationId,
                    method: request.method,
                    path: request.url,
                    statusCode: response.statusCode,
                    duration: `${duration}ms`,
                });
            },
            error: (error) => {
                const duration = Date.now() - startTime;
                this.logger.error({
                    requestId,
                    correlationId,
                    method: request.method,
                    path: request.url,
                    statusCode: response.statusCode,
                    duration: `${duration}ms`,
                    error: error.message,
                    stack: error.stack,
                });
            },
        }));
    }
};
exports.RequestIdInterceptor = RequestIdInterceptor;
exports.RequestIdInterceptor = RequestIdInterceptor = RequestIdInterceptor_1 = __decorate([
    (0, common_1.Injectable)()
], RequestIdInterceptor);
//# sourceMappingURL=request-id.interceptor.js.map