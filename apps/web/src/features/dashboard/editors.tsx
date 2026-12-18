import { Link, useSearchParams } from 'react-router';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormSelect } from '@/components/ui/form-select';
import { ThemedSelect } from '@/components/ui/themed-select';
import { IntegerInput } from '@/components/ui/integer-input';
import { MoneyInput } from '@/components/ui/money-input';
import { z } from 'zod';
import { toast } from 'sonner';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import Decimal from 'decimal.js';
import { useDemo } from '../demo/use-demo';
import {
  scopedRabs,
  syncResearchTypesFromServer,
  syncSingleRequestFromServer,
  syncSingleResearchTypeFromServer,
  syncSingleUserFromServer,
} from '../demo/store';
import { createRequestApi, updateRequestApi } from '../requests/api';
import {
  createResearchTypeApi,
  fetchResearchTypesApi,
  updateResearchTypeApi,
} from '../research-types/api';
import { accountFormSchema, createUserApi, toAccountPayload, updateUserApi } from '../users/api';
import type { AccountFormInput, AccountFormValues, ApiUserAccount } from '../users/api';
import {
  requestInputSchema,
  researchInputSchema,
  formatMoney,
  rabItemRemainingQuantity,
  requestDateLimits,
  validateRequestDate,
  moneySchema,
} from '../demo/model';
import type { DemoRequest, DemoResearch, RequestInput, ResearchInput } from '../demo/model';
import { Field } from './shared';
import { RecordPage, RecordCard } from './record-page';
import { useUnsavedChanges, useRecordNavigation } from './record-navigation';
import { FieldGroup } from '@/components/ui/field';
import { fieldAttributes } from './form-utils';
import styles from './dashboard.module.css';

function FormActions({
  onClose,
  label = 'Simpan',
  disabled = false,
}: {
  onClose: () => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <div className={`${styles.dialogActions} ${styles.fullField}`}>
      <button className={styles.secondaryButton} type="button" onClick={onClose}>
        Kembali
      </button>
      <button className={styles.primaryButton} type="submit" disabled={disabled}>
        {label}
      </button>
    </div>
  );
}

