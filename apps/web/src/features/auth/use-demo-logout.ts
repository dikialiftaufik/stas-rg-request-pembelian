import { toast } from 'sonner';
import { useLogout } from '@refinedev/core';
import { useQueryClient } from '@tanstack/react-query';

export function useDemoLogout() {
  const queryClient = useQueryClient();
  return useLogout({
    mutationOptions: {
      onSettled: (result) => {
        // Refine invalidates auth queries; also discard cached user data and login variables.
        queryClient.clear();
        if (result?.success) {
          toast.success('Anda berhasil keluar.');
        } else {
          toast.error(
            'Sesi lokal sudah dibersihkan; server belum mengonfirmasi logout. Coba lagi saat koneksi tersedia.',
          );
        }
      },
    },
  });
}
