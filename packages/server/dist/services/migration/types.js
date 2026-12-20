/**
 * Common migration engine contracts.
 *
 * The engine is interface-independent: installer, CLI, API and Web UI are
 * clients of the same domain services and orchestration. No interface owns
 * its own copy of the migration logic.
 *
 * Design rules enforced here:
 * - read-only inspection first, dry-run never mutates;
 * - configuration, persistent data and traffic cutover are distinct steps
 *   with distinct validations;
 * - no silent translation: without a faithful equivalent the resource is
 *   flagged, never approximated as automatic;
 * - secrets never appear in logs, reports, CLI output or errors;
 * - every significant operation is auditable without sensitive data.
 */
export {};
