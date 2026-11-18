import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useDemo } from '../demo/use-demo';
import { pendingReplacement } from '../demo/replacement-review';
import { formatMoney, requestTotal } from '../demo/model';
import { useRecordNavigation, rememberScroll } from './record-navigation';
import styles from './dashboard.module.css';

export function ReplacementQueue() {
  const { data, user } = useDemo();
  const { link } = useRecordNavigation('/dashboard');
  if (user?.role !== 'pengaju') return null;
  const pending = data.requests
    .flatMap((request) => {
      const proposal = pendingReplacement(request, user);
      return proposal ? [{ request, proposal }] : [];
    })
    .toSorted(
      (a, b) =>
        b.proposal.createdAt.localeCompare(a.proposal.createdAt) ||
        a.request.id.localeCompare(b.request.id),
    );
  if (!pending.length) return null;
  return (
    <section className={styles.reviewQueue} aria-label="Perlu tanggapan Anda">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>
              Perlu tanggapan Anda <Badge variant="secondary">{pending.length}</Badge>
            </h2>
          </CardTitle>
          <CardDescription>
            Admin menawarkan barang pengganti. Periksa tautan dan harga agar pembelian dapat
            dilanjutkan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className={styles.reviewItems}>
            {pending.slice(0, 3).map(({ request, proposal }) => (
              <li key={proposal.id}>
                <div>
                  <h3>{request.item}</h3>
                  <p className={styles.hint}>
                    Ditawarkan{' '}
                    {new Intl.DateTimeFormat('id-ID', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: 'Asia/Jakarta',
                    }).format(new Date(proposal.createdAt))}{' '}
                    WIB
                  </p>
                  <p>
                    Total sebelumnya{' '}
                    <strong>
                      {formatMoney(
                        requestTotal({
                          quantity: request.quantity,
                          unitPrice: proposal.previousUnitPrice,
                        }),
                      )}
                    </strong>{' '}
                    → Penawaran{' '}
                    <strong>
                      {formatMoney(
                        requestTotal({ quantity: request.quantity, unitPrice: proposal.unitPrice }),
                      )}
                    </strong>
                  </p>
                </div>
                <Link
                  className={styles.primaryButton}
                  aria-label={`Tinjau penawaran ${request.item}`}
                  to={link(`/requests/${request.id}/replacement`)}
                  onClick={rememberScroll}
                >
                  Tinjau penawaran
                </Link>
              </li>
            ))}
          </ul>
          {pending.length > 3 && (
            <Link className={styles.textLink} to="/requests?replacement=pending">
              Lihat semua penawaran ({pending.length})
            </Link>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
