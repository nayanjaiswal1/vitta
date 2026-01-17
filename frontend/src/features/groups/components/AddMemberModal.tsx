import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import { userSearchService, UserSearchResult, Connection } from '@services/userSearch.service';
import {
  Users,
  Mail,
  UserPlus,
  Check,
  Search,
  Loader2,
  X,
  AlertCircle,
} from 'lucide-react';
import Modal from '@components/ui/Modal';
import { toast } from 'react-hot-toast';
import { useDebounce } from '@hooks/useDebounce';

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  existingMemberIds: string[];
}

export function AddMemberModal({
  isOpen,
  onClose,
  groupId,
  existingMemberIds,
}: AddMemberModalProps) {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<UserSearchResult[]>([]);
  const [externalName, setExternalName] = useState('');
  const [showExternalForm, setShowExternalForm] = useState(false);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Fetch user's connections (friends)
  const { data: connections } = useQuery({
    queryKey: ['user-connections'],
    queryFn: userSearchService.getConnections,
  });

  // Search for users
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['user-search', debouncedSearchTerm],
    queryFn: () => userSearchService.search(debouncedSearchTerm, 'name'),
    enabled: debouncedSearchTerm.length >= 2,
  });

  // Add member mutation
  const addMemberMutation = useMutation({
    mutationFn: async (data: { userId?: string; email?: string; externalName?: string }) =>
      groupsApi.addMember(groupId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    },
  });

  const handleClose = () => {
    setSearchTerm('');
    setSelectedUsers([]);
    setExternalName('');
    setShowExternalForm(false);
    onClose();
  };

  const handleSelectUser = (result: UserSearchResult) => {
    if (!result.user) return;

    // Check if already selected
    if (selectedUsers.some((u) => u.user?.id === result.user?.id)) {
      setSelectedUsers((prev) => prev.filter((u) => u.user?.id !== result.user?.id));
    } else {
      setSelectedUsers((prev) => [...prev, result]);
    }
  };

  const handleAddMembers = async () => {
    if (selectedUsers.length === 0 && !externalName.trim()) {
      toast.error('Please select at least one member or add an external contact');
      return;
    }

    let successCount = 0;
    let errorCount = 0;

    // Add selected users
    for (const user of selectedUsers) {
      if (user.user?.id) {
        try {
          await addMemberMutation.mutateAsync({ userId: user.user.id });
          successCount++;
        } catch (error: any) {
          console.error('Failed to add member:', error);
          errorCount++;
        }
      } else if (user.user?.email) {
        // Send invitation
        try {
          await addMemberMutation.mutateAsync({ email: user.user.email });
          successCount++;
        } catch (error: any) {
          console.error('Failed to invite member:', error);
          errorCount++;
        }
      }
    }

    // Add external contact
    if (externalName.trim()) {
      try {
        await addMemberMutation.mutateAsync({ externalName: externalName.trim() });
        successCount++;
      } catch (error: any) {
        console.error('Failed to add external contact:', error);
        errorCount++;
      }
    }

    if (successCount > 0) {
      toast.success(`Added ${successCount} member${successCount > 1 ? 's' : ''} successfully`);
    }
    if (errorCount > 0) {
      toast.error(`Failed to add ${errorCount} member${errorCount > 1 ? 's' : ''}`);
    }

    if (successCount > 0) {
      handleClose();
    }
  };

  const isUserSelected = (userId: string) =>
    selectedUsers.some((u) => u.user?.id === userId);

  const isUserAlreadyMember = (userId: string) =>
    existingMemberIds.includes(userId);

  // Filter connections that are not already members
  const availableConnections = connections?.filter(
    (conn) => !isUserAlreadyMember(conn.user.id)
  );

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add Members" size="lg">
      <div className="space-y-5">
        {/* Search Input */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Search by name, email, or phone
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Type at least 2 characters to search..."
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-gray-400" />
            )}
          </div>
        </div>

        {/* Selected Users */}
        {selectedUsers.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Selected ({selectedUsers.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {selectedUsers.map((user) => (
                <div
                  key={user.user?.id}
                  className="flex items-center gap-2 rounded-full bg-blue-100 py-1 pl-3 pr-1 text-sm text-blue-800"
                >
                  <span>
                    {user.user?.firstName} {user.user?.lastName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectUser(user)}
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-200 hover:bg-blue-300"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search Results */}
        {debouncedSearchTerm.length >= 2 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Search Results
            </label>
            {isSearching ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                <span className="ml-2 text-sm text-gray-500">Searching...</span>
              </div>
            ) : searchResults && searchResults.length > 0 ? (
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-gray-200">
                {searchResults.map((result) => {
                  if (!result.user) return null;
                  const isSelected = isUserSelected(result.user.id);
                  const isMember = isUserAlreadyMember(result.user.id);

                  return (
                    <button
                      key={result.user.id}
                      type="button"
                      onClick={() => !isMember && handleSelectUser(result)}
                      disabled={isMember}
                      className={`flex w-full items-center gap-3 p-3 text-left transition-colors ${
                        isMember
                          ? 'cursor-not-allowed bg-gray-50 opacity-60'
                          : isSelected
                            ? 'bg-blue-50'
                            : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200">
                        <Users className="h-5 w-5 text-gray-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate font-medium text-gray-900">
                          {result.user.firstName} {result.user.lastName}
                        </p>
                        <p className="truncate text-sm text-gray-500">{result.user.email}</p>
                      </div>
                      {isMember ? (
                        <span className="text-xs text-gray-500">Already a member</span>
                      ) : isSelected ? (
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-white">
                          <Check className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-gray-300" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-lg border border-gray-200 p-4 text-center">
                <AlertCircle className="mx-auto h-8 w-8 text-gray-300" />
                <p className="mt-2 text-sm text-gray-500">No users found</p>
                <p className="text-xs text-gray-400">Try a different search term</p>
              </div>
            )}
          </div>
        )}

        {/* Quick Add from Connections */}
        {!debouncedSearchTerm && availableConnections && availableConnections.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Your Connections
            </label>
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-gray-200">
              {availableConnections.map((conn) => {
                const isSelected = isUserSelected(conn.user.id);
                return (
                  <button
                    key={conn.id}
                    type="button"
                    onClick={() =>
                      handleSelectUser({
                        status: 'EXISTING_FRIEND',
                        user: conn.user as any,
                        canAddDirectly: true,
                      })
                    }
                    className={`flex w-full items-center gap-3 p-3 text-left transition-colors ${
                      isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                      <Users className="h-5 w-5 text-green-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium text-gray-900">
                        {conn.user.firstName} {conn.user.lastName}
                      </p>
                      <p className="truncate text-sm text-gray-500">{conn.user.email}</p>
                    </div>
                    {isSelected ? (
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-white">
                        <Check className="h-4 w-4" />
                      </div>
                    ) : (
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-gray-300" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Add External Contact */}
        <div>
          {!showExternalForm ? (
            <button
              type="button"
              onClick={() => setShowExternalForm(true)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-600 hover:bg-gray-50"
            >
              <UserPlus className="h-5 w-5" />
              Add external contact (not on the app)
            </button>
          ) : (
            <div className="rounded-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-gray-700">
                  External Contact Name
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowExternalForm(false);
                    setExternalName('');
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <input
                type="text"
                value={externalName}
                onChange={(e) => setExternalName(e.target.value)}
                placeholder="Enter name..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="mt-1.5 text-xs text-gray-500">
                External contacts can be tracked for expenses but won't receive notifications
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAddMembers}
            disabled={
              addMemberMutation.isPending ||
              (selectedUsers.length === 0 && !externalName.trim())
            }
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {addMemberMutation.isPending
              ? 'Adding...'
              : `Add ${selectedUsers.length + (externalName.trim() ? 1 : 0)} Member${
                  selectedUsers.length + (externalName.trim() ? 1 : 0) !== 1 ? 's' : ''
                }`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
