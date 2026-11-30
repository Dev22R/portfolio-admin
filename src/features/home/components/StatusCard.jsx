import { useState } from 'react';
import { Briefcase, Building2, Edit3, Check, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Toggle } from '@/components/ui/Toggle';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { formatRelativeTime } from '@/lib/utils';
import {
  useSiteStatus,
  useToggleOpenToWork,
  useUpdateStatusDetails,
} from '../hooks/useStatus';

/**
 * Portfolio status card with optimistic open-to-work toggle and inline edit form.
 */
export function StatusCard() {
  const statusQuery = useSiteStatus();
  const toggleMutation = useToggleOpenToWork();
  const updateMutation = useUpdateStatusDetails();

  const [editing, setEditing] = useState(false);
  const [formState, setFormState] = useState({
    currentCompany: '',
    currentRole: '',
    openToWorkText: '',
  });
  const [formError, setFormError] = useState('');

  if (statusQuery.isLoading) {
    return <SkeletonCard lines={4} />;
  }

  const status = statusQuery.data || {};
  const openToWork = Boolean(status.openToWork);
  const isMissingGetEndpoint = statusQuery.isError && statusQuery.error?.status === 404;

  const startEditing = () => {
    setFormError('');
    setFormState({
      currentCompany: status.currentCompany || '',
      currentRole: status.currentRole || '',
      openToWorkText: status.openToWorkText || '',
    });
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    const currentCompany = formState.currentCompany.trim();
    const currentRole = formState.currentRole.trim();
    const openToWorkText = formState.openToWorkText.trim();

    if (!currentCompany || currentCompany.length > 120) {
      setFormError('Company must be 1–120 characters.');
      return;
    }
    if (!currentRole || currentRole.length > 120) {
      setFormError('Role must be 1–120 characters.');
      return;
    }
    if (!openToWorkText || openToWorkText.length > 300) {
      setFormError('Status text must be 1–300 characters.');
      return;
    }

    await updateMutation.mutateAsync({
      currentCompany,
      currentRole,
      openToWorkText,
    });
    setEditing(false);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Site Status</CardTitle>
            <Badge variant={openToWork ? 'success' : 'neutral'}>
              {openToWork ? 'Open to work' : 'Not looking'}
            </Badge>
          </div>
          {status.updatedAt ? (
            <p className="text-fg-muted mt-1 text-xs">
              Updated {formatRelativeTime(status.updatedAt)}
            </p>
          ) : null}
        </div>
        {!editing ? (
          <Button variant="secondary" size="sm" onClick={startEditing}>
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-4">
        {isMissingGetEndpoint ? (
          <p className="bg-surface-muted text-fg-muted rounded-xl px-3 py-2 text-xs">
            No GET status endpoint was found; you can still update your status below.
          </p>
        ) : null}

        <div className="bg-surface-muted/70 border-border rounded-2xl border p-3.5">
          <Toggle
            checked={openToWork}
            onChange={(next) => toggleMutation.mutate(next)}
            disabled={toggleMutation.isPending}
            label="Open to work banner"
            description="Show availability badge on your public portfolio"
          />
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="space-y-3 pt-1">
            {formError ? (
              <p className="text-danger text-xs font-medium" role="alert">
                {formError}
              </p>
            ) : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Current company"
                value={formState.currentCompany}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, currentCompany: e.target.value }))
                }
                maxLength={120}
                placeholder="Acme Corp"
                required
              />
              <Input
                label="Current role"
                value={formState.currentRole}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, currentRole: e.target.value }))
                }
                maxLength={120}
                placeholder="Senior Engineer"
                required
              />
            </div>
            <Textarea
              label="Open to work text"
              value={formState.openToWorkText}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, openToWorkText: e.target.value }))
              }
              maxLength={300}
              rows={2}
              placeholder="I am open to new opportunities..."
              hint={`${formState.openToWorkText.length}/300 characters`}
              required
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditing(false)}
                disabled={updateMutation.isPending}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={updateMutation.isPending}>
                <Check className="h-4 w-4" aria-hidden="true" />
                Save status
              </Button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="bg-bg/70 border-border flex items-start gap-2.5 rounded-xl border p-3">
              <Building2 className="text-fg-muted mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-fg-muted text-[11px] font-medium uppercase tracking-wide">
                  Company
                </p>
                <p className="text-fg truncate text-sm font-medium">
                  {status.currentCompany || 'Not set'}
                </p>
              </div>
            </div>
            <div className="bg-bg/70 border-border flex items-start gap-2.5 rounded-xl border p-3">
              <Briefcase className="text-fg-muted mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-fg-muted text-[11px] font-medium uppercase tracking-wide">
                  Role
                </p>
                <p className="text-fg truncate text-sm font-medium">
                  {status.currentRole || 'Not set'}
                </p>
              </div>
            </div>
            {status.openToWorkText ? (
              <div className="bg-bg/70 border-border rounded-xl border p-3 sm:col-span-2">
                <p className="text-fg-muted text-[11px] font-medium uppercase tracking-wide">
                  Status message
                </p>
                <p className="text-fg mt-0.5 text-sm leading-relaxed">{status.openToWorkText}</p>
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
