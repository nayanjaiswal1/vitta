import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import { userSearchService, UserSearchResult } from '@services/userSearch.service';
import { Search, Loader2, X, AlertCircle, UserPlus } from 'lucide-react';
import Modal from '@components/ui/Modal';
import { toast } from 'sonner';
import { useDebounce } from '@hooks/useDebounce';
import { UserRow, ActionButtons } from '@/components/shared';
import { FormInput } from '@/components/ui/form-input';
import { Button } from '@/design-system';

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

  const isUserSelected = (userId: string) => selectedUsers.some((u) => u.user?.id === userId);

  const isUserAlreadyMember = (userId: string) => existingMemberIds.includes(userId);

  // Filter connections that are not already members
  const availableConnections = connections?.filter((conn) => !isUserAlreadyMember(conn.user.id));

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add Members" size="lg">
      <div className="space-y-5">
        {/* Search Input */}
        <FormInput
          label="Search by name, email, or phone"
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Type at least 2 characters to search..."
          leftIcon={Search}
          isLoading={isSearching}
          containerClassName="mb-4"
        />

        {/* Selected Users */}
        {selectedUsers.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Selected ({selectedUsers.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {selectedUsers.map((user) => (
                <div
                  key={user.user?.id}
                  className="flex items-center gap-2 rounded-full bg-primary/10 py-1 pl-3 pr-1 text-sm text-primary"
                >
                  <span>
                    {user.user?.firstName} {user.user?.lastName}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove person"
                    onClick={() => handleSelectUser(user)}
                    className="h-5 w-5 rounded-full bg-primary/20 hover:bg-primary/30 p-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search Results */}
        {debouncedSearchTerm.length >= 2 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Search Results
            </label>
            {isSearching ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="ml-2 text-sm text-muted-foreground">Searching...</span>
              </div>
            ) : searchResults && searchResults.length > 0 ? (
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-border">
                {searchResults.map((result) => {
                  if (!result.user) return null;
                  const isSelected = isUserSelected(result.user.id);
                  const isMember = isUserAlreadyMember(result.user.id);

                  return (
                    <UserRow
                      key={result.user.id}
                      id={result.user.id}
                      firstName={result.user.firstName}
                      lastName={result.user.lastName}
                      email={result.user.email}
                      isSelected={isSelected}
                      isDisabled={isMember}
                      disabledReason="Already a member"
                      onClick={() => handleSelectUser(result)}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="rounded-lg border border-border p-4 text-center">
                <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">No users found</p>
                <p className="text-xs text-muted-foreground">Try a different search term</p>
              </div>
            )}
          </div>
        )}

        {/* Quick Add from Connections */}
        {!debouncedSearchTerm && availableConnections && availableConnections.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Your Connections
            </label>
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-border">
              {availableConnections.map((conn) => {
                const isSelected = isUserSelected(conn.user.id);
                return (
                  <UserRow
                    key={conn.id}
                    id={conn.user.id}
                    firstName={conn.user.firstName}
                    lastName={conn.user.lastName}
                    email={conn.user.email}
                    isSelected={isSelected}
                    iconVariant="connection"
                    onClick={() =>
                      handleSelectUser({
                        status: 'EXISTING_FRIEND',
                        user: conn.user as any,
                        canAddDirectly: true,
                      })
                    }
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Add External Contact */}
        <div>
          {!showExternalForm ? (
            <Button
              variant="ghost"
              type="button"
              onClick={() => setShowExternalForm(true)}
              className="w-full border border-dashed border-border p-4 text-muted-foreground hover:bg-accent/50"
            >
              <UserPlus className="h-5 w-5" />
              Add external contact (not on the app)
            </Button>
          ) : (
            <div className="rounded-lg border border-border p-4">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-foreground">External Contact Name</label>
                <Button
                  type="button"
                  onClick={() => {
                    setShowExternalForm(false);
                    setExternalName('');
                  }}
                  variant="ghost"
                  size="icon"
                  aria-label="Close contact form"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <FormInput
                aria-label="External contact name"
                type="text"
                value={externalName}
                onChange={(e) => setExternalName(e.target.value)}
                placeholder="Enter name..."
                helperText="External contacts can be tracked for expenses but won't receive notifications"
              />
            </div>
          )}
        </div>

        {/* Actions */}
        <ActionButtons
          onCancel={handleClose}
          onSubmit={handleAddMembers}
          submitLabel={
            addMemberMutation.isPending
              ? 'Adding...'
              : `Add ${selectedUsers.length + (externalName.trim() ? 1 : 0)} Member${selectedUsers.length + (externalName.trim() ? 1 : 0) !== 1 ? 's' : ''}`
          }
          isLoading={addMemberMutation.isPending}
          isDisabled={selectedUsers.length === 0 && !externalName.trim()}
        />
      </div>
    </Modal>
  );
}
