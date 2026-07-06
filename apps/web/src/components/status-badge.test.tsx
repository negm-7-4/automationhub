import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ExecutionStatus, WorkflowStatus } from '@automationhub/shared';
import { ExecutionStatusBadge, WorkflowStatusBadge } from './status-badge';

describe('status badges', () => {
  it('renders workflow status label', () => {
    render(<WorkflowStatusBadge status={WorkflowStatus.ACTIVE} />);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('renders execution status label', () => {
    render(<ExecutionStatusBadge status={ExecutionStatus.FAILED} />);
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });
});
