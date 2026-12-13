'use client';

import type { SweetAlertIcon, SweetAlertOptions } from 'sweetalert2';

/**
 * Avisos y confirmaciones con SweetAlert2, con los colores de la marca (ver `.rm-swal` en globals.css).
 * `toast.success('Título', { description })` reemplaza a sonner con la misma forma de uso.
 * SweetAlert2 se descarga solo cuando aparece el primer aviso.
 */
const loadSwal = () => import('sweetalert2').then(m => m.default);

const customClass: SweetAlertOptions['customClass'] = {
  popup: 'rm-swal',
  title: 'rm-swal-title',
  htmlContainer: 'rm-swal-text',
  confirmButton: 'rm-swal-confirm',
  cancelButton: 'rm-swal-cancel',
  actions: 'rm-swal-actions',
  timerProgressBar: 'rm-swal-progress',
};

type ToastOptions = { description?: string; duration?: number };

const show = (icon: SweetAlertIcon) => (title: string, options: ToastOptions = {}) => {
  void loadSwal().then(Swal =>
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon,
      title,
      text: options.description,
      showConfirmButton: false,
      showCloseButton: true,
      timer: options.duration ?? (icon === 'error' ? 5000 : 3000),
      timerProgressBar: true,
      iconColor: icon === 'success' ? '#b88b4a' : undefined,
      customClass: { ...customClass, popup: 'rm-swal rm-swal-toast' },
      didOpen: el => {
        el.addEventListener('mouseenter', Swal.stopTimer);
        el.addEventListener('mouseleave', Swal.resumeTimer);
      },
    }),
  );
};

export const toast = {
  success: show('success'),
  error: show('error'),
  info: show('info'),
  warning: show('warning'),
};

/** Pregunta antes de una acción delicada. Resuelve `true` solo si la persona confirma. */
export const confirmDialog = async (
  text: string,
  { title = '¿Estás segura?', confirmText = 'Sí, continuar', cancelText = 'Cancelar', danger = true } = {},
): Promise<boolean> => {
  const Swal = await loadSwal();
  const result = await Swal.fire({
    icon: danger ? 'warning' : 'question',
    iconColor: '#b88b4a',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    focusCancel: danger,
    buttonsStyling: false,
    customClass,
  });
  return result.isConfirmed;
};
