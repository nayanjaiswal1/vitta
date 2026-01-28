interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  onSave: () => void;
  saveLoading?: boolean;
}

export const Dialog = ({
  isOpen,
  onClose,
  title,
  children,
  onSave,
  saveLoading,
}: DialogProps) =>
  isOpen ? (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-5">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">{title}</h2>
        {children}
        <div className="flex gap-2 mt-5">
          <button
            onClick={onClose}
            disabled={saveLoading}
            className="flex-1 px-4 py-2 text-sm font-medium bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={saveLoading}
            className="flex-1 px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
          >
            {saveLoading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  ) : null;
