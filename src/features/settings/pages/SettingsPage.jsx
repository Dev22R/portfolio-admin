import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Info,
  LogOut,
  Moon,
  Send,
  Smartphone,
  Sun,
  Trash2,
  Activity,
} from 'lucide-react';
import { useTheme } from '@/app/ThemeContext';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  DEVICES_QUERY_KEY,
  useEnablePushMutation,
  usePushCapability,
  usePushDevices,
  useSendTestPushMutation,
  useTogglePushPreferenceMutation,
} from '@/features/notifications/hooks/usePushManager';
import { notificationsApi } from '@/features/notifications/api/notificationsApi';
import { deleteLocalFcmToken, getExistingFcmTokenSilently } from '@/lib/firebase';
import { probeBackendHealth } from '@/lib/apiClient';
import { env, getApiBaseUrl } from '@/lib/env';
import { formatRelativeTime } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Toggle';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Logo } from '@/components/Logo';

/**
 * Settings page: Push notifications, Appearance, Security (logout), and About/Health.
 */
export function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { admin, logout } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const { capability, refreshCapability } = usePushCapability();
  const devicesQuery = usePushDevices(true);
  const enablePush = useEnablePushMutation(() => void refreshCapability());
  const togglePref = useTogglePushPreferenceMutation();
  const sendTest = useSendTestPushMutation();

  const [removeDeviceTarget, setRemoveDeviceTarget] = useState(null);
  const [removingDevice, setRemovingDevice] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const healthQuery = useQuery({
    queryKey: ['system', 'health'],
    queryFn: async () => {
      const [health, ready] = await Promise.allSettled([
        probeBackendHealth('/health'),
        probeBackendHealth('/ready'),
      ]);
      return {
        health: health.status === 'fulfilled' ? health.value : { ok: false },
        ready: ready.status === 'fulfilled' ? ready.value : { ok: false },
      };
    },
    retry: false,
  });

  const pushEnabled = Boolean(devicesQuery.data?.enabled);
  const devices = devicesQuery.data?.devices || [];

  const handleRemoveCurrentDevice = async () => {
    setRemovingDevice(true);
    try {
      const token = await getExistingFcmTokenSilently();
      if (!token) {
        showToast({
          title: 'Cannot remove remote device',
          description:
            'The backend unregister endpoint requires the full device token, which is only available on that device.',
          variant: 'info',
        });
        setRemoveDeviceTarget(null);
        return;
      }
      await notificationsApi.unregister({ token });
      await deleteLocalFcmToken();
      qc.invalidateQueries({ queryKey: DEVICES_QUERY_KEY });
      showToast({ title: 'Device removed', variant: 'success' });
      setRemoveDeviceTarget(null);
    } catch (err) {
      showToast({
        title: 'Could not remove device',
        description: err?.message || 'Please try again.',
        variant: 'error',
      });
    } finally {
      setRemovingDevice(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Notifications */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Push Notifications</CardTitle>
            <CardDescription>Instant alerts when someone submits your contact form</CardDescription>
          </div>
          {capability.permission === 'granted' ? (
            <Badge variant="success">Allowed</Badge>
          ) : capability.permission === 'denied' ? (
            <Badge variant="danger">Blocked</Badge>
          ) : (
            <Badge variant="neutral">Not enabled</Badge>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {/* iOS Add-to-Home-Screen hint */}
          {capability.iosNeedsInstall ? (
            <div className="bg-info/10 border-info/30 text-fg flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs">
              <Info className="text-info mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Add to Home Screen to enable notifications.</p>
                <p className="text-fg-muted mt-0.5">
                  On iPhone/iPad (iOS 16.4+), tap Share → Add to Home Screen, then open the installed
                  app.
                </p>
              </div>
            </div>
          ) : null}

          {!capability.supported && !capability.iosNeedsInstall && capability.checked ? (
            <div className="bg-surface-muted border-border text-fg-muted flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs">
              <BellOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{capability.reason}</span>
            </div>
          ) : null}

          {capability.permission === 'denied' ? (
            <div className="bg-danger/10 border-danger/30 text-fg rounded-2xl border p-3.5 text-xs">
              <p className="text-danger font-semibold">Notifications are blocked in your browser</p>
              <p className="text-fg-muted mt-1">
                Open your browser site settings for this URL, set Notifications to Allow, and reload.
              </p>
            </div>
          ) : null}

          {devicesQuery.isLoading ? (
            <SkeletonCard lines={2} className="border-0 p-0" />
          ) : (
            <>
              <div className="bg-surface-muted/60 border-border rounded-2xl border p-3.5">
                <Toggle
                  checked={pushEnabled}
                  disabled={!capability.supported || togglePref.isPending}
                  onChange={(next) => togglePref.mutate(next)}
                  label="Master push notifications"
                  description="Enable or pause push alerts across your account"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {capability.supported && capability.permission !== 'granted' ? (
                  <Button
                    onClick={() => enablePush.mutate(undefined)}
                    loading={enablePush.isPending}
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    Enable on this device
                  </Button>
                ) : null}

                <Button
                  variant="secondary"
                  onClick={() => sendTest.mutate()}
                  loading={sendTest.isPending}
                  disabled={!pushEnabled || devices.length === 0}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send test notification
                </Button>
              </div>

              {/* Registered Devices */}
              <div className="space-y-2 pt-1">
                <p className="text-fg-muted text-xs font-semibold uppercase tracking-wider">
                  Registered Devices ({devices.length})
                </p>
                {devices.length === 0 ? (
                  <p className="text-fg-muted text-xs">No devices registered yet.</p>
                ) : (
                  <ul className="divide-border divide-y rounded-2xl border border-border">
                    {devices.map((dev) => (
                      <li
                        key={dev.id}
                        className="flex items-center justify-between gap-3 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Smartphone
                            className="text-fg-muted h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-fg truncate text-sm font-medium">
                              {dev.deviceLabel || `${dev.browser || 'Browser'} on ${dev.os || 'Device'}`}
                            </p>
                            <p className="text-fg-muted text-[11px]">
                              Token ••••{dev.tokenSuffix} · Used{' '}
                              {formatRelativeTime(dev.lastUsedAt)}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Remove device"
                          onClick={() => setRemoveDeviceTarget(dev)}
                        >
                          <Trash2 className="text-danger h-4 w-4" aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose light or dark interface theme</CardDescription>
          </div>
          {theme === 'dark' ? (
            <Moon className="text-accent h-5 w-5" aria-hidden="true" />
          ) : (
            <Sun className="text-warning h-5 w-5" aria-hidden="true" />
          )}
        </CardHeader>
        <CardContent>
          <div className="bg-surface-muted/60 border-border rounded-2xl border p-3.5">
            <Toggle
              checked={theme === 'dark'}
              onChange={toggleTheme}
              label="Dark mode"
              description="Persisted locally and respects system preference by default"
            />
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Security</CardTitle>
            <CardDescription>
              Signed in as <span className="text-fg font-medium">{admin?.email || 'Admin'}</span>
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Button variant="danger" onClick={handleLogout} loading={loggingOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </Button>
        </CardContent>
      </Card>

      {/* About & Health */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>About & Backend Health</CardTitle>
            <CardDescription>Environment and live service diagnostics</CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => healthQuery.refetch()}
            loading={healthQuery.isFetching}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            Check
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="bg-surface-muted/60 border-border flex items-center justify-between gap-3 rounded-2xl border p-3.5">
            <Logo size="md" variant="full" />
            <Badge variant="accent">v{env.appVersion}</Badge>
          </div>
          <div className="bg-bg border-border flex items-center justify-between gap-3 rounded-xl border p-3">
            <span className="text-fg-muted shrink-0">API base URL</span>
            <span className="truncate font-mono font-medium">{getApiBaseUrl()}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="bg-bg border-border flex items-center justify-between rounded-xl border p-3">
              <span className="text-fg-muted">/health</span>
              <Badge variant={healthQuery.data?.health?.ok ? 'success' : 'danger'}>
                {healthQuery.data?.health?.ok ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    OK ({healthQuery.data.health.latencyMs}ms)
                  </>
                ) : (
                  'Unavailable'
                )}
              </Badge>
            </div>
            <div className="bg-bg border-border flex items-center justify-between rounded-xl border p-3">
              <span className="text-fg-muted">/ready</span>
              <Badge variant={healthQuery.data?.ready?.ok ? 'success' : 'danger'}>
                {healthQuery.data?.ready?.ok ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Ready ({healthQuery.data.ready.latencyMs}ms)
                  </>
                ) : (
                  'Unavailable'
                )}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <ConfirmSheet
        open={Boolean(removeDeviceTarget)}
        onClose={() => setRemoveDeviceTarget(null)}
        onConfirm={handleRemoveCurrentDevice}
        loading={removingDevice}
        title="Unregister this device?"
        description="Removes push notification registration for the current browser session. Remote devices without a local token cannot be removed individually by the current API."
        confirmLabel="Unregister"
      />
    </div>
  );
}
