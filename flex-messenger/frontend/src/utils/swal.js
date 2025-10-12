import Swal from 'sweetalert2';

// Configuração padrão do SweetAlert2
const swalConfig = {
  confirmButtonColor: '#667eea',
  cancelButtonColor: '#6c757d',
  confirmButtonText: 'Sim',
  cancelButtonText: 'Cancelar',
  showCancelButton: true,
  focusConfirm: false,
  reverseButtons: true,
  customClass: {
    popup: 'swal-popup',
    confirmButton: 'swal-button-confirm',
    cancelButton: 'swal-button-cancel'
  }
};

// Confirm genérico
export const confirmAction = async (title, text, icon = 'warning') => {
  const result = await Swal.fire({
    title,
    text,
    icon,
    ...swalConfig
  });

  return result.isConfirmed;
};

// Confirm para delete
export const confirmDelete = async (itemName = 'este item') => {
  const result = await Swal.fire({
    title: 'Tem certeza?',
    text: `Deseja realmente excluir ${itemName}? Esta ação não pode ser desfeita.`,
    icon: 'warning',
    confirmButtonText: 'Sim, excluir',
    confirmButtonColor: '#dc3545',
    ...swalConfig
  });

  return result.isConfirmed;
};

// Success message
export const showSuccess = (title, text) => {
  return Swal.fire({
    title,
    text,
    icon: 'success',
    confirmButtonColor: '#667eea',
    confirmButtonText: 'OK'
  });
};

// Error message
export const showError = (title, text) => {
  return Swal.fire({
    title,
    text,
    icon: 'error',
    confirmButtonColor: '#dc3545',
    confirmButtonText: 'OK'
  });
};

export default Swal;
