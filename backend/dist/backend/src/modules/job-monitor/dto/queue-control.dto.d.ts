export declare enum QueueAction {
    PAUSE = "pause",
    RESUME = "resume",
    CLEAN = "clean",
    DRAIN = "drain"
}
export declare class QueueControlDto {
    action: QueueAction;
    grace?: number;
}
