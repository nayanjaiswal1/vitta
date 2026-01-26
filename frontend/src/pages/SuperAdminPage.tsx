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
} from '@mui/material';
import {
  Edit as EditIcon,
  Block as BlockIcon,
  CheckCircle as CheckCircleIcon,
  Person as PersonIcon,
  AttachMoney as MoneyIcon,
  Flag as FlagIcon,
  Settings as SettingsIcon,
  Search as SearchIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { SubscriptionTier, FeatureFlag, FEATURE_ACCESS } from '@/config/subscription-config';
import api from '@/services/api';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  subscriptionTier: SubscriptionTier;
  createdAt: string;
  subscription?: {
    id: string;
    status: string;
    startDate: string;
    endDate: string | null;
    billingCycle: string;
  };
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export default function SuperAdminPage() {
  const [tabValue, setTabValue] = useState(0);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');

  // Dialogs
  const [editUserDialog, setEditUserDialog] = useState(false);
  const [editSubscriptionDialog, setEditSubscriptionDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Form states
  const [editTier, setEditTier] = useState<SubscriptionTier>(SubscriptionTier.FREE);
  const [editRole, setEditRole] = useState('USER');
  const [featureFlagOverrides, setFeatureFlagOverrides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadUsers();
  }, [page]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/admin/users?page=${page}&limit=20`);
      setUsers(response.data.users);
      setTotalPages(response.data.pages);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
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
    } catch (error) {
      console.error('Failed to update user role:', error);
    }
  };

  const handleSaveSubscription = async () => {
    if (!selectedUser) return;

    try {
      await api.patch(`/admin/users/${selectedUser.id}/subscription`, {
        tier: editTier,
        featureOverrides: featureFlagOverrides
      });
      setEditSubscriptionDialog(false);
      setFeatureFlagOverrides({});
      loadUsers();
    } catch (error) {
      console.error('Failed to update subscription:', error);
    }
  };

  const handleSuspendUser = async (userId: string, suspend: boolean) => {
    try {
      await api.post(`/admin/users/${userId}/suspend`, { suspended: suspend });
      loadUsers();
    } catch (error) {
      console.error('Failed to suspend user:', error);
    }
  };

  const getTierColor = (tier: SubscriptionTier) => {
    switch (tier) {
      case SubscriptionTier.FREE: return 'default';
      case SubscriptionTier.BASIC: return 'primary';
      case SubscriptionTier.PREMIUM: return 'secondary';
      case SubscriptionTier.ENTERPRISE: return 'success';
      default: return 'default';
    }
  };

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.lastName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Super Admin Dashboard
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage users, subscriptions, and feature flags
        </Typography>
      </Box>

      {/* Summary Cards */}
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
                <MoneyIcon color="success" sx={{ fontSize: 40 }} />
                <Box>
                  <Typography variant="h4">
                    {users.filter(u => u.subscriptionTier !== SubscriptionTier.FREE).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Paid Users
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
                  <Typography variant="h4">
                    {Object.keys(FeatureFlag).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Feature Flags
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
                  <Typography variant="h4">4</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Subscription Tiers
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ width: '100%' }}>
        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
          <Tab label="User Management" />
          <Tab label="Subscription Management" />
          <Tab label="Feature Flags" />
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
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={loadUsers}
              >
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
                          <Typography variant="body2" fontWeight="medium">
                            {user.firstName} {user.lastName}
                          </Typography>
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
                        <TableCell>
                          {new Date(user.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell align="right">
                          <Tooltip title="Edit User">
                            <IconButton
                              size="small"
                              onClick={() => handleEditUser(user)}
                            >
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
                          <Tooltip title="Suspend User">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleSuspendUser(user.id, true)}
                            >
                              <BlockIcon fontSize="small" />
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

        {/* Tab 1: Subscription Management */}
        <TabPanel value={tabValue} index={1}>
          <Box sx={{ p: 3 }}>
            <Alert severity="info" sx={{ mb: 3 }}>
              Manage user subscriptions and tier assignments. Changes take effect immediately.
            </Alert>

            <Grid container spacing={3}>
              {Object.values(SubscriptionTier).map((tier) => (
                <Grid item xs={12} md={6} lg={3} key={tier}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        {tier}
                      </Typography>
                      <Typography variant="h4" color="primary">
                        {users.filter(u => u.subscriptionTier === tier).length}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Active Users
                      </Typography>
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="caption" display="block">
                          Features: {FEATURE_ACCESS ?
                            Object.values(FeatureFlag).filter(f =>
                              FEATURE_ACCESS[f]?.includes(tier)
                            ).length : 0
                          }
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            <Box sx={{ mt: 4 }}>
              <Typography variant="h6" gutterBottom>
                Recent Subscription Changes
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>User</TableCell>
                      <TableCell>From Tier</TableCell>
                      <TableCell>To Tier</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        <Typography variant="body2" color="text.secondary">
                          No recent changes
                        </Typography>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          </Box>
        </TabPanel>

        {/* Tab 2: Feature Flags */}
        <TabPanel value={tabValue} index={2}>
          <Box sx={{ p: 3 }}>
            <Alert severity="info" sx={{ mb: 3 }}>
              Configure feature flags and their availability across subscription tiers.
            </Alert>

            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Feature Flag</TableCell>
                    <TableCell align="center">FREE</TableCell>
                    <TableCell align="center">BASIC</TableCell>
                    <TableCell align="center">PREMIUM</TableCell>
                    <TableCell align="center">ENTERPRISE</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {Object.values(FeatureFlag).map((flag) => {
                    const tiers = FEATURE_ACCESS[flag] || [];
                    return (
                      <TableRow key={flag} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight="medium">
                            {flag.replace(/_/g, ' ')}
                          </Typography>
                        </TableCell>
                        {Object.values(SubscriptionTier).map((tier) => (
                          <TableCell key={tier} align="center">
                            {tiers.includes(tier) ? (
                              <CheckCircleIcon color="success" fontSize="small" />
                            ) : (
                              <BlockIcon color="disabled" fontSize="small" />
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </TabPanel>

        {/* Tab 3: System Settings */}
        <TabPanel value={tabValue} index={3}>
          <Box sx={{ p: 3 }}>
            <Alert severity="warning" sx={{ mb: 3 }}>
              System settings affect all users. Use with caution.
            </Alert>

            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Global Settings
                    </Typography>
                    <Stack spacing={2}>
                      <FormControlLabel
                        control={<Switch defaultChecked />}
                        label="Enable New User Registrations"
                      />
                      <FormControlLabel
                        control={<Switch defaultChecked />}
                        label="Allow Free Trial"
                      />
                      <FormControlLabel
                        control={<Switch defaultChecked />}
                        label="Enable Email Notifications"
                      />
                      <FormControlLabel
                        control={<Switch />}
                        label="Maintenance Mode"
                      />
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Default Limits
                    </Typography>
                    <Stack spacing={2}>
                      <TextField
                        label="Free Trial Days"
                        type="number"
                        defaultValue={14}
                        fullWidth
                        size="small"
                      />
                      <TextField
                        label="Max Accounts (Free)"
                        type="number"
                        defaultValue={2}
                        fullWidth
                        size="small"
                      />
                      <TextField
                        label="Max Transactions (Free)"
                        type="number"
                        defaultValue={50}
                        fullWidth
                        size="small"
                      />
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Box sx={{ mt: 3 }}>
              <Button variant="contained" color="primary">
                Save System Settings
              </Button>
            </Box>
          </Box>
        </TabPanel>
      </Paper>

      {/* Edit User Role Dialog */}
      <Dialog open={editUserDialog} onClose={() => setEditUserDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit User Role</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            {selectedUser && (
              <>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  User: {selectedUser.firstName} {selectedUser.lastName} ({selectedUser.email})
                </Typography>
                <FormControl fullWidth sx={{ mt: 2 }}>
                  <InputLabel>Role</InputLabel>
                  <Select
                    value={editRole}
                    label="Role"
                    onChange={(e) => setEditRole(e.target.value)}
                  >
                    <MenuItem value="USER">User</MenuItem>
                    <MenuItem value="ADMIN">Admin</MenuItem>
                    <MenuItem value="SUPER_ADMIN">Super Admin</MenuItem>
                  </Select>
                </FormControl>
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditUserDialog(false)}>Cancel</Button>
          <Button onClick={handleSaveUserRole} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Subscription Dialog */}
      <Dialog
        open={editSubscriptionDialog}
        onClose={() => setEditSubscriptionDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Edit User Subscription</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            {selectedUser && (
              <>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  User: {selectedUser.firstName} {selectedUser.lastName} ({selectedUser.email})
                </Typography>

                <FormControl fullWidth sx={{ mt: 2 }}>
                  <InputLabel>Subscription Tier</InputLabel>
                  <Select
                    value={editTier}
                    label="Subscription Tier"
                    onChange={(e) => setEditTier(e.target.value as SubscriptionTier)}
                  >
                    {Object.values(SubscriptionTier).map((tier) => (
                      <MenuItem key={tier} value={tier}>
                        {tier}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
                  Feature Overrides (Optional)
                </Typography>
                <Alert severity="info" sx={{ mb: 2 }}>
                  Enable specific features for this user regardless of their tier.
                </Alert>

                <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
                  {Object.values(FeatureFlag).slice(0, 10).map((flag) => (
                    <FormControlLabel
                      key={flag}
                      control={
                        <Switch
                          checked={featureFlagOverrides[flag] || false}
                          onChange={(e) =>
                            setFeatureFlagOverrides({
                              ...featureFlagOverrides,
                              [flag]: e.target.checked,
                            })
                          }
                        />
                      }
                      label={flag.replace(/_/g, ' ')}
                    />
                  ))}
                </Box>
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setEditSubscriptionDialog(false);
            setFeatureFlagOverrides({});
          }}>
            Cancel
          </Button>
          <Button onClick={handleSaveSubscription} variant="contained">
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
