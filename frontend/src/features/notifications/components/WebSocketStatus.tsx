export function WebSocketStatus() {
  return (
    <div className="rounded-lg border border-primary/20 bg-primary/10 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-3 w-3">
          <span className="absolute inline-flex h-3 w-3 animate-ping rounded-full bg-primary/10 opacity-75"></span>
          <span className="relative inline-flex h-3 w-3 rounded-full bg-primary/10"></span>
        </div>
        <div>
          <p className="text-sm font-medium text-primary">Real-time notifications enabled</p>
          <p className="text-xs text-primary">
            You'll receive instant updates for budget alerts, reminders, and more
          </p>
        </div>
      </div>
    </div>
  );
}
