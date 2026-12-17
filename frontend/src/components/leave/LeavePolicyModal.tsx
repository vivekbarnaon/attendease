"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Plus, Settings2, X } from "lucide-react";
import { extractApiErrorMessage } from "@/lib/axios";
import {
  createLeaveTypePolicy,
  updateLeaveTypePolicy,
} from "@/services/leave.service";
import type { LeaveTypeConfig } from "@/types/hr.types";

interface LeavePolicyModalProps {
  leaveTypes: LeaveTypeConfig[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function LeavePolicyModal({
  leaveTypes,
  onClose,
  onSuccess,
}: LeavePolicyModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAllocation, setEditAllocation] = useState("0");
  const [editNegative, setEditNegative] = useState(false);
  const [editActive, setEditActive] = useState(true);

  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newAllocation, setNewAllocation] = useState("0");
  const [newAllowNegative, setNewAllowNegative] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startEdit = (lt: LeaveTypeConfig) => {
    setError(null);
    setEditingId(lt.id);
    setEditAllocation(String(lt.defaultAllocation));
    setEditNegative(lt.allowNegativeBalance);
    setEditActive(lt.isActive);
  };

  const handleSaveEdit = async (ltId: string) => {
    setError(null);
    setIsSaving(true);
    try {
      const res = await updateLeaveTypePolicy(ltId, {
        defaultAllocation: Number(editAllocation || 0),
        allowNegativeBalance: editNegative,
        isActive: editActive,
      });
      setEditingId(null);
      onSuccess(res.message);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      const res = await createLeaveTypePolicy({
        name: newName.trim(),
        description: newDescription.trim() || null,
        defaultAllocation: Number(newAllocation || 0),
        allowNegativeBalance: newAllowNegative,
        isActive: true,
      });
      setNewName("");
      setNewDescription("");
      setNewAllocation("0");
      setNewAllowNegative(false);
      onSuccess(res.message);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Configure leave types and policies"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-accent-orange">
              <Settings2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Leave Types &amp; Allocation Policies
              </h2>
              <p className="text-xs text-muted">
                Configure annual day allocations, negative balance rules, or add
                new leave types
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted hover:bg-stone-100 hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Configured Leave Types
            </h3>

            {leaveTypes.map((lt) => {
              const isEditing = editingId === lt.id;
              return (
                <div
                  key={lt.id}
                  className="rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {lt.name}
                        </p>
                        <span className="rounded bg-stone-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                          {lt.code}
                        </span>
                        {!lt.isActive && (
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {lt.description ?? "No description"} · Allocation:{" "}
                        <strong>{lt.defaultAllocation}</strong> days
                        {lt.allowNegativeBalance
                          ? " · Allows negative/unpaid balance"
                          : ""}
                      </p>
                    </div>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(lt)}
                        className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-stone-50"
                      >
                        Edit Policy
                      </button>
                    )}
                  </div>

                  {isEditing && (
                    <div className="mt-4 grid gap-3 border-t border-border pt-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-foreground">
                          Annual Allocation
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={365}
                          value={editAllocation}
                          onChange={(e) => setEditAllocation(e.target.value)}
                          className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-sm"
                        />
                      </div>

                      <label className="flex items-center gap-2 pt-5 text-xs font-medium text-foreground">
                        <input
                          type="checkbox"
                          checked={editNegative}
                          onChange={(e) => setEditNegative(e.target.checked)}
                          className="h-4 w-4 rounded border-border"
                        />
                        Allow Unpaid/Negative
                      </label>

                      <label className="flex items-center gap-2 pt-5 text-xs font-medium text-foreground">
                        <input
                          type="checkbox"
                          checked={editActive}
                          onChange={(e) => setEditActive(e.target.checked)}
                          className="h-4 w-4 rounded border-border"
                        />
                        Active
                      </label>

                      <div className="flex items-center gap-2 sm:col-span-3">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleSaveEdit(lt.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                        >
                          {isSaving && (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          Save Policy
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleCreate}
            className="space-y-3 rounded-xl border border-border bg-background p-4"
          >
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground">
              <Plus className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Add Custom Leave Type
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Leave Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Earned Leave"
                  className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Annual Default Allocation (Days)
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={newAllocation}
                  onChange={(e) => setNewAllocation(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                Description (Optional)
              </label>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Brief policy note..."
                className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={newAllowNegative}
                  onChange={(e) => setNewAllowNegative(e.target.checked)}
                  className="h-4 w-4 rounded border-border"
                />
                Allow Negative / Unpaid Balance
              </label>

              <button
                type="submit"
                disabled={isSaving || newName.trim().length < 2}
                className="inline-flex items-center gap-1.5 rounded-lg bg-editorial-dark px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
              >
                Add Leave Type
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
