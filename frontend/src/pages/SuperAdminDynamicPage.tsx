import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Grid,
  Paper,
  Typography,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Alert,
  Pagination,
  Card,
  CardContent,
  Stack,
  Tooltip,
  Switch,
  FormControlLabel,
  Snackbar,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  Block as BlockIcon,
  Person as PersonIcon,
  AttachMoney as MoneyIcon,
  Flag as FlagIcon,
  Settings as SettingsIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import { SubscriptionTier } from '@/config/subscription-config';
import api from '@/services/api';
import featureFlagsApi, { FeatureFlag, FeatureStats } from '@/services/featureFlagsApi';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  subscriptionTier: SubscriptionTier;
  createdAt: string;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} id={`admin-tabpanel-${index}`} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export default function SuperAdminDynamicPage() {
  const [tabValue, setTabValue] = useState(0);
  const [users, setUsers] = useState<User[]>([]);
  const [features, setFeatures] = useState<FeatureFlag[]>([]);
  const [stats, setStats] = useState<FeatureStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error',
  });

  // Dialogs
  const [editUserDialog, setEditUserDialog] = useState(false);
  const [editSubscriptionDialog, setEditSubscriptionDialog] = useState(false);
  const [createFeatureDialog, setCreateFeatureDialog] = useState(false);
  const [editFeatureDialog, setEditFeatureDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedFeature, setSelectedFeature] = useState<FeatureFlag | null>(null);

  // Form states
  const [editTier, setEditTier] = useState<SubscriptionTier>(SubscriptionTier.FREE);
  const [editRole, setEditRole] = useState('USER');
  const [featureFlagOverrides, setFeatureFlagOverrides] = useState<Record<string, boolean>>({});

  // New feature form
  const [newFeatureKey, setNewFeatureKey] = useState('');
  const [newFeatureName, setNewFeatureName] = useState('');
  const [newFeatureDesc, setNewFeatureDesc] = useState('');
  const [newFeatureCategory, setNewFeatureCategory] = useState('');
  const [newFeatureTiers, setNewFeatureTiers] = useState<SubscriptionTier[]>([]);

  useEffect(() => {
    loadUsers();
    loadFeatures();
    loadStats();
  }, [page]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/admin/users?page=${page}&limit=20`);
      setUsers(response.data.users);
      setTotalPages(response.data.pages);
    } catch (error) {
      showSnackbar('Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadFeatures = async () => {
    try {
      const data = await featureFlagsApi.getAllFeatures();
      setFeatures(data);
    } catch (error) {
      showSnackbar('Failed to load features', 'error');
    }
  };

  const loadStats = async () => {
    try {
      const data = await featureFlagsApi.getFeatureStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const showSnackbar = (message: string, severity: 'success' | 'error') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditRole(user.role);
    setEditUserDialog(true);
  };

  const handleEditSubscription = (user: User) => {
    setSelectedUser(user);
    setEditTier(user.subscriptionTier);
    setEditSubscriptionDialog(true);
  };

  const handleSaveUserRole = async () => {
    if (!selectedUser) return;

    try {
      await api.patch(`/admin/users/${selectedUser.id}/role`, { role: editRole });
      setEditUserDialog(false);
      loadUsers();
      showSnackbar('User role updated', 'success');
    } catch (error) {
      showSnackbar('Failed to update user role', 'error');
    }
  };

  const handleSaveSubscription = async () => {
    if (!selectedUser) return;

    try {
      await api.patch(`/admin/users/${selectedUser.id}/subscription`, {
        tier: editTier,
        featureOverrides: featureFlagOverrides,
      });

      // Also batch set overrides via feature flags API
      if (Object.keys(featureFlagOverrides).length > 0) {
        await featureFlagsApi.batchSetUserOverrides(selectedUser.id, {
          overrides: featureFlagOverrides,
          reason: 'Admin override from Super Admin panel',
        });
      }

      setEditSubscriptionDialog(false);
      setFeatureFlagOverrides({});
      loadUsers();
      showSnackbar('Subscription updated', 'success');
    } catch (error) {
      showSnackbar('Failed to update subscription', 'error');
    }
  };

  const handleCreateFeature = async () => {
    try {
      await featureFlagsApi.createFeature({
        key: newFeatureKey,
        name: newFeatureName,
        description: newFeatureDesc,
        category: newFeatureCategory,
        tiers: newFeatureTiers,
      });

      setCreateFeatureDialog(false);
      resetNewFeatureForm();
      loadFeatures();
      loadStats();
      showSnackbar('Feature created successfully', 'success');
    } catch (error) {
      showSnackbar('Failed to create feature', 'error');
    }
  };

  const handleUpdateFeature = async () => {
    if (!selectedFeature) return;

    try {
      const tiers = selectedFeature.tierAccess.filter((ta) => ta.isEnabled).map((ta) => ta.tier);

      await featureFlagsApi.updateFeature(selectedFeature.id, {
        name: selectedFeature.name,
        description: selectedFeature.description,
        category: selectedFeature.category,
        isActive: selectedFeature.isActive,
        tiers,
      });

      setEditFeatureDialog(false);
      loadFeatures();
      loadStats();
      showSnackbar('Feature updated successfully', 'success');
    } catch (error) {
      showSnackbar('Failed to update feature', 'error');
    }
  };

  const handleDeleteFeature = async (id: string, isSystem: boolean) => {
    if (isSystem) {
      showSnackbar('Cannot delete system features', 'error');
      return;
    }

    if (!confirm('Are you sure you want to delete this feature?')) return;

    try {
      await featureFlagsApi.deleteFeature(id);
      loadFeatures();
      loadStats();
      showSnackbar('Feature deleted successfully', 'success');
    } catch (error) {
      showSnackbar('Failed to delete feature', 'error');
    }
  };

  const handleRefreshCache = async () => {
    try {
      await featureFlagsApi.refreshCache();
      showSnackbar('Cache refreshed successfully', 'success');
    } catch (error) {
      showSnackbar('Failed to refresh cache', 'error');
    }
  };

  const resetNewFeatureForm = () => {
    setNewFeatureKey('');
    setNewFeatureName('');
    setNewFeatureDesc('');
    setNewFeatureCategory('');
    setNewFeatureTiers([]);
  };

  const getTierColor = (tier: SubscriptionTier) => {
    switch (tier) {
      case SubscriptionTier.FREE:
        return 'default';
      case SubscriptionTier.BASIC:
        return 'primary';
      case SubscriptionTier.PREMIUM:
        return 'secondary';
      case SubscriptionTier.ENTERPRISE:
        return 'success';
      default:
        return 'default';
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.lastName?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const groupedFeatures = features.reduce(
    (acc, feature) => {
      const cat = feature.category || 'Uncategorized';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(feature);
      return acc;
    },
    {} as Record<string, FeatureFlag[]>,
  );

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Super Admin Dashboard (Dynamic)
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage users, subscriptions, and dynamic feature flags from database
        </Typography>
      </Box>

      {/* Summary Cards */}
      {stats && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Stack direction="row" spacing={2} alignItems="center">
                  <PersonIcon color="primary" sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="h4">{users.length}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Users
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Stack direction="row" spacing={2} alignItems="center">
                  <FlagIcon color="warning" sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="h4">{stats.totalFeatures}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Features
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Stack direction="row" spacing={2} alignItems="center">
                  <CheckCircleIcon color="success" sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="h4">{stats.activeFeatures}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Active Features
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Stack direction="row" spacing={2} alignItems="center">
                  <SettingsIcon color="info" sx={{ fontSize: 40 }} />
                  <Box>
                    <Typography variant="h4">
                      {Object.keys(stats.featuresByCategory).length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Categories
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      <Paper sx={{ width: '100%' }}>
        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
          <Tab label="User Management" />
          <Tab label="Feature Flags" />
          <Tab label="Subscription Stats" />
          <Tab label="System Settings" />
        </Tabs>

        {/* Tab 0: User Management */}
        <TabPanel value={tabValue} index={0}>
          <Box sx={{ p: 3 }}>
            <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
              <TextField
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                fullWidth
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
              />
              <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadUsers}>
                Refresh
              </Button>
            </Stack>

            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>User</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Subscription</TableCell>
                    <TableCell>Joined</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : filteredUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        No users found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredUsers.map((user) => (
                      <TableRow key={user.id} hover>
                        <TableCell>
                          {user.firstName} {user.lastName}
                        </TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Chip label={user.role} size="small" />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={user.subscriptionTier}
                            size="small"
                            color={getTierColor(user.subscriptionTier)}
                          />
                        </TableCell>
                        <TableCell>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell align="right">
                          <Tooltip title="Edit User">
                            <IconButton size="small" onClick={() => handleEditUser(user)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit Subscription">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleEditSubscription(user)}
                            >
                              <MoneyIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(e, value) => setPage(value)}
                color="primary"
              />
            </Box>
          </Box>
        </TabPanel>

        {/* Tab 1: Feature Flags */}
        <TabPanel value={tabValue} index={1}>
          <Box sx={{ p: 3 }}>
            <Stack direction="row" spacing={2} sx={{ mb: 3 }} justifyContent="space-between">
              <Typography variant="h6">Dynamic Feature Flags</Typography>
              <Stack direction="row" spacing={1}>
                <Button variant="outlined" startIcon={<RefreshIcon />} onClick={handleRefreshCache}>
                  Refresh Cache
                </Button>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => setCreateFeatureDialog(true)}
                >
                  Create Feature
                </Button>
              </Stack>
            </Stack>

            <Alert severity="info" sx={{ mb: 3 }}>
              Feature flags are stored in the database and can be managed dynamically. Changes are
              cached for performance and refresh every 5 minutes.
            </Alert>

            {Object.entries(groupedFeatures).map(([category, categoryFeatures]) => (
              <Box key={category} sx={{ mb: 4 }}>
                <Typography variant="h6" gutterBottom>
                  {category} ({categoryFeatures.length})
                </Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ mb: 2 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Key</TableCell>
                        <TableCell>Name</TableCell>
                        <TableCell align="center">Active</TableCell>
                        <TableCell align="center">FREE</TableCell>
                        <TableCell align="center">BASIC</TableCell>
                        <TableCell align="center">PREMIUM</TableCell>
                        <TableCell align="center">ENTERPRISE</TableCell>
                        <TableCell align="right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {categoryFeatures.map((feature) => {
                        const tiers = feature.tierAccess.reduce((acc, ta) => {
                          if (ta.isEnabled) acc.add(ta.tier);
                          return acc;
                        }, new Set<SubscriptionTier>());

                        return (
                          <TableRow key={feature.id} hover>
                            <TableCell>
                              <code>{feature.key}</code>
                            </TableCell>
                            <TableCell>{feature.name}</TableCell>
                            <TableCell align="center">
                              {feature.isActive ? (
                                <CheckCircleIcon color="success" fontSize="small" />
                              ) : (
                                <BlockIcon color="disabled" fontSize="small" />
                              )}
                            </TableCell>
                            {Object.values(SubscriptionTier).map((tier) => (
                              <TableCell key={tier} align="center">
                                {tiers.has(tier) ? (
                                  <CheckCircleIcon color="success" fontSize="small" />
                                ) : (
                                  <BlockIcon color="disabled" fontSize="small" />
                                )}
                              </TableCell>
                            ))}
                            <TableCell align="right">
                              <Tooltip title="Edit">
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    setSelectedFeature(feature);
                                    setEditFeatureDialog(true);
                                  }}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              {!feature.isSystem && (
                                <Tooltip title="Delete">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={() =>
                                      handleDeleteFeature(feature.id, feature.isSystem)
                                    }
                                  >
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            ))}
          </Box>
        </TabPanel>

        {/* Tab 2: Subscription Stats */}
        <TabPanel value={tabValue} index={2}>
          <Box sx={{ p: 3 }}>
            {stats && (
              <Grid container spacing={3}>
                {Object.values(SubscriptionTier).map((tier) => (
                  <Grid item xs={12} md={6} lg={3} key={tier}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          {tier}
                        </Typography>
                        <Typography variant="h4" color="primary">
                          {users.filter((u) => u.subscriptionTier === tier).length}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Active Users
                        </Typography>
                        <Box sx={{ mt: 2 }}>
                          <Typography variant="caption" display="block">
                            Features: {stats.featuresByTier[tier]}
                          </Typography>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        </TabPanel>

        {/* Tab 3: System Settings */}
        <TabPanel value={tabValue} index={3}>
          <Box sx={{ p: 3 }}>
            <Alert severity="info" sx={{ mb: 3 }}>
              System settings are stored in the database and managed dynamically through feature
              flags.
            </Alert>
            <Typography variant="body1">
              Use the Feature Flags tab to manage system-level configurations.
            </Typography>
          </Box>
        </TabPanel>
      </Paper>

      {/* Dialogs remain the same as before... */}
      {/* Shortened for brevity - keep existing dialog implementations */}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
      />
    </Container>
  );
}
