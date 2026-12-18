import { useRef, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { IntegerInput } from '@/components/ui/integer-input';
import { ApiError } from '@/lib/api-client';
import { fetchResearchTypesApi } from '../research-types/api';
import { fieldAttributes } from '../dashboard/form-utils';
import { RecordCard, RecordPage } from '../dashboard/record-page';
import { useRecordNavigation, useUnsavedChanges } from '../dashboard/record-navigation';
import { Field } from '../dashboard/shared';
import { formatMoney } from '../demo/model';
import { useDemo } from '../demo/use-demo';
import dashboard from '../dashboard/dashboard.module.css';
import styles from './food-purchases.module.css';
import { ParticipantsField } from './participants-field';
import { PaymentFields } from './payment-fields';
import { CategoryPicker } from './category-choice';
import { DocumentationField } from './documentation-field';
import { ScheduleField } from './schedule-field';

const FORM_ID = 'food-purchase-form';
import { ProjectSelect } from './project-select';
import { computeTotals } from './rules';
import type { FoodPolicy } from './rules';
import { createFoodFormSchema, toFoodPurchasePayload } from './schema';
import type { FoodFormValues, FoodPurchaseDetail } from './schema';
import { useFoodPolicy, useFoodPurchase, useFoodPurchaseMutations } from './use-food-purchases';

const STALE_MESSAGE = 'Data sudah berubah. Muat ulang halaman untuk melihat versi terbaru.';
const finite = (value: number) => (Number.isFinite(value) ? value : 0);

function initialValues(
  detail: FoodPurchaseDetail | undefined,
  user: { name: string; researchIds: string[] },
): FoodFormValues {
  if (!detail) {
    return {
      researchIds: user.researchIds,
      otherProjectName: '',
      picName: user.name,
      picPhone: '',
      category: 'meeting',
      categoryOther: '',
      agenda: '',
      eventDate: '',
      startTime: '',
      endTime: '',
      participants: [{ name: '' }],
      mealCount: 1,
      snackCount: 1,
      paymentMethod: 'admin_purchase',
      bankName: '',
      accountNumber: '',
      accountHolder: '',
      menuDetail: '',
      notes: '',
      invoiceUrl: '',
      documentation: null,
    };
  }
  return {
    researchIds: detail.projects.map((project) => project.id),
    otherProjectName: detail.otherProjectName ?? '',
    picName: detail.picName,
    picPhone: detail.picPhone,
    category: detail.category,
    categoryOther: detail.categoryOther ?? '',
    agenda: detail.agenda,
    eventDate: detail.eventDate,
    startTime: detail.startTime,
    endTime: detail.endTime,
    participants: detail.participants.map((name) => ({ name })),
    mealCount: detail.mealCount,
    snackCount: detail.snackCount,
    paymentMethod: detail.paymentMethod,
    bankName: detail.bankName ?? '',
    accountNumber: detail.accountNumber ?? '',
    accountHolder: detail.accountHolder ?? '',
    menuDetail: detail.menuDetail ?? '',
    notes: detail.notes,
    invoiceUrl: detail.invoiceUrl,
    documentation: null,
  };
}

function FoodForm({
  policy,
  detail,
  projects,
}: {
  policy: FoodPolicy;
  detail?: FoodPurchaseDetail | undefined;
  projects: ReadonlyArray<{ id: string; name: string }>;
}) {
  const { user } = useDemo();
  const navigate = useNavigate();
  const { back } = useRecordNavigation('/food-purchases');
  const { create, update, uploadDocumentation } = useFoodPurchaseMutations();
  const form = useForm<FoodFormValues>({
    resolver: zodResolver(
      createFoodFormSchema(policy, { hasDocumentation: Boolean(detail?.documentation) }),
    ),
    shouldFocusError: false,
    defaultValues: initialValues(detail, user ?? { name: '', researchIds: [] }),
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    formState: { errors, isDirty, isSubmitted, isSubmitting },
  } = form;
  const { guard, markSaved } = useUnsavedChanges(isDirty, isSubmitting);
  const [values, participants, category, researchIds] = [
    useWatch({ control }),
    useWatch({ control, name: 'participants' }),
    useWatch({ control, name: 'category' }),
    useWatch({ control, name: 'researchIds' }),
  ];
  // Hanya satu project: tidak perlu memilih, langsung dipakai.
  const onlyProjectId = projects.length === 1 ? projects[0]?.id : undefined;
  useEffect(() => {
    if (onlyProjectId) setValue('researchIds', [onlyProjectId]);
  }, [onlyProjectId, setValue]);
  const participantCount = participants.length;
  // Jumlah pagu mengikuti jumlah peserta sampai Pengaju mengubahnya sendiri (A7).
  const mealTouched = useRef(detail ? detail.mealCount !== detail.participants.length : false);
  const snackTouched = useRef(detail ? detail.snackCount !== detail.participants.length : false);
  useEffect(() => {
    if (!mealTouched.current)
      setValue('mealCount', participantCount, { shouldValidate: isSubmitted });
    if (!snackTouched.current)
      setValue('snackCount', participantCount, { shouldValidate: isSubmitted });
  }, [participantCount, isSubmitted, setValue]);

  const mealCount = finite(values.mealCount ?? 0);
  const snackCount = finite(values.snackCount ?? 0);
  const totals = computeTotals({ mealCount, snackCount }, policy);

  const submit = handleSubmit(
    async (input) => {
      try {
        const payload = toFoodPurchasePayload(input);
        const saved = detail
          ? await update.mutateAsync({ id: detail.id, payload, revision: detail.revision })
          : await create.mutateAsync(payload);
        let uploadFailed = false;
        if (input.documentation) {
          try {
            await uploadDocumentation.mutateAsync({ id: saved.id, file: input.documentation });
          } catch {
            uploadFailed = true;
          }
        }
        if (uploadFailed) {
          toast.error(
            'Pengajuan tersimpan, tetapi dokumentasi gagal diunggah. Unggah ulang dari halaman detail.',
          );
        } else {
          toast.success(detail ? 'Pengajuan berhasil diperbarui.' : 'Pengajuan berhasil dikirim.');
        }
        markSaved();
        void navigate(`/food-purchases/${saved.id}`);
      } catch (error) {
        setError('root', {
          message:
            error instanceof ApiError && error.status === 409
              ? STALE_MESSAGE
              : error instanceof Error
                ? error.message
                : 'Pengajuan gagal disimpan.',
        });
      }
    },
    (issues) => {
      const first = Object.keys(issues)[0] as keyof FoodFormValues | undefined;
      if (first === 'participants') setFocus('participants.0.name');
      else if (first === 'documentation') document.getElementById('food-documentation')?.focus();
      else if (first && first !== 'researchIds') setFocus(first);
    },
  );

  return (
    <RecordPage
      title={detail ? 'Edit pengajuan makanan' : 'Buat pengajuan makanan'}
      section="Pembelian Makanan"
      back={back}
      aside={
        <div className={styles.stickySummary}>
          <RecordCard title="Ringkasan pagu" description="Dihitung dari jumlah peserta dan tarif.">
            <dl className={styles.summaryRows}>
              <div>
                <dt>Peserta</dt>
                <dd>{participantCount} orang</dd>
              </div>
              <div>
                <dt>Pagu makan ({mealCount}×)</dt>
                <dd>{formatMoney(totals.mealTotal)}</dd>
              </div>
              <div>
                <dt>Snack/minum ({snackCount}×)</dt>
                <dd>{formatMoney(totals.snackTotal)}</dd>
              </div>
            </dl>
            <output className={dashboard.pageTotal} aria-live="polite" aria-label="Total pagu">
              {formatMoney(totals.grandTotal)}
            </output>
            <p className={dashboard.hint}>
              Tarif per orang: makan {formatMoney(policy.mealRate)}, snack/minum{' '}
              {formatMoney(policy.snackRate)}.
            </p>
            <div className={styles.summaryActions}>
              <Link className={dashboard.secondaryButton} to={back}>
                Batal
              </Link>
              <button
                type="submit"
                form={FORM_ID}
                className={dashboard.primaryButton}
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting
                  ? detail
                    ? 'Menyimpan…'
                    : 'Mengirim…'
                  : detail
                    ? 'Simpan perubahan'
                    : 'Kirim pengajuan'}
              </button>
            </div>
          </RecordCard>
        </div>
      }
    >
      <form
        id={FORM_ID}
        noValidate
        autoComplete="off"
        className={styles.formStack}
        onSubmit={(event) => void submit(event)}
      >
        <RecordCard title="Kegiatan">
          <div className={dashboard.formGrid}>
            <div className={dashboard.fullField}>
              {projects.length === 1 ? (
                <fieldset className={dashboard.fieldset}>
                  <legend>Project</legend>
                  <span className={styles.projectStatic}>{projects[0]?.name}</span>
                </fieldset>
              ) : (
                <>
                  <Controller
                    control={control}
                    name="researchIds"
                    render={({ field }) => (
                      <ProjectSelect
                        options={projects}
                        value={field.value}
                        onValueChange={field.onChange}
                        error={errors.researchIds?.message}
                      />
                    )}
                  />
                  {researchIds.length === 0 && !errors.researchIds && (
                    <p className={dashboard.hint}>
                      Pilih project yang terkait dengan kegiatan ini.
                    </p>
                  )}
                </>
              )}
            </div>
            <Field id="food-pic" label="Nama pengaju (PIC)" error={errors.picName?.message}>
              <input
                {...register('picName')}
                {...fieldAttributes('food-pic', errors.picName?.message)}
                autoComplete="name"
              />
            </Field>
            <Field id="food-phone" label="Nomor WA" error={errors.picPhone?.message}>
              <input
                {...register('picPhone')}
                {...fieldAttributes('food-phone', errors.picPhone?.message)}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
              />
            </Field>
            <div className={dashboard.fullField}>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <CategoryPicker
                    value={field.value}
                    onValueChange={field.onChange}
                    error={errors.category?.message}
                  />
                )}
              />
            </div>
            {category === 'other' && (
              <Field
                id="food-category-other"
                label="Jenis pengajuan lainnya"
                error={errors.categoryOther?.message}
              >
                <input
                  {...register('categoryOther')}
                  {...fieldAttributes('food-category-other', errors.categoryOther?.message)}
                />
              </Field>
            )}
            <div className={dashboard.fullField}>
              <Field id="food-agenda" label="Agenda kegiatan" error={errors.agenda?.message}>
                <input
                  {...register('agenda')}
                  {...fieldAttributes('food-agenda', errors.agenda?.message)}
                />
              </Field>
            </div>
            <div className={dashboard.fullField}>
              <ScheduleField control={control} errors={errors} />
            </div>
          </div>
        </RecordCard>

        <RecordCard title="Peserta" description="Satu nama per baris.">
          <FormProvider {...form}>
            <ParticipantsField />
          </FormProvider>
        </RecordCard>

        <RecordCard title="Rincian pagu">
          <div className={dashboard.formGrid}>
            <Field
              id="food-meal-count"
              label="Jumlah pagu makan"
              error={errors.mealCount?.message}
              hint="Mengikuti jumlah peserta sampai Anda mengubahnya."
            >
              <Controller
                control={control}
                name="mealCount"
                render={({ field }) => (
                  <IntegerInput
                    {...fieldAttributes('food-meal-count', errors.mealCount?.message)}
                    name={field.name}
                    ref={field.ref}
                    value={Number.isNaN(field.value) ? null : field.value}
                    onValueChange={(next) => {
                      mealTouched.current = true;
                      field.onChange(next ?? Number.NaN);
                    }}
                    onBlur={field.onBlur}
                  />
                )}
              />
            </Field>
            <Field
              id="food-snack-count"
              label="Jumlah snack/minum"
              error={errors.snackCount?.message}
            >
              <Controller
                control={control}
                name="snackCount"
                render={({ field }) => (
                  <IntegerInput
                    {...fieldAttributes('food-snack-count', errors.snackCount?.message)}
                    name={field.name}
                    ref={field.ref}
                    value={Number.isNaN(field.value) ? null : field.value}
                    onValueChange={(next) => {
                      snackTouched.current = true;
                      field.onChange(next ?? Number.NaN);
                    }}
                    onBlur={field.onBlur}
                  />
                )}
              />
            </Field>
          </div>
        </RecordCard>

        <RecordCard title="Pembayaran">
          <FormProvider {...form}>
            <PaymentFields />
          </FormProvider>
        </RecordCard>

        <RecordCard
          title="Invoice dan dokumentasi"
          description="Wajib dilampirkan saat mengajukan."
        >
          <div className={dashboard.formGrid}>
            <Field
              id="food-invoice"
              label="Link invoice"
              error={errors.invoiceUrl?.message}
              hint="Tempel link folder OneDrive atau Google Drive yang berisi invoice."
            >
              <input
                {...register('invoiceUrl')}
                {...fieldAttributes('food-invoice', errors.invoiceUrl?.message)}
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="https://"
              />
            </Field>
            <Controller
              control={control}
              name="documentation"
              render={({ field }) => (
                <DocumentationField
                  file={field.value}
                  existingName={detail?.documentation?.fileName}
                  error={errors.documentation?.message}
                  onFile={(file) => field.onChange(file)}
                />
              )}
            />
          </div>
        </RecordCard>

        <RecordCard title="Catatan">
          <Field
            id="food-notes"
            label="Catatan tambahan (opsional)"
            error={errors.notes?.message}
            hint={`${(values.notes ?? '').length}/200`}
          >
            <textarea
              {...register('notes')}
              {...fieldAttributes('food-notes', errors.notes?.message)}
            />
          </Field>
        </RecordCard>

        {errors.root?.message && (
          <p className={dashboard.formError} role="alert">
            {errors.root.message}
          </p>
        )}
      </form>
      {guard}
    </RecordPage>
  );
}

