interface ActionButtonProps {
  onClick: () => void;
  icon: any;
  color: string;
  title: string;
}

export const ActionButton = ({ onClick, icon: Icon, color, title }: ActionButtonProps) => (
  <button
    onClick={onClick}
    className={`p-1.5 hover:bg-${color}-50 text-${color}-600 rounded`}
    title={title}
  >
    <Icon className="w-3.5 h-3.5" />
  </button>
);