type RequestFormValues = RequestInput & {
  sourceMode: 'manual' | 'rab';
  documentId: string;
  itemId: string;
  invoiceDate: string;
};
export function RequestEditor({
  request,
  onClose,
  onSaved,
}: {
  request?: DemoRequest | undefined;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const { data, user } = useDemo();
  const queryClient = useQueryClient();
  const researchQuery = useQuery({
    queryKey: ['research-types'],
    queryFn: () => fetchResearchTypesApi(),
  });
  useEffect(() => {
    if (researchQuery.data) {
      syncResearchTypesFromServer(researchQuery.data.data);
    }
  }, [researchQuery.data]);
  const [expectedRevision] = useState(request?.revision);
  const limits = requestDateLimits();
  const [params] = useSearchParams();
  const documents = user ? scopedRabs(data, user).filter((doc) => doc.active && doc.server) : [];
  const initialDoc = documents.find((doc) => doc.id === params.get('sourceRab'));
  const initialItem = initialDoc?.items.find((item) => item.id === params.get('sourceItem'));
  const initialRemaining =
    initialDoc && initialItem
      ? rabItemRemainingQuantity(data, initialDoc.id, initialItem)
      : undefined;
  const schema = requestInputSchema
    .extend({
      sourceMode: z.enum(['manual', 'rab']),
      documentId: z.string(),
      itemId: z.string(),
      invoiceDate: z
        .string()
        .trim()
        .refine((val) => !val || z.iso.date().safeParse(val).success, 'Tanggal invoice tidak valid.'),
    })
    .refine(
      (value) =>
        value.requiredDate === request?.requiredDate || validateRequestDate(value.requiredDate),
      {
        path: ['requiredDate'],
        message: 'Pilih tanggal H-3 hari kerja sampai maksimal 180 hari ke depan.',
      },
    )
    .superRefine((values, context) => {
      if (request) {
        if (request.rabDocumentId && request.rabItemId && values.quantity > request.quantity) {
          const doc = data.rabDocuments.find((entry) => entry.id === request.rabDocumentId);
          const rabItem = doc?.items.find((entry) => entry.id === request.rabItemId);
          if (doc && rabItem) {
            const remaining = rabItemRemainingQuantity(data, doc.id, rabItem, request.id);
            if (values.quantity > remaining) {
              context.addIssue({
                code: 'custom',
                path: ['quantity'],
                message: `Jumlah melebihi sisa kuota RAB (${remaining} ${rabItem.unit} tersisa dari ${rabItem.quantity} ${rabItem.unit}).`,
              });
            }
          }
        }
        return;
      }
      if (values.sourceMode !== 'rab') return;
      const document = documents.find((doc) => doc.id === values.documentId);
      if (!document)
        context.addIssue({
          code: 'custom',
          path: ['documentId'],
          message: 'Pilih RAB aktif untuk riset Anda.',
        });
      else {
        const selectedItem = document.items.find((item) => item.id === values.itemId);
        if (!selectedItem)
          context.addIssue({
            code: 'custom',
            path: ['itemId'],
            message: 'Pilih barang yang tersedia pada RAB.',
          });
        else {
          const remaining = rabItemRemainingQuantity(data, document.id, selectedItem);
          if (values.quantity > remaining) {
            context.addIssue({
              code: 'custom',
              path: ['quantity'],
              message:
                remaining <= 0
                  ? `Kuota barang "${selectedItem.name}" pada RAB sudah habis (0 ${selectedItem.unit} tersisa). Gunakan pengajuan Manual (barang di luar RAB).`
                  : `Jumlah melebihi sisa kuota RAB (${remaining} ${selectedItem.unit} tersisa dari ${selectedItem.quantity} ${selectedItem.unit}). Kurangi jumlah atau gunakan pengajuan Manual (barang di luar RAB).`,
            });
          }
        }
      }
    });
  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    setFocus,
    formState: { errors, isDirty, isSubmitted, isSubmitting },
  } = useForm<RequestFormValues>({
    resolver: zodResolver(schema),
    shouldFocusError: false,
    defaultValues: {
      item: initialItem?.name ?? params.get('item') ?? '',
      unit: initialItem?.unit ?? params.get('unit') ?? 'unit',
      researchId: user?.researchIds[0] ?? '',
      quantity:
        initialRemaining !== undefined
          ? Math.max(1, initialRemaining)
          : (initialItem?.quantity ?? 1),
      unitPrice: initialItem?.unitPrice ?? params.get('unitPrice') ?? '',
      requiredDate: limits.minimum,
      url: '',
      notes: initialItem?.notes ?? '',
      ...request,
      sourceMode: params.has('sourceRab') || params.get('source') === 'rab' ? 'rab' : 'manual',
      documentId: initialDoc?.id ?? '',
      itemId: initialItem?.id ?? '',
      invoiceDate: request?.invoice?.invoiceDate ?? '',
    },
  });
  const { guard, markSaved } = useUnsavedChanges(isDirty, isSubmitting);
  const { back } = useRecordNavigation();
  const [quantity, unitPrice] = useWatch({ control, name: ['quantity', 'unitPrice'] });
  const [sourceMode, documentId, selectedItemId] = useWatch({
    control,
    name: ['sourceMode', 'documentId', 'itemId'],
  });
  const researchId = useWatch({ control, name: 'researchId' });
  const sourceDoc = documents.find((doc) => doc.id === documentId);
  const selectedRabItem = sourceDoc?.items.find((entry) => entry.id === selectedItemId);
  const selectedRabRemaining =
    sourceDoc && selectedRabItem
      ? rabItemRemainingQuantity(data, sourceDoc.id, selectedRabItem)
      : undefined;
  const assigned = data.research.find((project) => project.id === researchId);
  function selectItem(docId: string, itemId: string) {
    const doc = documents.find((entry) => entry.id === docId);
    const item = doc?.items.find((entry) => entry.id === itemId);
    const remaining = doc && item ? rabItemRemainingQuantity(data, doc.id, item) : undefined;
    setValue('itemId', itemId, { shouldDirty: true, shouldValidate: isSubmitted });
    setValue('item', item?.name ?? '', { shouldDirty: true, shouldValidate: isSubmitted });
    setValue('unit', item?.unit ?? 'unit', { shouldDirty: true, shouldValidate: isSubmitted });
    setValue(
      'quantity',
      remaining !== undefined ? Math.max(1, remaining) : (item?.quantity ?? 1),
      { shouldDirty: true, shouldValidate: isSubmitted },
    );
    setValue('unitPrice', item?.unitPrice ?? '', {
      shouldDirty: true,
      shouldValidate: isSubmitted,
    });
    setValue('notes', item?.notes ?? '', { shouldDirty: true });
  }
  const total =
    moneySchema.safeParse(unitPrice).success && Number.isFinite(quantity)
      ? new Decimal(unitPrice).times(quantity)
      : new Decimal(0);
  const submit = handleSubmit(
    async (values) => {
      try {
        const basePayload: RequestInput = {
          item: values.item,
          unit: values.unit,
          researchId: values.researchId,
          quantity: values.quantity,
          unitPrice: values.unitPrice,
          requiredDate: values.requiredDate,
          url: values.url,
          notes: values.notes,
        };
        const saved = request
          ? await updateRequestApi(request.id, {
              ...basePayload,
              ...(values.invoiceDate !== (request.invoice?.invoiceDate ?? '')
                ? { invoiceDate: values.invoiceDate || null }
                : {}),
              expectedRevision,
            })
          : await createRequestApi({
              ...basePayload,
              sourceMode: values.sourceMode,
              rabDocumentId: values.sourceMode === 'rab' ? values.documentId : null,
              rabItemId: values.sourceMode === 'rab' ? values.itemId : null,
            });
        syncSingleRequestFromServer(saved);
        await Promise.all([
          Promise.all([
            queryClient.invalidateQueries({ queryKey: ['requests'] }),
            queryClient.invalidateQueries({ queryKey: ['purchase-summary'] }),
            queryClient.invalidateQueries({ queryKey: ['rabs'] }),
          ]),
          queryClient.invalidateQueries({ queryKey: ['research-types'] }),
        ]);
        toast.success(request ? 'Request berhasil diperbarui.' : 'Request berhasil diajukan.');
        markSaved();
        onSaved(saved.id);
      } catch (error) {
        setError('root', {
          message: error instanceof Error ? error.message : 'Request gagal disimpan.',
        });
      }
    },
    (issues) => {
      const first = issues.documentId
        ? 'documentId'
        : issues.itemId
          ? 'itemId'
          : (Object.keys(issues)[0] as keyof RequestFormValues | undefined);
      if (first) setFocus(first);
    },
  );
  return (
    <RecordPage
      title={request ? 'Edit Pembelian Barang' : 'Buat request'}
      back={back}
      aside={
        <RecordCard
          title="Ringkasan nilai"
          description="Total dihitung dari jumlah dan harga satuan."
        >
          <output className={styles.pageTotal} aria-live="polite">
            {formatMoney(total)}
          </output>
          <p className={styles.hint}>
            Persetujuan mengikuti sisa alokasi riset. Nilai invoice dicatat secara terpisah.
          </p>
          <p className={styles.hint}>
            {request ? 'Riset barang' : 'Riset perwakilan'}:{' '}
            <strong>{assigned?.name ?? 'Belum ditetapkan'}</strong>
          </p>
        </RecordCard>
      }
    >
      <RecordCard title="Informasi barang">
        {request && request.status !== 'pending_review' && (
          <p className={styles.hint}>
            Tautan dan harga tidak diubah langsung setelah persetujuan.{' '}
            {['approved', 'ordered'].includes(request.status) ? (
              <Link className={styles.textLink} to={`/requests/${request.id}/replacement`}>
                Ajukan link pengganti untuk ditinjau Pengaju
              </Link>
            ) : (
              'Pembelian sudah memasuki tahap pengiriman atau berakhir.'
            )}
          </p>
        )}
        {!request && (!assigned || user?.researchIds.length !== 1) && (
          <p className={styles.formError} role="alert">
            Riset perwakilan belum valid. Minta Admin menetapkan tepat satu riset pada profil Anda
            sebelum mengajukan barang.
          </p>
        )}
        {!request && (
          <p className={styles.dialogDescription}>
            Riset mengikuti akun perwakilan Anda. Pilih pengajuan manual atau barang dari RAB aktif.{' '}
            <Link className={styles.textLink} to="/requests/rab">
              Lihat daftar RAB
            </Link>
          </p>
        )}
        <form
          autoComplete="off"
          noValidate
          className={styles.documentForm}
          onSubmit={(event) => void submit(event)}
        >
          <FieldGroup className={styles.formGrid}>
            {!request && (
              <>
                <div className={styles.fullField}>
                  <Field id="request-source" label="Sumber pengajuan">
                    <Controller
                      control={control}
                      name="sourceMode"
                      render={({ field }) => (
                        <ThemedSelect
                          id="request-source"
                          value={field.value}
                          triggerRef={field.ref}
                          onValueChange={(value) => {
                            field.onChange(value);
                            setValue('documentId', '', { shouldDirty: true });
                            selectItem('', '');
                          }}
                          options={[
                            { value: 'manual', label: 'Manual · barang di luar RAB' },
                            { value: 'rab', label: 'Dari RAB · pilih barang terdaftar' },
                          ]}
                        />
                      )}
                    />
                  </Field>
                </div>
                {sourceMode === 'rab' && (
                  <>
                    <Field
                      id="request-rab"
                      label="Dokumen RAB"
                      error={errors.documentId?.message}
                      hint={
                        documents.length
                          ? 'Hanya RAB aktif untuk riset perwakilan Anda.'
                          : 'RAB belum tersedia. Minta Admin mengunggah RAB atau gunakan pengajuan manual.'
                      }
                    >
                      <Controller
                        control={control}
                        name="documentId"
                        render={({ field, fieldState }) => (
                          <ThemedSelect
                            id="request-rab"
                            name={field.name}
                            value={field.value}
                            triggerRef={field.ref}
                            onBlur={field.onBlur}
                            invalid={!!fieldState.error}
                            describedBy={
                              fieldState.error ? 'request-rab-error' : 'request-rab-hint'
                            }
                            onValueChange={(value) => {
                              field.onChange(value);
                              selectItem(value, '');
                            }}
                            options={[
                              { value: '', label: 'Pilih dokumen RAB' },
                              ...documents.map((doc) => ({
                                value: doc.id,
                                label: `${doc.name} · Versi ${doc.version}`,
                              })),
                            ]}
                          />
                        )}
                      />
                    </Field>
                    <Field
                      id="request-rab-item"
                      label="Barang dalam RAB"
                      error={errors.itemId?.message}
                      hint="Nama dan satuan mengikuti RAB; jumlah dan harga perkiraan dapat disesuaikan."
                    >
                      <Controller
                        control={control}
                        name="itemId"
                        render={({ field, fieldState }) => (
                          <ThemedSelect
                            id="request-rab-item"
                            name={field.name}
                            value={field.value}
                            triggerRef={field.ref}
                            onBlur={field.onBlur}
                            disabled={!sourceDoc}
                            invalid={!!fieldState.error}
                            describedBy={
                              fieldState.error ? 'request-rab-item-error' : 'request-rab-item-hint'
                            }
                            onValueChange={(value) => selectItem(documentId, value)}
                            options={[
                              { value: '', label: 'Pilih barang RAB' },
                              ...(sourceDoc?.items.map((item) => ({
                                value: item.id,
                                label: item.name,
                              })) ?? []),
                            ]}
                          />
                        )}
                      />
                    </Field>
                  </>
                )}
                <input type="hidden" {...register('researchId')} />
              </>
            )}
            <Field id="request-item" label="Nama barang" error={errors.item?.message}>
              <input
                {...register('item')}
                {...fieldAttributes('request-item', errors.item?.message)}
                required
                readOnly={!request && sourceMode === 'rab'}
              />
            </Field>
            {request && (
              <Field id="request-research" label="Jenis riset" error={errors.researchId?.message}>
                <FormSelect
                  control={control}
                  name="researchId"
                  id="request-research"
                  options={[
                    { value: '', label: 'Pilih jenis riset' },
                    ...data.research
                      .filter(
                        (item) => user?.role === 'admin' || user?.researchIds.includes(item.id),
                      )
                      .map((item) => ({ value: item.id, label: item.name })),
                  ]}
                />
              </Field>
            )}
            <Field
              id="request-quantity"
              label="Jumlah"
              error={errors.quantity?.message}
              {...(!request &&
              sourceMode === 'rab' &&
              selectedRabItem &&
              selectedRabRemaining !== undefined
                ? {
                    hint: `Sisa kuota RAB: ${selectedRabRemaining} dari ${selectedRabItem.quantity} ${selectedRabItem.unit}.`,
                  }
                : {})}
            >
              <Controller
                control={control}
                name="quantity"
                render={({ field }) => (
                  <IntegerInput
                    {...fieldAttributes('request-quantity', errors.quantity?.message)}
                    name={field.name}
                    ref={field.ref}
                    value={Number.isNaN(field.value) ? null : field.value}
                    onValueChange={(next) => field.onChange(next ?? Number.NaN)}
                    onBlur={field.onBlur}
                    required
                  />
                )}
              />
              {!request &&
                sourceMode === 'rab' &&
                selectedRabItem &&
                selectedRabRemaining !== undefined &&
                (selectedRabRemaining <= 0 || quantity > selectedRabRemaining) && (
                  <button
                    type="button"
                    className={styles.textLink}
                    onClick={() => {
                      setValue('sourceMode', 'manual', { shouldDirty: true, shouldValidate: true });
                      setValue('documentId', '', { shouldDirty: true });
                      setValue('itemId', '', { shouldDirty: true });
                    }}
                  >
                    Ajukan barang ini di luar RAB (Manual)
                  </button>
                )}
            </Field>
            <Field id="request-unit" label="Satuan" error={errors.unit?.message}>
              <input
                {...register('unit')}
                {...fieldAttributes('request-unit', errors.unit?.message)}
                placeholder="unit, set, atau paket"
                readOnly={!request && sourceMode === 'rab'}
                required
              />
            </Field>
            <Field id="request-price" label="Harga satuan (Rp)" error={errors.unitPrice?.message}>
              <Controller
                control={control}
                name="unitPrice"
                render={({ field }) => (
                  <MoneyInput
                    {...fieldAttributes('request-price', errors.unitPrice?.message)}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    readOnly={!!request && request.status !== 'pending_review'}
                    placeholder="Contoh: 1.250.000"
                    required
                  />
                )}
              />
            </Field>
            <Field
              id="request-total"
              label="Total harga (Rp)"
              hint="Dihitung otomatis dari jumlah × harga satuan."
            >
              <input
                id="request-total"
                value={formatMoney(total)}
                readOnly
                tabIndex={-1}
              />
            </Field>
            <Field
              id="request-date"
              label="Tanggal kebutuhan"
              error={errors.requiredDate?.message}
              hint="Minimal 3 hari kerja dari hari ini (WIB), maksimal 180 hari."
            >
              <input
                {...register('requiredDate')}
                {...fieldAttributes('request-date', errors.requiredDate?.message)}
                type="date"
                min={
                  request && request.requiredDate < limits.minimum
                    ? request.requiredDate
                    : limits.minimum
                }
                max={limits.maximum}
                required
              />
            </Field>
            <Field
              id="request-invoice-date"
              label="Tanggal invoice (opsional)"
              error={errors.invoiceDate?.message}
              hint={
                request
                  ? 'Isi atau perbarui tanggal terbit invoice pembelian.'
                  : 'Diisi oleh Admin setelah pembelian/invoice diterbitkan.'
              }
            >
              <input
                {...register('invoiceDate')}
                {...fieldAttributes('request-invoice-date', errors.invoiceDate?.message)}
                type="date"
                disabled={!request}
                readOnly={!request}
              />
            </Field>
            <Field id="request-url" label="URL barang (opsional)" error={errors.url?.message}>
              <input
                {...register('url')}
                readOnly={!!request && request.status !== 'pending_review'}
                {...fieldAttributes('request-url', errors.url?.message)}
                type="url"
                placeholder="https://contoh.id/barang"
              />
            </Field>
            <div className={styles.fullField}>
              <Field id="request-notes" label="Catatan (opsional)" error={errors.notes?.message}>
                <textarea
                  {...register('notes')}
                  {...fieldAttributes('request-notes', errors.notes?.message)}
                />
              </Field>
            </div>
            {errors.root?.message && (
              <p className={`${styles.formError} ${styles.fullField}`} role="alert">
                {errors.root.message}
              </p>
            )}
            <FormActions
              onClose={onClose}
              label={isSubmitting ? 'Menyimpan…' : request ? 'Simpan Perubahan' : 'Ajukan Request'}
              disabled={isSubmitting || (!request && (!assigned || user?.researchIds.length !== 1))}
            />
          </FieldGroup>
        </form>
        {guard}
      </RecordCard>
    </RecordPage>
  );
}

