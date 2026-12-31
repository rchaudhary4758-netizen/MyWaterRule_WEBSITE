'use client';

import type { AuthUserDto } from '@my-water-rule/shared';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { UserIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { listAdminUsers } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AuthUserDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await listAdminUsers();
      setUsers(response.items);
    } catch (error) {
      setErrorMessage(error instanceof ApiRequestError ? error.message : 'Unable to load users.');
      setUsers([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Users</h1>
        <p className="mt-1 text-sm text-slate-600">
          Directory of registered customers, plumbers, and administrators.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          {[1, 2, 3].map((index) => (
            <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Unable to load users"
          message={errorMessage}
          onRetry={() => void loadUsers()}
        />
      ) : users.length === 0 ? (
        <EmptyState
          title="No users found"
          description="Registered accounts from the my_waterRule database will be listed here."
          icon={<UserIcon className="h-6 w-6" />}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Name</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Phone</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((account) => (
                  <tr key={account.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-medium text-slate-900">{account.fullName}</td>
                    <td className="px-4 py-3.5 text-slate-600">{account.email}</td>
                    <td className="px-4 py-3.5 text-slate-600">{account.phoneNumber}</td>
                    <td className="px-4 py-3.5">
                      <Badge
                        tone={
                          account.role === 'admin'
                            ? 'blue'
                            : account.role === 'plumber'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {account.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={account.isActive ? 'success' : 'danger'}>
                        {account.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {new Date(account.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
