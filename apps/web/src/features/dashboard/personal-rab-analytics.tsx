import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { useDemo } from '../demo/use-demo';
import { fetchPurchaseSummaryApi } from '../requests/api';
import { formatMoney } from '../demo/model';
import { attribute } from './table-filter-definitions';
import type { FilterColumn } from './table-filtering';
import { useTableFilters } from './use-table-filters';
import { TableFilters } from './table-filters';
import styles from './dashboard.module.css';

type SummaryPoint = { label: string; amount: string | null; color: string };
const columns: FilterColumn<SummaryPoint>[] = [
  attribute('category', 'Kategori', 'text', (row) => row.label),
  attribute('amount', 'Nominal', 'money', (row) => row.amount),
];
const config = { value: { label: 'Nilai rupiah', color: 'var(--ui-primary)' } };
export default function PersonalRabAnalytics() {
  const { user } = useDemo();
  const filters = useTableFilters('personalRabSummary', columns);
  const query = useQuery({
    queryKey: ['purchase-summary', user?.id],
    queryFn: fetchPurchaseSummaryApi,
    enabled: user?.role === 'pengaju',
  });
  if (user?.role !== 'pengaju') return null;
  const data = query.data;
  const rows = filters.filter(
    data
      ? [
          {
            label: 'Total RAB',
            amount: data.rabAvailable ? data.totalRab : null,
            color: 'var(--ui-primary)',
          },
          {
            label: 'Pembelian barang RAB',
            amount: data.rabPurchases,
            color: 'var(--ui-chart-ordered)',
          },
          {
            label: 'Pembelian di luar RAB',
            amount: data.nonRabPurchases,
            color: 'var(--ui-chart-soon)',
          },
        ]
      : [],
  );
  return (
    <article className={styles.chartPanel} aria-label="Ringkasan RAB dan pembelian Anda">
      <div className={styles.chartHeading}>
        <div>
          <h2>RAB dan pembelian Anda</h2>
          <p>
            RAB aktif riset dan nilai invoice pembelian Anda. Snapshot kumulatif, bukan pembayaran
            kas.
          </p>
        </div>
      </div>
      {query.isPending && <p role="status">Memuat ringkasan RAB…</p>}
      {query.isError && (
        <p role="alert">
          Ringkasan gagal dimuat.{' '}
          <button
            type="button"
            className={styles.inlineButton}
            onClick={() => void query.refetch()}
          >
            Coba lagi
          </button>
        </p>
      )}
      {data && (
        <>
          <TableFilters {...filters} />
          {!data.rabAvailable && (
            <p className={styles.hint}>Belum ada RAB aktif di server untuk riset Anda.</p>
          )}
          {rows.some((row) => row.amount !== null) ? (
            <ChartContainer
              config={config}
              className="h-64 w-full"
              aria-label="Grafik total RAB dan nilai invoice"
              role="group"
              data-chart-ready="true"
            >
              <BarChart
                accessibilityLayer
                layout="vertical"
                data={rows
                  .filter((row) => row.amount !== null)
                  .map((row) => ({ ...row, value: Number(row.amount) }))}
                margin={{ left: 10, right: 20, top: 16, bottom: 16 }}
              >
                <CartesianGrid horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(value) =>
                    new Intl.NumberFormat('id-ID', { notation: 'compact' }).format(Number(value))
                  }
                />
                <YAxis type="category" dataKey="label" width={140} tick={{ fontSize: 11 }} />
                <ChartTooltip
                  content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as SummaryPoint | undefined;
                    return active && row?.amount ? (
                      <div className={styles.chartTooltip}>
                        <strong>{row.label}</strong>
                        <span>{formatMoney(row.amount)}</span>
                      </div>
                    ) : null;
                  }}
                />
                <Bar dataKey="value" isAnimationActive={false} radius={[0, 4, 4, 0]}>
                  {rows
                    .filter((row) => row.amount !== null)
                    .map((row) => (
                      <Cell key={row.label} fill={row.color} />
                    ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          ) : (
            <p className={styles.chartEmpty}>Tidak ada kategori yang sesuai filter.</p>
          )}
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className="sr-only">Data grafik RAB dan invoice pembelian Anda</caption>
              <thead>
                <tr>
                  <th scope="col">Kategori</th>
                  <th scope="col">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td className={styles.money}>
                      {row.amount === null ? 'Belum ada RAB' : formatMoney(row.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.missingInvoiceCount > 0 && (
            <p className={styles.hint}>
              {data.missingInvoiceCount} pembelian belum memiliki nominal invoice lengkap dan belum
              dijumlahkan.
            </p>
          )}
          {data.unclassifiedCount > 0 && (
            <p className={styles.hint}>
              {data.unclassifiedCount} pembelian belum diklasifikasi (
              {formatMoney(data.unclassifiedAmount)}); belum dimasukkan ke RAB atau Luar RAB.
            </p>
          )}
          <p className={styles.hint}>
            Nilai rencana RAB dan realisasi invoice merupakan ukuran terpisah. Diperbarui{' '}
            {new Intl.DateTimeFormat('id-ID', {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: 'Asia/Jakarta',
            }).format(new Date(data.generatedAt))}{' '}
            WIB.
          </p>
        </>
      )}
    </article>
  );
}
