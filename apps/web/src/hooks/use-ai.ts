import { useMutation } from '@tanstack/react-query';
import type { AiExplainResultDto, AiGenerateResultDto, WorkflowGraph } from '@automationhub/shared';
import { api } from '@/lib/api';

export function useGenerateWorkflow() {
  return useMutation({
    mutationFn: (prompt: string) =>
      api.post<AiGenerateResultDto>('/ai/generate-workflow', { prompt }),
  });
}

export function useExplainWorkflow() {
  return useMutation({
    mutationFn: (graph: WorkflowGraph) =>
      api.post<AiExplainResultDto>('/ai/explain-workflow', { graph }),
  });
}
