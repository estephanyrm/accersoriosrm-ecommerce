'use client';

import { Loader2, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { confirmDialog, toast } from '@/lib/toast';
import { deleteProduct } from '@/server/actions/admin-products';

/**
 * Elimina un producto después de confirmar. Los que ya están en algún pedido se archivan:
 * salen de la tienda, pero el historial de ventas queda completo.
 */
export const DeleteProductButton = ({
  id,
  name,
  hasOrders,
  withText = false,
}: {
  id: string;
  name: string;
  hasOrders: boolean;
  /** Muestra "Eliminar producto" (ficha) en lugar de solo el ícono (lista) */
  withText?: boolean;
}) => {
  const router = useRouter();
  const [pending, start] = useTransition();

  const onClick = () =>
    start(async () => {
      const confirmed = hasOrders
        ? await confirmDialog(`"${name}" ya está en pedidos. Saldrá de la tienda y quedará en Archivados, para conservar tu historial de ventas.`, {
            title: '¿Quitar este producto?',
            confirmText: 'Sí, archivar',
          })
        : await confirmDialog(`Se borrará "${name}" con sus fotos y su inventario. No se puede deshacer.`, {
            title: '¿Eliminar este producto?',
            confirmText: 'Sí, eliminar',
          });
      if (!confirmed) return;

      const result = await deleteProduct(id).catch(() => ({ ok: false as const, error: 'No se pudo eliminar. Inténtalo de nuevo.' }));
      if (!result.ok) {
        toast.error(result.error);
        return router.refresh();
      }
      toast.success(result.archived ? 'Producto archivado' : 'Producto eliminado', {
        description: result.archived ? 'Ya no se ve en la tienda. Lo encuentras en el filtro Archivados.' : undefined,
      });
      if (withText) router.replace('/admin/productos');
      router.refresh();
    });

  return (
    <Button
      type="button"
      size={withText ? 'lg' : 'icon-sm'}
      variant={withText ? 'destructive' : 'ghost'}
      className={withText ? undefined : 'text-destructive'}
      disabled={pending}
      aria-label={withText ? undefined : `Eliminar ${name}`}
      onClick={onClick}
    >
      {pending ? <Loader2 className="animate-spin" /> : <Trash2 />}
      {withText && 'Eliminar producto'}
    </Button>
  );
};