function FormMessage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <RecordPage title={title} back="/food-purchases" section="Pembelian Makanan">
      <RecordCard title={title}>{children}</RecordCard>
    </RecordPage>
  );
}

export function FoodPurchaseFormPage({ mode }: { mode: 'new' | 'edit' }) {
  const { foodId } = useParams();
  const policy = useFoodPolicy();
  const research = useQuery({
    queryKey: ['research-types'],
    queryFn: () => fetchResearchTypesApi(),
  });
  const detail = useFoodPurchase(mode === 'edit' ? foodId : undefined);
  const { user } = useDemo();
  if (user?.role === 'admin') {
    return (
      <FormMessage title="Form tidak tersedia">
        <p>
          Hanya Pengaju yang dapat membuat atau mengedit pengajuan. Admin meninjau pengajuan dari
          halaman detail.{' '}
          <Link className={dashboard.textLink} to="/food-purchases">
            Kembali ke daftar
          </Link>
        </p>
      </FormMessage>
    );
  }
  const loading = policy.isPending || research.isPending || (mode === 'edit' && detail.isPending);
  if (loading) {
    return (
      <FormMessage title="Memuat form">
        <p role="status">Memuat form pengajuan…</p>
      </FormMessage>
    );
  }
  if (policy.isError || research.isError) {
    return (
      <FormMessage title="Form belum dapat dibuka">
        <p className={dashboard.formError} role="alert">
          {[policy.error, research.error].some(
            (error) => error instanceof ApiError && error.status === 404,
          )
            ? 'Fitur Pembelian Makanan belum tersedia di server.'
            : 'Kebijakan pagu atau daftar project gagal dimuat.'}
        </p>
        <button
          type="button"
          className={dashboard.secondaryButton}
          onClick={() => {
            void policy.refetch();
            void research.refetch();
          }}
        >
          Coba lagi
        </button>
      </FormMessage>
    );
  }
  if (mode === 'edit' && (detail.isError || !detail.data)) {
    return (
      <FormMessage title="Pengajuan tidak tersedia">
        <p role="alert">
          Pengajuan tidak ditemukan atau tidak dapat diakses. Kembali ke daftar untuk memilih data
          yang tersedia.
        </p>
      </FormMessage>
    );
  }
  if (mode === 'edit' && detail.data && detail.data.status !== 'pending_review') {
    return (
      <FormMessage title="Pengajuan tidak dapat diedit">
        <p>
          Pengajuan hanya dapat diedit saat menunggu persetujuan.{' '}
          <Link className={dashboard.textLink} to={`/food-purchases/${detail.data.id}`}>
            Lihat detail pengajuan
          </Link>
        </p>
      </FormMessage>
    );
  }
  return (
    <FoodForm
      key={detail.data?.id ?? 'new'}
      policy={policy.data}
      detail={detail.data}
      projects={research.data.data.map((item) => ({ id: item.id, name: item.name }))}
    />
  );
}