export function UserEditor({
  user: editing,
  onClose,
  onSaved,
}: {
  user?: ApiUserAccount | undefined;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const { user: currentAccount } = useDemo();
  const queryClient = useQueryClient();
  const researchQuery = useQuery({
    queryKey: ['research-types'],
    queryFn: () => fetchResearchTypesApi(),
  });
  useEffect(() => {
    if (researchQuery.data) {
      syncResearchTypesFromServer(researchQuery.data.data);
    }
  }, [researchQuery.data]);
  const researchOptions = researchQuery.data?.data ?? [];
  const isSelf = Boolean(editing && currentAccount?.id === editing.id);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<AccountFormInput, unknown, AccountFormValues>({
    resolver: zodResolver(accountFormSchema(editing ? 'edit' : 'create')),
    defaultValues: {
      name: editing?.name ?? '',
      identifier: editing?.identifier ?? '',
      email: editing?.email ?? '',
      role: editing?.role ?? 'pengaju',
      isActive: editing?.isActive ?? true,
      researchIds: editing?.researchIds ?? [],
      password: '',
      confirmPassword: '',
    },
  });
  const { guard, markSaved } = useUnsavedChanges(isDirty);
  const { back } = useRecordNavigation('/users');
  const role = useWatch({ control, name: 'role' });
  const submit = handleSubmit(async (values) => {
    try {
      const payload = toAccountPayload(values);
      const saved = editing
        ? await updateUserApi(editing.id, payload)
        : await createUserApi(payload);
      syncSingleUserFromServer(saved);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        queryClient.invalidateQueries({ queryKey: ['research-types'] }),
      ]);
      toast.success(editing ? 'Akun berhasil diperbarui.' : 'Akun berhasil ditambahkan.');
      markSaved();
      onSaved(saved.id);
    } catch (error) {
      setError('root', {
        message: error instanceof Error ? error.message : 'Akun gagal disimpan.',
      });
    }
  });
  return (
    <RecordPage
      title={editing ? 'Edit Akun' : 'Tambah Akun'}
      back={back}
      section="Manajemen Pengguna"
      aside={
        <RecordCard title="Akses akun">
          <p>
            Admin mengelola seluruh data; Pengaju hanya mengakses request dan RAB riset yang
            diwakili.
          </p>
          <p className={styles.hint}>
            Password disimpan dalam bentuk hash. Kosongkan password saat edit bila tidak ingin
            menggantinya.
          </p>
          {isSelf && (
            <p className={styles.hint}>Peran dan status akun Anda sendiri tidak dapat diubah.</p>
          )}
        </RecordCard>
      }
    >
      <RecordCard title="Informasi akun">
        <form
          autoComplete="off"
          noValidate
          className={styles.documentForm}
          onSubmit={(event) => void submit(event)}
        >
          <FieldGroup className={styles.formGrid}>
            <Field id="user-name" label="Nama lengkap" error={errors.name?.message}>
              <input
                {...register('name')}
                {...fieldAttributes('user-name', errors.name?.message)}
                required
              />
            </Field>
            <Field id="user-identifier" label="NIP/NIM" error={errors.identifier?.message}>
              <input
                {...register('identifier')}
                {...fieldAttributes('user-identifier', errors.identifier?.message)}
                required
              />
            </Field>
            <Field id="user-email" label="Email" error={errors.email?.message}>
              <input
                {...register('email')}
                {...fieldAttributes('user-email', errors.email?.message)}
                type="email"
                required
              />
            </Field>
            <Field id="user-role" label="Peran" error={errors.role?.message}>
              <FormSelect
                control={control}
                name="role"
                id="user-role"
                disabled={isSelf}
                options={[
                  { value: 'pengaju', label: 'Pengaju' },
                  { value: 'admin', label: 'Admin' },
                ]}
              />
            </Field>
            <Field
              id="user-password"
              label={editing ? 'Password baru' : 'Password'}
              error={errors.password?.message}
              hint={
                editing
                  ? 'Kosongkan bila tidak diganti. Minimal 8 karakter.'
                  : 'Minimal 8 karakter.'
              }
            >
              <input
                {...register('password')}
                {...fieldAttributes('user-password', errors.password?.message)}
                type="password"
                autoComplete="new-password"
                required={!editing}
              />
            </Field>
            <Field
              id="user-confirm-password"
              label="Konfirmasi password"
              error={errors.confirmPassword?.message}
            >
              <input
                {...register('confirmPassword')}
                {...fieldAttributes('user-confirm-password', errors.confirmPassword?.message)}
                type="password"
                autoComplete="new-password"
                required={!editing}
              />
            </Field>
            <Field id="user-status" label="Status akun" error={errors.isActive?.message}>
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <ThemedSelect
                    id="user-status"
                    name={field.name}
                    value={field.value ? 'active' : 'inactive'}
                    triggerRef={field.ref}
                    onBlur={field.onBlur}
                    disabled={isSelf}
                    onValueChange={(value) => field.onChange(value === 'active')}
                    options={[
                      { value: 'active', label: 'Aktif' },
                      { value: 'inactive', label: 'Nonaktif (tidak bisa login)' },
                    ]}
                  />
                )}
              />
            </Field>
            {role === 'pengaju' && (
              <div className={styles.fullField}>
                <Field
                  id="user-research"
                  label="Perwakilan riset"
                  error={errors.researchIds?.message}
                  hint="Satu akun Pengaju mewakili satu riset; pengajuan mengikuti riset ini secara otomatis."
                >
                  <Controller
                    control={control}
                    name="researchIds"
                    render={({ field, fieldState }) => (
                      <ThemedSelect
                        id="user-research"
                        name={field.name}
                        value={field.value[0] ?? ''}
                        triggerRef={field.ref}
                        onBlur={field.onBlur}
                        onValueChange={(value) => field.onChange(value ? [value] : [])}
                        invalid={!!fieldState.error}
                        describedBy={
                          fieldState.error ? 'user-research-error' : 'user-research-hint'
                        }
                        options={[
                          { value: '', label: 'Pilih riset perwakilan' },
                          ...researchOptions.map((project) => ({
                            value: project.id,
                            label: project.name,
                          })),
                        ]}
                      />
                    )}
                  />
                </Field>
              </div>
            )}
            {errors.root?.message && (
              <p className={`${styles.formError} ${styles.fullField}`} role="alert">
                {errors.root.message}
              </p>
            )}
            <FormActions
              onClose={onClose}
              label={isSubmitting ? 'Menyimpan…' : 'Simpan'}
              disabled={isSubmitting}
            />
          </FieldGroup>
        </form>
        {guard}
      </RecordCard>
    </RecordPage>
  );
}

