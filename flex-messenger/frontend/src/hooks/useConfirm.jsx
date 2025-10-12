import { toast } from 'react-toastify';

const ConfirmToast = ({ message, onConfirm, onCancel, closeToast }) => {
  const handleConfirm = () => {
    onConfirm();
    closeToast();
  };

  const handleCancel = () => {
    if (onCancel) onCancel();
    closeToast();
  };

  return (
    <div>
      <div style={{ marginBottom: '15px', fontSize: '14px' }}>
        {message}
      </div>
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
        <button
          onClick={handleCancel}
          style={{
            padding: '6px 12px',
            borderRadius: '4px',
            border: '1px solid #ddd',
            background: '#fff',
            cursor: 'pointer',
            fontSize: '13px'
          }}
        >
          Cancelar
        </button>
        <button
          onClick={handleConfirm}
          style={{
            padding: '6px 12px',
            borderRadius: '4px',
            border: 'none',
            background: '#dc3545',
            color: '#fff',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: '500'
          }}
        >
          Confirmar
        </button>
      </div>
    </div>
  );
};

export const useConfirm = () => {
  const confirm = (message) => {
    return new Promise((resolve) => {
      toast.info(
        ({ closeToast }) => (
          <ConfirmToast
            message={message}
            onConfirm={() => resolve(true)}
            onCancel={() => resolve(false)}
            closeToast={closeToast}
          />
        ),
        {
          autoClose: false,
          closeButton: false,
          draggable: false,
          closeOnClick: false,
        }
      );
    });
  };

  return { confirm };
};
