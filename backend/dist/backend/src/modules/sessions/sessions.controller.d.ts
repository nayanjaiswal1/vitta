import { SessionsService } from './sessions.service';
import { SessionResponseDto } from './dto/session-response.dto';
export declare class SessionsController {
    private readonly sessionsService;
    constructor(sessionsService: SessionsService);
    getActiveSessions(req: any): Promise<SessionResponseDto[]>;
    revokeSession(sessionId: string, req: any): Promise<void>;
    revokeAllSessions(req: any): Promise<{
        message: string;
        count: number;
    }>;
}
