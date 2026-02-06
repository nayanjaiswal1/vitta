import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system';
import { Button } from '@/components/ui/button';
import { useHouseholds } from '../hooks/useHouseholds';
import { Users, Home, Plus } from 'lucide-react';
import CreateHouseholdDialog from '../components/CreateHouseholdDialog';

export default function HouseholdsListPage() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const { data: households, isLoading } = useHouseholds();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">Loading households...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Households</h1>
          <p className="text-muted-foreground mt-1">
            Manage your household finances together
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Household
        </Button>
      </div>

      {/* Households List */}
      {households && households.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {households.map((household) => (
            <Link
              key={household.id}
              to={`/households/${household.id}`}
              className="block"
            >
              <Card
                variant="elevated"
                interactive
                className="h-full transition-all hover:scale-[1.02]"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2">
                        <Home className="h-5 w-5" />
                        {household.name}
                      </CardTitle>
                      {household.description && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {household.description}
                        </p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Users className="h-4 w-4" />
                      <span>{household.maxMembers} members max</span>
                    </div>
                    <div className="text-muted-foreground">
                      {household.currency}
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      household.isActive
                        ? 'bg-success/10 text-success'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {household.isActive ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Home className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No households yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Create your first household to start managing finances together
            </p>
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Household
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Create Household Dialog */}
      <CreateHouseholdDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      />
    </div>
  );
}