export function ResearchEditor({
  research,
  onClose,
  onSaved,
}: {
  research?: DemoResearch | undefined;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ResearchInput>({
    resolver: zodResolver(researchInputSchema),
    defaultValues: research ?? { name: '', description: '', allocated: '' },
  });
  const { guard, markSaved } = useUnsavedChanges(isDirty);
  const { back } = useRecordNavigation('/research-types');
  const submit = handleSubmit(async (values) => {
    try {
      const saved = research
        ? await updateResearchTypeApi(research.id, values)
        : await createResearchTypeApi(values);
      syncSingleResearchTypeFromServer(saved);
      await queryClient.invalidateQueries({ queryKey: ['research-types'] });
      toast.success(
        research ? 'Jenis riset berhasil diperbarui.' : 'Jenis riset berhasil ditambahkan.',
      );
      markSaved();
      onSaved(saved.id);
    } catch (error) {
      setError('root', {
        message: error instanceof Error ? error.message : 'Jenis riset gagal disimpan.',
      });
    }
  });
  return (
    <RecordPage
      title={research ? 'Edit Jenis Riset' : 'Tambah Jenis Riset'}
      back={back}
      section="Jenis Riset"
      aside={
        <RecordCard title="Tentang alokasi">
          <p>Alokasi membatasi nilai request yang disetujui.</p>
          <p className={styles.hint}>
            Alokasi awal dapat diisi 0 dan akan bertambah otomatis saat RAB riset diimpor. Nilai
            invoice tidak mengubah alokasi.
          </p>
        </RecordCard>
      }
    >
      <RecordCard title="Informasi riset">
        <form
          autoComplete="off"
          noValidate
          className={styles.documentForm}
          onSubmit={(event) => void submit(event)}
        >
          <FieldGroup className={styles.formGrid}>
            <Field id="research-name" label="Nama jenis riset" error={errors.name?.message}>
              <input
                {...register('name')}
                {...fieldAttributes('research-name', errors.name?.message)}
                required
              />
            </Field>
            <Field
              id="research-allocation"
              label="Alokasi dana (Rp)"
              error={errors.allocated?.message}
            >
              <Controller
                control={control}
                name="allocated"
                render={({ field }) => (
                  <MoneyInput
                    {...fieldAttributes('research-allocation', errors.allocated?.message)}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="Contoh: 50.000.000"
                    required
                  />
                )}
              />
            </Field>
            <div className={styles.fullField}>
              <Field
                id="research-description"
                label="Deskripsi (opsional)"
                error={errors.description?.message}
              >
                <textarea
                  {...register('description')}
                  {...fieldAttributes('research-description', errors.description?.message)}
                />
              </Field>
            </div>
            {errors.root?.message && (
              <p className={`${styles.formError} ${styles.fullField}`} role="alert">
                {errors.root.message}
              </p>
            )}
            <FormActions
              onClose={onClose}
              label={isSubmitting ? 'Menyimpan…' : 'Simpan'}
              disabled={isSubmitting}
            />
          </FieldGroup>
        </form>
        {guard}
      </RecordCard>
    </RecordPage>
  );
}
