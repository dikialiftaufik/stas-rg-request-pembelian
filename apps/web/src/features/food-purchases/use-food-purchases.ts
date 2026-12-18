import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelFoodPurchaseApi,
  changeFoodStatusApi,
  createFoodPurchaseApi,
  fetchFoodPolicyApi,
  fetchFoodPurchaseApi,
  fetchFoodPurchasesApi,
  saveFoodInvoiceLinkApi,
  updateFoodPurchaseApi,
  uploadFoodDocumentationApi,
} from './api';
import type { FoodPurchasePayload, FoodStatusInput } from './schema';

export const foodKeys = {
  all: ['food-purchases'] as const,
  policy: ['food-purchases', 'policy'] as const,
  list: ['food-purchases', 'list'] as const,
  detail: (id: string) => ['food-purchases', 'detail', id] as const,
};

export function useFoodPolicy() {
  return useQuery({
    queryKey: foodKeys.policy,
    queryFn: fetchFoodPolicyApi,
    staleTime: 10 * 60_000,
  });
}

export function useFoodPurchases() {
  return useQuery({ queryKey: foodKeys.list, queryFn: fetchFoodPurchasesApi });
}

export function useFoodPurchase(id: string | undefined) {
  return useQuery({
    queryKey: foodKeys.detail(id ?? ''),
    queryFn: () => fetchFoodPurchaseApi(id ?? ''),
    enabled: Boolean(id),
    retry: false,
  });
}

// Setiap mutasi menyegarkan daftar dan detail agar tampilan tidak memakai data basi.
export function useFoodPurchaseMutations() {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: foodKeys.all });
  return {
    create: useMutation({
      mutationFn: (payload: FoodPurchasePayload) => createFoodPurchaseApi(payload),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: (input: { id: string; payload: FoodPurchasePayload; revision: number }) =>
        updateFoodPurchaseApi(input.id, input.payload, input.revision),
      onSuccess,
    }),
    cancel: useMutation({
      mutationFn: (input: { id: string; revision: number }) =>
        cancelFoodPurchaseApi(input.id, input.revision),
      onSuccess,
    }),
    changeStatus: useMutation({
      mutationFn: (input: { id: string; change: FoodStatusInput }) =>
        changeFoodStatusApi(input.id, input.change),
      onSuccess,
    }),
    saveInvoiceLink: useMutation({
      mutationFn: (input: { id: string; invoiceUrl: string; revision: number }) =>
        saveFoodInvoiceLinkApi(input.id, {
          invoiceUrl: input.invoiceUrl,
          revision: input.revision,
        }),
      onSuccess,
    }),
    uploadDocumentation: useMutation({
      mutationFn: (input: { id: string; file: File }) =>
        uploadFoodDocumentationApi(input.id, input.file),
      onSuccess,
    }),
  };
}
